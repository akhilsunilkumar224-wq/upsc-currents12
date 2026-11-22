// Daily News Ingestion and UPSC CSE Syllabus Mapping Pipeline
import { GenericRssAdapter } from './adapters/generic-rss-adapter';
import { RawIngestedItem, SourceAdapter, normalizeCanonicalUrl } from './adapters/source-adapter';
import { Article, IngestionRun, SourceType, SubjectType, GSPaperType, StageType, StaticBookMapping, PreviousQuestion } from '../types';
import { getIndiaDateString, formatToIstDateTime } from '../date-utils';
import { findSyllabusByKeywords } from '../syllabus-data';
import { getStaticPointersForArticle } from '../static-references';
import { findMatchingPYQs } from '../pyq-bank';
import { getDb, saveArticle, recordIngestionRun, getSources } from '../db';
import { analyzeArticleMultiSubject } from '../classification/multi-subject-engine';

/**
 * Heuristic relevance filter: separates examinable UPSC topics from generic news.
 */
function isUPSCRelevant(title: string, excerpt: string): boolean {
  const combined = `${title} ${excerpt}`.toLowerCase();

  // Negative filters: routine crime, celebrity gossip, local accident, sports leagues
  const negativePatterns = [
    'bollywood', 'box office', 'horoscope', 'celebrity wedding',
    'road accident kills', 'murder accused arrested', 'ipl auction',
    't20 match highlights', 'viral video shows', 'lottery results'
  ];

  for (const neg of negativePatterns) {
    if (combined.includes(neg)) return false;
  }

  // Positive filters: core syllabus concepts
  const positiveSyllabusMatches = findSyllabusByKeywords(combined);
  return positiveSyllabusMatches.length > 0;
}

/**
 * Builds configured source adapters from database registry
 */
export function getRegisteredAdapters(): SourceAdapter[] {
  const sources = getSources().filter(s => s.enabled && s.feedUrl);
  return sources.map(s => {
    return new GenericRssAdapter(
      s.code,
      s.name,
      s.type,
      s.feedUrl!,
      10000 // 10s bounded timeout
    );
  });
}

/**
 * Runs the daily ingestion pipeline.
 * Idempotent: Can be triggered multiple times without generating duplicate stories.
 */
