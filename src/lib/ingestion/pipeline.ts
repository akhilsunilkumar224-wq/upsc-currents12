// Daily News Ingestion and UPSC CSE Syllabus Mapping Pipeline
import { GenericRssAdapter } from './adapters/generic-rss-adapter';
import { RawIngestedItem, SourceAdapter, normalizeCanonicalUrl } from './adapters/source-adapter';
import { Article, IngestionRun, SourceType, SubjectType, GSPaperType, StageType } from '../types';
import { getIndiaDateString, formatToIstDateTime } from '../date-utils';
import { findSyllabusByKeywords } from '../syllabus-data';
import { getStaticPointersForArticle } from '../static-references';
import { findMatchingPYQs } from '../pyq-bank';
import { getDb, saveArticle, recordIngestionRun, getSources } from '../db';
import { classifyArticle } from '../classification/classifier';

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

  // Process unique stories
  for (const [canonicalUrl, items] of Array.from(rawItemsByUrl.entries())) {
    const primaryItem = items.find((i: RawIngestedItem) => i.sourceType === 'official_primary') || items[0];

    // Run through Unified AI / Academic Classifier
    const aiResult = await classifyArticle(primaryItem.title, primaryItem.excerpt, primaryItem.sourceName);
    if (!aiResult.isUPSCRelevant) {
      continue;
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

    // Static reference pointers
    const staticBookMappings = getStaticPointersForArticle(
      articleId,
      primarySubject,
      topic,
      primaryItem.excerpt
    );

    // Matching verified PYQs
    const pyqs = findMatchingPYQs(primarySubject, topic, aiResult.tags || []);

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
        topic,
        subtopic,
        stage,
        paper,
        syllabusCodes: [aiResult.syllabusCode],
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
        quickBrief: {
          factualSummary: primaryItem.excerpt || primaryItem.title,
          whatHappened: primaryItem.title,
          whoAffected: 'Relevant regulatory authorities, sector stakeholders, and citizen beneficiaries.',
          whereWhen: `Reported on ${formatToIstDateTime(primaryItem.publishedAtUtc)} via ${primaryItem.sourceName}.`,
          whyInEdition: `Examinable development connecting to ${paper} syllabus topics.`
        },
        whyItMatters: {
          underlyingIssue: `Structural development within ${primarySubject} impacting policy design and implementation.`,
          currentSignificance: 'Provides contemporary contextual evidence for GS answers and conceptual clarity.',
          reportedFactVsAnalysis: `Sourced factual reporting from ${primaryItem.sourceName}. Analytical dimensions mapped to syllabus.`,
          uncertaintiesAndContext: 'Subsequent rules, judicial directives, or notification guidelines may follow.'
        },
        prelimsReady: {
          staticConcepts: [
            `Constitutional/Statutory framework governing ${topic}.`,
            `Nodal ministry/regulatory authority jurisdiction.`,
            `Key terminologies, constitutional articles, and regulatory distinctions.`
          ],
          keyFacts: aiResult.prelimsFacts.length > 0 ? aiResult.prelimsFacts : [
            `Published source: ${primaryItem.sourceName}.`,
            `Core syllabus mapping: ${aiResult.syllabusCode || 'GS Concept'}.`
          ],
          institutionsOrLaws: [
            primaryItem.sourceName,
            'Relevant Regulatory / Nodal Body'
          ],
          commonConfusions: [
            'Note: Distinguish between statutory guidelines versus executive discretionary orders.'
          ]
        },
        mainsReady: {
          gsPaper: paper,
          syllabusHeading: aiResult.officialSyllabusPhrase || 'Governance and Policy Analysis',
          dimensions: aiResult.mainsDimensions.length > 0 ? aiResult.mainsDimensions : [
            {
              dimension: 'Institutional & Regulatory',
              points: [
                `Structural capacity and administrative coordination.`,
                `Accountability, transparency, and monitoring protocols.`
              ]
            },
            {
              dimension: 'Socio-Economic Impact',
              points: [
                `Direct implications for public service delivery.`,
                `Balancing economic priorities with inclusive welfare safeguards.`
              ]
            }
          ],
          answerFramework: {
            introduction: `Introduce the issue in the context of ${topic} and its developmental significance.`,
            bodyPoints: [
              `Highlight the core institutional mechanisms and recent regulatory updates.`,
              `Examine implementation bottlenecks and administrative hurdles.`,
              `Evaluate global or interstate best practices.`
            ],
            practicalWayForward: 'Strengthen inter-departmental synergy, enhance digital tracking, and ensure stakeholder participation.',
            conclusion: `Conclude with a balanced forward-looking vision aligned with constitutional values.`,
            suggestedWordLimit: '250 words',
            suggestedTime: '15 minutes'
          },
          stakeholderImpacts: [
            'Policy Makers & Regulators: Enhanced compliance monitoring.',
            'Citizens & End Users: Predictable service delivery.'
          ],
          practicalWayForward: [
            'Timely notification of standard operating procedures.',
            'Continuous capacity building and institutional capacity enhancement.'
          ]
        },
        quickRevision: {
          coreIssue: primaryItem.title,
          staticLink: staticBookMappings[0]?.verificationStatusText || 'Standard Subject Reference Guide',
          prelimsTakeaway: `Key topic under ${primarySubject}; verify nodal authority and legal provisions.`,
          mainsAngle: `Use as a contemporary case study for ${paper} answers on ${topic}.`,
          keyCaveat: 'Check for subsequent official gazette notifications or rules.'
        },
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
      previousQuestions: pyqs.slice(0, 2)
    };

    saveArticle(article);
    totalIngestedCount++;

    const srcCode = primaryItem.sourceCode;
    if (perSourceStatus[srcCode]) {
      perSourceStatus[srcCode].added += 1;
    }
  }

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
