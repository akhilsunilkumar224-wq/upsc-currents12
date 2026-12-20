// Daily News Ingestion Pipeline (Canonical Stage 0 -> Staged AI Pipeline)
// - Bounded worker pool (no unbounded Promise.all, no silent .slice(0, 6) drop)
// - Accurate queued/deferred/excluded/needsReview/failed audit counts
// - Idempotent URL canonicalization and content-hash cache checks
// - Never assigns fake confidence (0.95) or fake reviewStatus ('verified')

import crypto from 'node:crypto';
import { GenericRssAdapter } from './adapters/generic-rss-adapter';
import { RawIngestedItem, SourceAdapter, isStrictlyEnglishText, normalizeCanonicalUrl } from './adapters/source-adapter';
import { ArticleSourceInfo, IngestionRun } from '../types';
import { getIndiaDateString, formatToIstDateTime } from '../date-utils';
import { getArticleByCanonicalUrl, getSources, recordIngestionRun, saveArticle } from '../db';
import { runArticleAIPipeline } from '../ai/pipeline';
import { sanitizeErrorMessage } from '../ai/security';

export function getRegisteredAdapters(): SourceAdapter[] {
  const timeoutMs = Math.max(3000, Number(process.env.HTTP_TIMEOUT_MS) || 10000);
  const sources = getSources().filter(s => s.enabled && s.feedUrl);
  return sources.map(
    s => new GenericRssAdapter(s.code, s.name, s.type, s.feedUrl!, timeoutMs)
  );
}

/**
 * Bounded concurrency worker pool helper.
 */
export async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  const limit = Math.max(1, Math.min(concurrency, items.length || 1));
  let cursor = 0;

  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      await worker(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => next()));
}

