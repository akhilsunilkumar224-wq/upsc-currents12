// Safe, Resumable, Dry-Run-Capable Enrichment & Re-classification Service
// - Delegates exclusively to the canonical staged AI pipeline (src/lib/ai/pipeline.ts).
// - NEVER creates synthetic PYQ records or self-stamps book references as `verified: true`.
// - Uses bounded concurrency and accurate batch counts/pagination.

import {
  getArticleById,
  getDb,
  getReclassificationJob,
  saveArticle,
  saveReclassificationJob
} from '../db';
import { Article, ReclassificationJob } from '../types';
import { runArticleAIPipeline } from '../ai/pipeline';
import { PIPELINE_PROMPT_VERSION } from '../ai/versions';
import { runWithConcurrency } from '../ingestion/pipeline';
import { sanitizeErrorMessage } from '../ai/security';
import { getClassifierConfig } from './settings';

/**
 * Enriches a single article via the canonical staged AI pipeline.
 * Preserves the prior validated article if Gemini is unavailable, fails, or produces invalid output.
 */
export async function enrichArticleWithGemini(
  article: Article,
  force: boolean = false
): Promise<Article> {
  const config = getClassifierConfig();
  if (!config.geminiApiKey || config.provider !== 'gemini') {
    return article;
  }

  // Do not auto-overwrite curated sample demo articles on normal view unless explicitly forced
  if (article.isSample && !force) {
    return article;
  }

  const alreadyCurrent =
    article.studyAnalysis?.promptVersion === PIPELINE_PROMPT_VERSION &&
    article.studyAnalysis?.validationStatus === 'validated' &&
    !article.studyAnalysis?.modelVersion?.startsWith('deterministic-rules');

  if (!force && alreadyCurrent) {
    return article;
  }

  const result = await runArticleAIPipeline({
    articleId: article.id,
    title: article.title,
    excerpt: article.excerpt || '',
    publisher: article.publisher,
    canonicalUrl: article.canonicalUrl,
    publishedAtUtc: article.publishedAtUtc,
    publishedAtIstFormatted: article.publishedAtIstFormatted,
    editionDateIndia: article.editionDateIndia,
    sources: article.sources,
    existingArticle: article,
    forceEnrich: force,
    reason: force ? 'manual_force_enrich' : 'auto_upgrade_on_read'
  });

  if (result.article && result.shouldPersist && !result.usedFallback) {
    saveArticle(result.article);
    return result.article;
  }

  return article;
}

export interface ReclassificationBatchOptions {
  dryRun?: boolean;
  batchSize?: number;
  cursorOffset?: number;
  jobId?: string;
  force?: boolean;
  includeSamples?: boolean;
  concurrency?: number;
}

export interface ReclassificationBatchResult {
  job: ReclassificationJob;
  nextCursorOffset: number | null;
  hasMore: boolean;
  details: Array<{
    id: string;
    title: string;
    action: 'would_update' | 'updated' | 'skipped' | 'excluded' | 'needs_review' | 'failed';
    oldSubject: string;
    newSubject: string | null;
    classifierUsed: string;
    reason?: string;
  }>;
}

/**
 * Paginated, resumable, dry-run-capable batch reclassification runner.
 * Replaces the old silent `.slice(0, 15)` + unbounded `Promise.all`.
 */
