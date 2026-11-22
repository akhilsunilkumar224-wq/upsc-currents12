// Unified Classifier Dispatcher (Gemini AI + Academic Rubric Engine)
import { classifyWithGemini, AIClassificationResult } from './gemini-classifier';
import { classifyWithAcademicRules } from './academic-classifier';
import { getClassifierConfig } from './settings';

export async function classifyArticle(
  title: string,
  excerpt: string,
  publisher: string
): Promise<AIClassificationResult> {
  const config = getClassifierConfig();

  // If Gemini API Key is present and provider is gemini, attempt Gemini AI classification
  if (config.geminiApiKey && config.geminiApiKey.trim().length > 0) {
    try {
      const geminiResult = await classifyWithGemini(
        title,
        excerpt,
        publisher,
        config.geminiApiKey,
        config.modelName
      );
      if (geminiResult) {
        return geminiResult;
      }
    } catch (err) {
      console.warn('Gemini classification threw exception, using academic rubric fallback:', err);
    }
  }

  // High-precision academic rubric fallback
  return classifyWithAcademicRules(title, excerpt);
}
