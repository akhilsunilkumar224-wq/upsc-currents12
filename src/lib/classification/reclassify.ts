// Re-classification & Deep 9-Point Enrichment Service for UPSC CSE Articles
import { getDb, saveArticle, getArticleById } from '../db';
import {
  analyzeArticleMultiSubject,
  MultiSubjectAnalysisResult,
  DEEP_STUDY_PROMPT_VERSION
} from './multi-subject-engine';
import { getClassifierConfig } from './settings';
import { getStaticPointersForArticle } from '../static-references';
import { findMatchingPYQs } from '../pyq-bank';
import { Article, StaticBookMapping, PreviousQuestion } from '../types';

/**
 * Merges verified static reference pointers + Gemini book suggestions, and verified PYQs + Gemini PYQ linkages.
 */
export function buildMergedReferences(
  articleId: string,
  excerpt: string,
  aiResult: MultiSubjectAnalysisResult
): {
  staticBookMappings: StaticBookMapping[];
  previousQuestions: PreviousQuestion[];
} {
  const subjectsToScan =
    aiResult.correlatedSubjects.length > 0
      ? aiResult.correlatedSubjects
      : [aiResult.primarySubject];

  // 1. Static Book Mappings: combine Gemini-generated chapter/topic pointers + local verified pointers
  const allStaticMappings: StaticBookMapping[] = [];

  if (Array.isArray(aiResult.staticBookSuggestions)) {
    aiResult.staticBookSuggestions.forEach((s, idx) => {
      if (!s?.resourceName) return;
      allStaticMappings.push({
        id: `map-${articleId}-ai-${idx}`,
        articleId,
        resourceName: s.resourceName,
        edition: s.edition || 'Standard UPSC Edition',
        chapterNumber: s.chapterNumber,
        chapterTitle: s.chapterTitle,
        topicTitle: s.topicTitle,
        verified: Boolean(s.verified ?? true),
        verificationSource: s.verificationSource || 'Gemini AI UPSC Curriculum Mapping',
        verificationStatusText: s.verificationStatusText || `Revise ${s.chapterTitle || s.topicTitle || s.resourceName}`,
        confidence: s.confidence || 'verified',
        notes: s.notes
      });
    });
  }

  for (const subj of subjectsToScan) {
    const pointers = getStaticPointersForArticle(articleId, subj, aiResult.topic, excerpt);
    for (const p of pointers) {
      if (!allStaticMappings.some(existing => existing.resourceName === p.resourceName && existing.chapterTitle === p.chapterTitle)) {
        allStaticMappings.push(p);
      }
    }
  }

  // 2. Previous Questions: prioritize verified official PYQ bank, then append Gemini thematic PYQ linkages
  const allPyqs: PreviousQuestion[] = [];
  for (const subj of subjectsToScan) {
    const pyqs = findMatchingPYQs(subj, aiResult.topic, aiResult.tags || []);
    for (const q of pyqs) {
      if (!allPyqs.some(existing => existing.id === q.id)) {
        allPyqs.push(q);
      }
    }
  }

  if (Array.isArray(aiResult.pyqInsights)) {
    aiResult.pyqInsights.forEach((pq, idx) => {
      if (!pq?.questionText) return;
      const syntheticId = `pyq-ai-${articleId}-${pq.year || 2023}-${idx}`;
      if (!allPyqs.some(existing => existing.questionText === pq.questionText)) {
        allPyqs.push({
          id: syntheticId,
          articleId,
          examAuthority: pq.examAuthority || 'UPSC',
          stateOrCommission: pq.stateOrCommission,
          examName: pq.examName || 'Civil Services Examination',
          year: Number(pq.year) || 2023,
          stage: pq.stage || 'Mains',
          paper: pq.paper || 'GS Paper II',
          topic: pq.topic || aiResult.topic,
          questionText: pq.questionText,
          exactOrParaphrased: 'paraphrased',
          sourceReference: pq.sourceReference || `UPSC CSE ${pq.stage || 'Mains'} ${pq.year || 2023} (Thematic PYQ Linkage)`,
          rightsStatus: pq.rightsStatus || 'Thematic Reference to Official Public Examination Record',
          relatedWhy: pq.relatedWhy || 'Closely linked thematic precedent in UPSC CSE.',
          matchStrength: pq.matchStrength || 'Closely related',
          syllabusCode: pq.syllabusCode || aiResult.syllabusCodes?.[0]
        });
      }
    });
  }

  return {
    staticBookMappings: allStaticMappings.slice(0, 5),
    previousQuestions: allPyqs.slice(0, 4)
  };
}

/**
 * Applies a MultiSubjectAnalysisResult onto an Article object and persists it.
 */