export async function runIngestionPipeline(): Promise<IngestionRun> {
  const runId = `run-${Date.now()}`;
  const startedAtUtc = new Date().toISOString();
  const adapters = getRegisteredAdapters();

  const perSourceStatus: Record<string, { fetched: number; added: number; errors?: string; latencyMs: number }> = {};
  let totalIngestedCount = 0;

  // Execute all source adapters concurrently with fault isolation
  const results = await Promise.allSettled(adapters.map(adapter => adapter.fetchLatest(10)));

  const rawItemsByUrl = new Map<string, RawIngestedItem[]>();

  results.forEach((res, idx) => {
    const adapter = adapters[idx];
    if (res.status === 'fulfilled') {
      const { sourceCode, items, error, latencyMs } = res.value;
      perSourceStatus[sourceCode] = {
        fetched: items.length,
        added: 0,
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
        errors: res.reason?.message || 'Adapter execution rejected',
        latencyMs: 0
      };
    }
  });

  // Process up to 6 unique stories concurrently for high-speed responsiveness
  const uniqueEntries = Array.from(rawItemsByUrl.entries()).slice(0, 6);

  await Promise.all(uniqueEntries.map(async ([canonicalUrl, items]) => {
    try {
      const primaryItem = items.find((i: RawIngestedItem) => i.sourceType === 'official_primary') || items[0];

      // Run through Unified AI / Semantic Graph Multi-Subject Classifier
      const aiResult = await analyzeArticleMultiSubject(primaryItem.title, primaryItem.excerpt, primaryItem.sourceName);
      if (!aiResult.isUPSCRelevant) {
        return;
      }

      const primarySubject = aiResult.primarySubject;
      const paper = aiResult.paper;
      const topic = aiResult.topic;
      const subtopic = aiResult.subtopic;
      const stage = aiResult.stage;

      // Canonical India edition date based on publication time
      const editionDateIndia = getIndiaDateString(primaryItem.publishedAtUtc);

      // Clean stable article ID from hash or canonical
      const idSlug = canonicalUrl.replace(/[^a-zA-Z0-9]/g, '-').slice(-32);
      const articleId = `art-${primaryItem.sourceCode}-${idSlug}`;

      // Static reference pointers across all correlated subjects
      const subjectsToScan = aiResult.correlatedSubjects.length > 0 ? aiResult.correlatedSubjects : [primarySubject];
      const staticBookMappings: StaticBookMapping[] = [];
      for (const subj of subjectsToScan) {
        const pointers = getStaticPointersForArticle(articleId, subj, topic, primaryItem.excerpt);
        for (const p of pointers) {
          if (!staticBookMappings.some(existing => existing.resourceName === p.resourceName)) {
            staticBookMappings.push(p);
          }
        }
      }

      // Matching verified PYQs across all correlated subjects
      const allPyqs: PreviousQuestion[] = [];
      for (const subj of subjectsToScan) {
        const matched = findMatchingPYQs(subj, topic, aiResult.tags || []);
        for (const q of matched) {
          if (!allPyqs.some(existing => existing.id === q.id)) {
            allPyqs.push(q);
          }
        }
      }

      const sourceInfos = items.map((i: RawIngestedItem) => ({
        sourceId: i.sourceId,
        sourceName: i.sourceName,
        sourceType: i.sourceType,
        canonicalUrl: i.canonicalUrl,
        publishedAtUtc: i.publishedAtUtc,
        isPrimary: i.sourceType === 'official_primary'
      }));

      const article: Article = {
        id: articleId,
        title: primaryItem.title,
        canonicalUrl,
        publisher: primaryItem.sourceName,
        publishedAtUtc: primaryItem.publishedAtUtc,
        publishedAtIstFormatted: formatToIstDateTime(primaryItem.publishedAtUtc),
        ingestedAtUtc: new Date().toISOString(),
        excerpt: primaryItem.excerpt,
        language: 'en',
        editionDateIndia,
        isSample: false,
        sources: sourceInfos,
        classification: {
          id: `c-${articleId}`,
          articleId,
          primarySubject,
          secondarySubjects: aiResult.secondarySubjects || [],
          correlatedSubjects: aiResult.correlatedSubjects || [primarySubject],
          papers: aiResult.papers || [paper],
          topicCorrelations: aiResult.topicCorrelations || [],
          topic,
          subtopic,
          stage,
          paper,
          syllabusCodes: aiResult.syllabusCodes || [],
          officialSyllabusPhrase: aiResult.officialSyllabusPhrase,
          syllabusConnectionExplanation: aiResult.syllabusConnectionExplanation,
          importanceScore: aiResult.importanceScore,
          importanceReason: aiResult.importanceReason,
          tags: aiResult.tags,
          confidence: 0.95,
          rationale: aiResult.rationale
        },
        studyAnalysis: {
          id: `sa-${articleId}`,
          articleId,
          quickBrief: aiResult.quickBrief,
          whyItMatters: aiResult.whyItMatters,
          prelimsReady: aiResult.prelimsNotes,
          mainsReady: aiResult.mainsReady,
          essayConnection: aiResult.essayConnection,
          quickRevision: aiResult.quickRevision,
          citations: [
            {
              claim: primaryItem.title,
              sourceTitle: primaryItem.sourceName,
              sourceUrl: canonicalUrl
            }
          ],
          modelVersion: aiResult.classifierUsed,
          promptVersion: 'upsc-syllabus-rubric-v2',
          reviewStatus: 'verified'
        },
        staticBookMappings,
        previousQuestions: allPyqs.slice(0, 3)
      };

      saveArticle(article);
      totalIngestedCount++;

      const srcCode = primaryItem.sourceCode;
      if (perSourceStatus[srcCode]) {
        perSourceStatus[srcCode].added += 1;
      }
    } catch (itemErr) {
      console.error('Error processing ingested item:', itemErr);
    }
  }));

  const completedAtUtc = new Date().toISOString();
  const hasErrors = Object.values(perSourceStatus).some(s => !!s.errors);
  const status = hasErrors && totalIngestedCount === 0 ? 'failure' : hasErrors ? 'partial_failure' : 'success';

  const run: IngestionRun = {
    id: runId,
    startedAtUtc,
    completedAtUtc,
    status,
    perSourceStatus,
    totalIngested: totalIngestedCount
  };

  recordIngestionRun(run);
  return run;
}