export async function runReclassificationBatch(
  options: ReclassificationBatchOptions = {}
): Promise<ReclassificationBatchResult> {
  const db = getDb();
  const includeSamples = Boolean(options.includeSamples);
  const dryRun = Boolean(options.dryRun);
  const batchSize = Math.max(1, Math.min(25, options.batchSize ?? 10));
  const concurrency = Math.max(1, Math.min(3, options.concurrency ?? 2));
  const force = Boolean(options.force);

  // Resume existing job if jobId provided
  let job: ReclassificationJob | null = options.jobId ? getReclassificationJob(options.jobId) : null;
  const cursorOffset = options.cursorOffset ?? job?.cursorOffset ?? 0;

  const whereClause = includeSamples ? '' : 'WHERE a.is_sample = 0';
  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM articles a ${whereClause}`)
    .get() as { total: number };
  const totalCount = Number(countRow.total) || 0;

  const rows = db
    .prepare(`
      SELECT a.id, a.title, c.primary_subject as old_subject
      FROM articles a
      LEFT JOIN classifications c ON a.id = c.article_id
      ${whereClause}
      ORDER BY a.edition_date_india DESC, a.published_at_utc DESC, a.id ASC
      LIMIT ? OFFSET ?
    `)
    .all(batchSize, cursorOffset) as Array<{ id: string; title: string; old_subject: string | null }>;

  if (!job) {
    job = {
      id: `reclass-${Date.now()}`,
      startedAtUtc: new Date().toISOString(),
      status: 'running',
      dryRun,
      batchSize,
      cursorOffset,
      totalCount,
      processedCount: 0,
      updatedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      excludedCount: 0,
      needsReviewCount: 0
    };
  } else {
    job.status = 'running';
    job.totalCount = totalCount;
  }

  saveReclassificationJob(job);

  const details: ReclassificationBatchResult['details'] = [];

  await runWithConcurrency(rows, concurrency, async (row) => {
    job!.processedCount++;
    try {
      const fullArticle = getArticleById(row.id);
      if (!fullArticle) {
        job!.skippedCount++;
        details.push({
          id: row.id,
          title: row.title,
          action: 'skipped',
          oldSubject: row.old_subject || 'Unknown',
          newSubject: null,
          classifierUsed: 'none',
          reason: 'Article record missing'
        });
        return;
      }

      if (dryRun) {
        const wouldSkip =
          !force &&
          fullArticle.studyAnalysis?.promptVersion === PIPELINE_PROMPT_VERSION &&
          fullArticle.studyAnalysis?.validationStatus === 'validated';
        if (wouldSkip) {
          job!.skippedCount++;
          details.push({
            id: row.id,
            title: row.title,
            action: 'skipped',
            oldSubject: row.old_subject || 'Unknown',
            newSubject: row.old_subject,
            classifierUsed: 'dry-run',
            reason: 'Already validated on current prompt/schema version'
          });
        } else {
          details.push({
            id: row.id,
            title: row.title,
            action: 'would_update',
            oldSubject: row.old_subject || 'Unknown',
            newSubject: null,
            classifierUsed: 'dry-run',
            reason: 'Eligible for staged pipeline enrichment'
          });
        }
        return;
      }

      const result = await runArticleAIPipeline({
        articleId: fullArticle.id,
        title: fullArticle.title,
        excerpt: fullArticle.excerpt || '',
        publisher: fullArticle.publisher,
        canonicalUrl: fullArticle.canonicalUrl,
        publishedAtUtc: fullArticle.publishedAtUtc,
        publishedAtIstFormatted: fullArticle.publishedAtIstFormatted,
        editionDateIndia: fullArticle.editionDateIndia,
        sources: fullArticle.sources,
        existingArticle: fullArticle,
        forceEnrich: force,
        reason: 'batch_reclassification'
      });

      if (result.outcome === 'cache_hit') {
        job!.skippedCount++;
        details.push({
          id: row.id,
          title: row.title,
          action: 'skipped',
          oldSubject: row.old_subject || 'Unknown',
          newSubject: row.old_subject,
          classifierUsed: result.metadata.classifierUsed,
          reason: 'Cache hit (unchanged)'
        });
        return;
      }

      if (result.outcome === 'excluded') {
        job!.excludedCount++;
        details.push({
          id: row.id,
          title: row.title,
          action: 'excluded',
          oldSubject: row.old_subject || 'Unknown',
          newSubject: null,
          classifierUsed: result.metadata.classifierUsed,
          reason: 'Excluded as non-UPSC-relevant (existing record preserved)'
        });
        return;
      }

      if (result.outcome === 'failed') {
        job!.failedCount++;
        job!.lastError = result.errors[0];
        details.push({
          id: row.id,
          title: row.title,
          action: 'failed',
          oldSubject: row.old_subject || 'Unknown',
          newSubject: null,
          classifierUsed: result.metadata.classifierUsed,
          reason: result.errors[0] || 'Validation failed (existing record preserved)'
        });
        return;
      }

      if (result.article && result.shouldPersist) {
        saveArticle(result.article);
        job!.updatedCount++;
        if (result.status === 'needs_review') job!.needsReviewCount++;
        details.push({
          id: row.id,
          title: row.title,
          action: result.status === 'needs_review' ? 'needs_review' : 'updated',
          oldSubject: row.old_subject || 'Unknown',
          newSubject: result.article.classification.primarySubject,
          classifierUsed: result.metadata.classifierUsed,
          reason: result.warnings[0]
        });
      } else {
        job!.skippedCount++;
        details.push({
          id: row.id,
          title: row.title,
          action: 'skipped',
          oldSubject: row.old_subject || 'Unknown',
          newSubject: row.old_subject,
          classifierUsed: result.metadata.classifierUsed,
          reason: 'Preserved stronger existing validated analysis'
        });
      }
    } catch (err: unknown) {
      job!.failedCount++;
      const msg = sanitizeErrorMessage(err, 'Reclassification error');
      job!.lastError = msg;
      details.push({
        id: row.id,
        title: row.title,
        action: 'failed',
        oldSubject: row.old_subject || 'Unknown',
        newSubject: null,
        classifierUsed: 'error',
        reason: msg
      });
    }
  });

  const nextCursor = cursorOffset + rows.length;
  const hasMore = nextCursor < totalCount;

  job.cursorOffset = nextCursor;
  job.status = hasMore ? 'paused' : 'completed';
  if (!hasMore) {
    job.completedAtUtc = new Date().toISOString();
  }
  saveReclassificationJob(job);

  return {
    job,
    nextCursorOffset: hasMore ? nextCursor : null,
    hasMore,
    details
  };
}