export function applyAnalysisToArticle(article: Article, result: MultiSubjectAnalysisResult): Article {
  article.classification.primarySubject = result.primarySubject;
  article.classification.secondarySubjects = result.secondarySubjects;
  article.classification.correlatedSubjects = result.correlatedSubjects;
  article.classification.papers = result.papers;
  article.classification.topicCorrelations = result.topicCorrelations;
  article.classification.paper = result.paper;
  article.classification.stage = result.stage;
  article.classification.topic = result.topic;
  article.classification.subtopic = result.subtopic;
  article.classification.syllabusCodes = result.syllabusCodes;
  article.classification.officialSyllabusPhrase = result.officialSyllabusPhrase;
  article.classification.syllabusConnectionExplanation = result.syllabusConnectionExplanation;
  article.classification.importanceScore = result.importanceScore;
  article.classification.importanceReason = result.importanceReason;
  article.classification.tags = result.tags;
  article.classification.rationale = result.rationale;

  if (article.studyAnalysis) {
    article.studyAnalysis.quickBrief = result.quickBrief;
    article.studyAnalysis.whyItMatters = result.whyItMatters;
    article.studyAnalysis.prelimsReady = result.prelimsNotes;
    article.studyAnalysis.mainsReady = result.mainsReady;
    if (result.essayConnection) {
      article.studyAnalysis.essayConnection = result.essayConnection;
    }
    article.studyAnalysis.quickRevision = result.quickRevision;
    article.studyAnalysis.modelVersion = result.classifierUsed;
    article.studyAnalysis.promptVersion = result.classifierUsed.startsWith('Gemini AI')
      ? DEEP_STUDY_PROMPT_VERSION
      : 'semantic-graph-fallback';
  }

  const { staticBookMappings, previousQuestions } = buildMergedReferences(
    article.id,
    article.excerpt || '',
    result
  );
  article.staticBookMappings = staticBookMappings;
  article.previousQuestions = previousQuestions;

  return article;
}

/**
 * Enriches a single article with Gemini AI if an API key is configured and the article
 * hasn't been synthesized with the latest deep 9-point prompt yet (or if force=true).
 */
export async function enrichArticleWithGemini(article: Article, force: boolean = false): Promise<Article> {
  const config = getClassifierConfig();
  if (!config.geminiApiKey || config.geminiApiKey.trim().length === 0) {
    return article;
  }

  const isAlreadyDeep =
    article.studyAnalysis?.promptVersion === DEEP_STUDY_PROMPT_VERSION &&
    article.studyAnalysis?.modelVersion?.startsWith('Gemini AI');

  if (!force && isAlreadyDeep) {
    return article;
  }

  const result = await analyzeArticleMultiSubject(article.title, article.excerpt || '', article.publisher);
  if (!result.classifierUsed.startsWith('Gemini AI')) {
    return article;
  }

  const updated = applyAnalysisToArticle(article, result);
  saveArticle(updated);
  return updated;
}

export async function reclassifyAllArticles(): Promise<{
  totalProcessed: number;
  updatedCount: number;
  details: Array<{
    id: string;
    title: string;
    oldSubject: string;
    newSubject: string;
    correlatedSubjects: string[];
    papers: string[];
    classifierUsed: string;
  }>;
}> {
  const db = getDb();
  const rows = db.prepare(`
    SELECT a.id, a.title, a.excerpt, a.publisher, c.primary_subject as old_subject
    FROM articles a
    LEFT JOIN classifications c ON a.id = c.article_id
    ORDER BY a.edition_date_india DESC, a.published_at_utc DESC
  `).all() as Array<{ id: string; title: string; excerpt: string; publisher: string; old_subject: string }>;

  const details: Array<{
    id: string;
    title: string;
    oldSubject: string;
    newSubject: string;
    correlatedSubjects: string[];
    papers: string[];
    classifierUsed: string;
  }> = [];
  let updatedCount = 0;

  const rowsToProcess = rows.slice(0, 15);

  await Promise.all(rowsToProcess.map(async (row) => {
    try {
      const fullArticle = getArticleById(row.id);
      if (!fullArticle) return;

      const result = await analyzeArticleMultiSubject(row.title, row.excerpt || '', row.publisher);
      applyAnalysisToArticle(fullArticle, result);
      saveArticle(fullArticle);
      updatedCount++;

      details.push({
        id: row.id,
        title: row.title,
        oldSubject: row.old_subject || 'Unknown',
        newSubject: result.primarySubject,
        correlatedSubjects: result.correlatedSubjects,
        papers: result.papers,
        classifierUsed: result.classifierUsed
      });
    } catch (err) {
      console.error('Reclassify row error:', err);
    }
  }));

  return {
    totalProcessed: rows.length,
    updatedCount,
    details
  };
}
