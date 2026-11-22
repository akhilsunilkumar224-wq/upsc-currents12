// Re-classification Service for UPSC CSE Articles with Multi-Subject Correlation
import { getDb, saveArticle, getArticleById } from '../db';
import { analyzeArticleMultiSubject } from './multi-subject-engine';
import { getStaticPointersForArticle } from '../static-references';
import { findMatchingPYQs } from '../pyq-bank';
import { StaticBookMapping, PreviousQuestion } from '../types';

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

  const rowsToProcess = rows.slice(0, 10);

  await Promise.all(rowsToProcess.map(async (row) => {
    try {
      const fullArticle = getArticleById(row.id);
      if (!fullArticle) return;

      // Run multi-subject correlation through Gemini AI or advanced semantic graph
      const result = await analyzeArticleMultiSubject(row.title, row.excerpt || '', row.publisher);

      // Update classification fields
      fullArticle.classification.primarySubject = result.primarySubject;
      fullArticle.classification.secondarySubjects = result.secondarySubjects;
      fullArticle.classification.correlatedSubjects = result.correlatedSubjects;
      fullArticle.classification.papers = result.papers;
      fullArticle.classification.topicCorrelations = result.topicCorrelations;
      fullArticle.classification.paper = result.paper;
      fullArticle.classification.stage = result.stage;
      fullArticle.classification.topic = result.topic;
      fullArticle.classification.subtopic = result.subtopic;
      fullArticle.classification.syllabusCodes = result.syllabusCodes;
      fullArticle.classification.officialSyllabusPhrase = result.officialSyllabusPhrase;
      fullArticle.classification.syllabusConnectionExplanation = result.syllabusConnectionExplanation;
      fullArticle.classification.importanceScore = result.importanceScore;
      fullArticle.classification.importanceReason = result.importanceReason;
      fullArticle.classification.tags = result.tags;
      fullArticle.classification.rationale = result.rationale;

      // Update 9-Point Study Analysis dynamically
      if (fullArticle.studyAnalysis) {
        fullArticle.studyAnalysis.quickBrief = result.quickBrief;
        fullArticle.studyAnalysis.whyItMatters = result.whyItMatters;
        fullArticle.studyAnalysis.prelimsReady = result.prelimsNotes;
        fullArticle.studyAnalysis.mainsReady = result.mainsReady;
        if (result.essayConnection) {
          fullArticle.studyAnalysis.essayConnection = result.essayConnection;
        }
        fullArticle.studyAnalysis.quickRevision = result.quickRevision;
        fullArticle.studyAnalysis.modelVersion = result.classifierUsed;
      }

      // Refresh static book mappings across all correlated subjects
      const allStaticMappings: StaticBookMapping[] = [];
      const subjectsToScan = result.correlatedSubjects.length > 0 ? result.correlatedSubjects : [result.primarySubject];
      for (const subj of subjectsToScan) {
        const pointers = getStaticPointersForArticle(fullArticle.id, subj, result.topic, fullArticle.excerpt);
        for (const p of pointers) {
          if (!allStaticMappings.some(existing => existing.resourceName === p.resourceName)) {
            allStaticMappings.push(p);
          }
        }
      }
      fullArticle.staticBookMappings = allStaticMappings;

      // Refresh PYQ mappings across all correlated subjects
      const allPyqs: PreviousQuestion[] = [];
      for (const subj of subjectsToScan) {
        const pyqs = findMatchingPYQs(subj, result.topic, result.tags);
        for (const q of pyqs) {
          if (!allPyqs.some(existing => existing.id === q.id)) {
            allPyqs.push(q);
          }
        }
      }
      fullArticle.previousQuestions = allPyqs.slice(0, 3);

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