export async function runIngestionPipeline(options?: {
  batchLimit?: number;
  concurrency?: number;
  maxItemsPerSource?: number;
}): Promise<IngestionRun> {
  const runId = `run-${Date.now()}`;
  const startedAtUtc = new Date().toISOString();
  const adapters = getRegisteredAdapters();

  const maxItemsPerSource = Math.max(1, Math.min(50, options?.maxItemsPerSource || Number(process.env.MAX_ITEMS_PER_SOURCE) || 10));
  const batchLimit = Math.max(1, Math.min(100, options?.batchLimit || Number(process.env.INGESTION_BATCH_LIMIT) || 20));
  const concurrency = Math.max(1, Math.min(5, options?.concurrency || Number(process.env.INGESTION_CONCURRENCY) || 2));

  const perSourceStatus: IngestionRun['perSourceStatus'] = {};

  // Stage 0: Fetch all enabled allowlisted sources with fault isolation
  const results = await Promise.allSettled(adapters.map(adapter => adapter.fetchLatest(maxItemsPerSource)));
  const rawItemsByUrl = new Map<string, RawIngestedItem[]>();

  results.forEach((res, idx) => {
    const adapter = adapters[idx];
    if (res.status === 'fulfilled') {
      const { sourceCode, items, error, latencyMs } = res.value;
      perSourceStatus[sourceCode] = {
        fetched: items.length,
        added: 0,
        skipped: 0,
        excluded: 0,
        needsReview: 0,
        failed: 0,
        errors: error,
        latencyMs
      };

      for (const item of items) {
        const canonical = normalizeCanonicalUrl(item.canonicalUrl);
        if (!rawItemsByUrl.has(canonical)) {
          rawItemsByUrl.set(canonical, []);
        }
        rawItemsByUrl.get(canonical)!.push(item);
      }
    } else {
      perSourceStatus[adapter.sourceCode] = {
        fetched: 0,
        added: 0,
        skipped: 0,
        excluded: 0,
        needsReview: 0,
        failed: 0,
        errors: sanitizeErrorMessage(res.reason, 'Adapter execution rejected'),
        latencyMs: 0
      };
    }
  });

  // Deduplicate and compute explicit batch vs deferred counts (no silent truncation!)
  const allUniqueEntries = Array.from(rawItemsByUrl.entries());
  const queuedEntries = allUniqueEntries.slice(0, batchLimit);
  const deferredCount = Math.max(0, allUniqueEntries.length - queuedEntries.length);

  let totalIngested = 0;
  let excludedCount = 0;
  let needsReviewCount = 0;
  let failedCount = 0;

  await runWithConcurrency(queuedEntries, concurrency, async ([canonicalUrl, items]) => {
    const primaryItem = items.find(i => i.sourceType === 'official_primary') || items[0];
    const srcStats = perSourceStatus[primaryItem.sourceCode];

    try {
      // Strictly English-only guard (defense in depth)
      if (!isStrictlyEnglishText(primaryItem.title) || (primaryItem.excerpt && !isStrictlyEnglishText(primaryItem.excerpt))) {
        excludedCount++;
        if (srcStats) srcStats.excluded = (srcStats.excluded || 0) + 1;
        return;
      }

      const existing = getArticleByCanonicalUrl(canonicalUrl);
      const idHash = crypto.createHash('sha256').update(canonicalUrl).digest('hex').slice(0, 16);
      const articleId = existing?.id || `art-${primaryItem.sourceCode}-${idHash}`;
      const editionDateIndia = getIndiaDateString(primaryItem.publishedAtUtc);

      const sourceInfos: ArticleSourceInfo[] = items.map(i => ({
        sourceId: i.sourceId,
        sourceName: i.sourceName,
        sourceType: i.sourceType,
        canonicalUrl: i.canonicalUrl,
        publishedAtUtc: i.publishedAtUtc,
        isPrimary: i.sourceType === 'official_primary'
      }));

      const result = await runArticleAIPipeline({
        articleId,
        title: primaryItem.title,
        excerpt: primaryItem.excerpt,
        publisher: primaryItem.sourceName,
        canonicalUrl,
        publishedAtUtc: primaryItem.publishedAtUtc,
        publishedAtIstFormatted: formatToIstDateTime(primaryItem.publishedAtUtc),
        editionDateIndia,
        sources: sourceInfos,
        existingArticle: existing
      });

      if (result.outcome === 'cache_hit') {
        if (srcStats) srcStats.skipped = (srcStats.skipped || 0) + 1;
        return;
      }

      if (result.outcome === 'excluded') {
        excludedCount++;
        if (srcStats) srcStats.excluded = (srcStats.excluded || 0) + 1;
        return;
      }

      if (result.outcome === 'failed') {
        failedCount++;
        if (srcStats) {
          srcStats.failed = (srcStats.failed || 0) + 1;
          srcStats.errors = [srcStats.errors, result.errors[0]].filter(Boolean).join('; ');
        }
        return;
      }

      if (result.article && result.shouldPersist) {
        saveArticle(result.article);
        totalIngested++;
        if (srcStats) srcStats.added += 1;
        if (result.status === 'needs_review') {
          needsReviewCount++;
          if (srcStats) srcStats.needsReview = (srcStats.needsReview || 0) + 1;
        }
      } else {
        if (srcStats) srcStats.skipped = (srcStats.skipped || 0) + 1;
        if (result.status === 'needs_review') {
          needsReviewCount++;
          if (srcStats) srcStats.needsReview = (srcStats.needsReview || 0) + 1;
        }
      }
    } catch (itemErr: unknown) {
      failedCount++;
      const msg = sanitizeErrorMessage(itemErr, 'Error processing ingested item');
      if (srcStats) {
        srcStats.failed = (srcStats.failed || 0) + 1;
        srcStats.errors = [srcStats.errors, msg].filter(Boolean).join('; ');
      }
    }
  });

  const completedAtUtc = new Date().toISOString();
  const hasSourceErrors = Object.values(perSourceStatus).some(s => Boolean(s.errors));
  const status: IngestionRun['status'] =
    hasSourceErrors && totalIngested === 0 && failedCount > 0
      ? 'failure'
      : hasSourceErrors || failedCount > 0
      ? 'partial_failure'
      : 'success';

  const run: IngestionRun = {
    id: runId,
    startedAtUtc,
    completedAtUtc,
    status,
    perSourceStatus,
    totalIngested,
    queuedCount: queuedEntries.length,
    deferredCount,
    excludedCount,
    needsReviewCount,
    failedCount
  };

  recordIngestionRun(run);
  return run;
}
