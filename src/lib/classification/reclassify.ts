// Re-classification Service for UPSC CSE Articles
import { getDb, saveArticle, getArticleById } from '../db';
import { classifyArticle } from './classifier';
import { getStaticPointersForArticle } from '../static-references';
import { findMatchingPYQs } from '../pyq-bank';
import { Article } from '../types';

export async function reclassifyAllArticles(): Promise<{
  totalProcessed: number;
  updatedCount: number;
  details: Array<{ id: string; title: string; oldSubject: string; newSubject: string; classifierUsed: string }>;
}> {
  const db = getDb();
  const rows = db.prepare(`
    SELECT a.id, a.title, a.excerpt, a.publisher, c.primary_subject as old_subject
    FROM articles a
    LEFT JOIN classifications c ON a.id = c.article_id
  `).all() as Array<{ id: string; title: string; excerpt: string; publisher: string; old_subject: string }>;

  const details: Array<{ id: string; title: string; oldSubject: string; newSubject: string; classifierUsed: string }> = [];
  let updatedCount = 0;

  for (const row of rows) {
    const fullArticle = getArticleById(row.id);
    if (!fullArticle) continue;

    // Run classification through Gemini AI or academic engine
    const aiResult = await classifyArticle(row.title, row.excerpt || '', row.publisher);

    // Update classification fields
    fullArticle.classification.primarySubject = aiResult.primarySubject;
    fullArticle.classification.secondarySubjects = aiResult.secondarySubjects;
    fullArticle.classification.paper = aiResult.paper;
    fullArticle.classification.stage = aiResult.stage;
    fullArticle.classification.topic = aiResult.topic;
    fullArticle.classification.subtopic = aiResult.subtopic;
    fullArticle.classification.syllabusCodes = [aiResult.syllabusCode];
    fullArticle.classification.officialSyllabusPhrase = aiResult.officialSyllabusPhrase;
    fullArticle.classification.syllabusConnectionExplanation = aiResult.syllabusConnectionExplanation;
    fullArticle.classification.importanceScore = aiResult.importanceScore;
    fullArticle.classification.importanceReason = aiResult.importanceReason;
    fullArticle.classification.tags = aiResult.tags;
    fullArticle.classification.rationale = aiResult.rationale;

    // Update study analysis
    if (fullArticle.studyAnalysis) {
      fullArticle.studyAnalysis.mainsReady.gsPaper = aiResult.paper;
      fullArticle.studyAnalysis.mainsReady.syllabusHeading = aiResult.officialSyllabusPhrase;
      if (aiResult.mainsDimensions.length > 0) {
        fullArticle.studyAnalysis.mainsReady.dimensions = aiResult.mainsDimensions;
      }
      if (aiResult.prelimsFacts.length > 0) {
        fullArticle.studyAnalysis.prelimsReady.keyFacts = aiResult.prelimsFacts;
      }
      fullArticle.studyAnalysis.modelVersion = aiResult.classifierUsed;
    }

    // Refresh static book and PYQ mappings based on corrected subject & topic
    fullArticle.staticBookMappings = getStaticPointersForArticle(
      fullArticle.id,
      aiResult.primarySubject,
      aiResult.topic,
      fullArticle.excerpt
    );

    fullArticle.previousQuestions = findMatchingPYQs(
      aiResult.primarySubject,
      aiResult.topic,
      aiResult.tags
    ).slice(0, 2);

    saveArticle(fullArticle);
    updatedCount++;

    details.push({
      id: row.id,
      title: row.title,
      oldSubject: row.old_subject || 'Unknown',
      newSubject: aiResult.primarySubject,
      classifierUsed: aiResult.classifierUsed
    });
  }

  return {
    totalProcessed: rows.length,
    updatedCount,
    details
  };
}
