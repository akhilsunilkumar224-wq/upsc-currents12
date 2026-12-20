// Canonical Staged AI Pipeline Orchestrator for UPSC.Currents
// Replaces the single-call mega-prompt with:
// Stage 0 (normalisation) -> Cache check -> Stage 1 (relevance + classification)
// -> Stage 2 (evidence extraction) -> Stage 3 (deterministic syllabus validation)
// -> Stage 4 (study synthesis) -> Stage 5 (deterministic retrieval-only PYQ/book matching)
// -> Stage 6 (validation + provenance assembly).

import {
  AIProcessingMetadata,
  AIProcessingStatus,
  Article,
  ArticleSourceInfo,
  ClaimCitation,
  PYQRecord,
  StaticReferenceRecord,
  TokenUsage
} from '../types';
import { getClassifierConfig } from '../classification/settings';
import {
  getCandidateSyllabusItems,
  SYLLABUS_REGISTRY_METADATA
} from '../syllabus-data';
import { findMatchingPYQs } from '../pyq-bank';
import { getStaticPointersForArticle, REFERENCE_BANK_VERSION } from '../static-references';
import { callGemini } from './gemini-client';
import {
  formatSyllabusCandidates,
  STAGE1_CLASSIFICATION_PROMPT,
  STAGE2_EVIDENCE_PROMPT,
  STAGE4_SYNTHESIS_PROMPT
} from './prompts';
import { wrapUntrustedArticleData } from './security';
import {
  determineValidationStatus,
  parseStrictJson,
  validateStage1Output,
  validateStage2Output,
  validateStage4Output,
  validateStaticReferenceIntegrity,
  validateSyllabusMapping
} from './validators';
import { classifyConservatively } from './fallback';
import { TAXONOMY_VERSION } from './taxonomy';
import { isStrictlyEnglishText } from '../ingestion/adapters/source-adapter';
import {
  computeCacheKey,
  computeContentHash,
  MODEL_POLICY_VERSION,
  PIPELINE_PROMPT_VERSION,
  SCHEMA_VERSION
} from './versions';

export interface PipelineInput {
  articleId: string;
  title: string;
  excerpt: string;
  publisher: string;
  canonicalUrl: string;
  publishedAtUtc: string;
  publishedAtIstFormatted: string;
  editionDateIndia: string;
  sources: ArticleSourceInfo[];
  existingArticle?: Article | null;
  forceEnrich?: boolean;
  reason?: string;
}

export interface PipelineOutput {
  outcome: 'excluded' | 'validated' | 'needs_review' | 'failed' | 'cache_hit';
  status: AIProcessingStatus;
  article: Article | null;
  usedFallback: boolean;
  shouldPersist: boolean;
  errors: string[];
  warnings: string[];
  metadata: AIProcessingMetadata;
}

function addTokens(a: TokenUsage, b: TokenUsage): TokenUsage {
  return {
    promptTokens: a.promptTokens + b.promptTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    totalTokens: a.totalTokens + b.totalTokens
  };
}

/**
 * Prevents overwriting a better validated Gemini analysis with a weaker fallback or invalid output.
 */
export function shouldReplaceExistingAnalysis(
  existing: Article | null | undefined,
  nextStatus: AIProcessingStatus,
  nextUsedFallback: boolean,
  forceEnrich: boolean
): boolean {
  if (!existing?.studyAnalysis) return true;
  const existingStatus = existing.studyAnalysis.validationStatus || existing.aiProcessingStatus;
  const existingIsGoodGemini =
    (existingStatus === 'validated' || existing.studyAnalysis.reviewStatus === 'ai_validated' || existing.studyAnalysis.reviewStatus === 'verified') &&
    !existing.studyAnalysis.modelVersion?.startsWith('deterministic-rules');

  if (existingIsGoodGemini && (nextUsedFallback || nextStatus === 'failed')) {
    return false;
  }
  if (existing.studyAnalysis.reviewStatus === 'verified' && !forceEnrich) {
    // Human-verified content is never silently overwritten automatically
    return false;
  }
  return true;
}

export async function runArticleAIPipeline(input: PipelineInput): Promise<PipelineOutput> {
  const startMs = Date.now();
  const config = getClassifierConfig();
  const apiKey = (config.geminiApiKey || '').trim();

  const cleanTitle = input.title.trim();
  const cleanExcerpt = input.excerpt.trim();
  const cleanPublisher = input.publisher.trim();
  const contentHash = computeContentHash(cleanTitle, cleanExcerpt, cleanPublisher);
  const cacheKey = computeCacheKey(contentHash);

  // Strict English-only gate: reject non-English input before any Gemini call
  if (!isStrictlyEnglishText(cleanTitle) || (cleanExcerpt && !isStrictlyEnglishText(cleanExcerpt))) {
    const meta: AIProcessingMetadata = {
      schemaVersion: SCHEMA_VERSION,
      promptVersion: PIPELINE_PROMPT_VERSION,
      syllabusVersion: SYLLABUS_REGISTRY_METADATA.syllabusVersion,
      taxonomyVersion: TAXONOMY_VERSION,
      referenceBankVersion: REFERENCE_BANK_VERSION,
      modelPolicyVersion: MODEL_POLICY_VERSION,
      contentHash,
      cacheKey,
      classifierUsed: 'english-only-gate',
      modelsUsed: [],
      validationStatus: 'excluded',
      validationErrors: ['Non-English script detected; strict English-only policy enforced.'],
      validationWarnings: [],
      needsReview: false,
      tokenUsage: { promptTokens: 0, outputTokens: 0, totalTokens: 0 },
      latencyMs: Date.now() - startMs,
      retries: 0,
      cacheHit: false,
      generatedAt: new Date().toISOString()
    };
    return {
      outcome: 'excluded',
      status: 'excluded',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors: meta.validationErrors,
      warnings: [],
      metadata: meta
    };
  }

  const primarySourceId = input.sources.find(s => s.isPrimary)?.sourceId || input.sources[0]?.sourceId || `src-${input.articleId}`;
  const combinedSourceText = `${cleanTitle}\n${cleanExcerpt}`;

  let totalTokens: TokenUsage = { promptTokens: 0, outputTokens: 0, totalTokens: 0 };
  let totalRetries = 0;
  const modelsUsed = new Set<string>();
  const errors: string[] = [];
  const warnings: string[] = [];

  const makeMeta = (
    classifierUsed: string,
    status: AIProcessingStatus,
    needsReview: boolean,
    cacheHit: boolean = false
  ): AIProcessingMetadata => ({
    schemaVersion: SCHEMA_VERSION,
    promptVersion: PIPELINE_PROMPT_VERSION,
    syllabusVersion: SYLLABUS_REGISTRY_METADATA.syllabusVersion,
    taxonomyVersion: TAXONOMY_VERSION,
    referenceBankVersion: REFERENCE_BANK_VERSION,
    modelPolicyVersion: MODEL_POLICY_VERSION,
    contentHash,
    cacheKey,
    classifierUsed,
    modelsUsed: Array.from(modelsUsed),
    validationStatus: status,
    validationErrors: errors,
    validationWarnings: warnings,
    needsReview,
    tokenUsage: totalTokens,
    latencyMs: Date.now() - startMs,
    retries: totalRetries,
    cacheHit,
    generatedAt: new Date().toISOString()
  });

  // ---- Idempotent Cache Check ----
  const existingCacheKey = input.existingArticle?.studyAnalysis?.aiMetadata?.cacheKey;
  const existingStatus = input.existingArticle?.studyAnalysis?.validationStatus;
  if (
    !input.forceEnrich &&
    input.existingArticle &&
    existingCacheKey === cacheKey &&
    existingStatus === 'validated'
  ) {
    return {
      outcome: 'cache_hit',
      status: 'validated',
      article: input.existingArticle,
      usedFallback: false,
      shouldPersist: false,
      errors: [],
      warnings: [],
      metadata: makeMeta(
        input.existingArticle.studyAnalysis.aiMetadata?.classifierUsed || 'cache',
        'validated',
        false,
        true
      )
    };
  }

  // ---- If no Gemini API key configured, use conservative deterministic fallback ----
  if (!apiKey) {
    warnings.push('GEMINI_API_KEY is not configured; using conservative deterministic fallback.');
    return buildFallbackOutput(input, contentHash, cacheKey, primarySourceId, totalTokens, totalRetries, startMs, errors, warnings);
  }

  // ---- STAGE 1: Relevance & Classification (fast model, compact syllabus candidates) ----
  const candidateItems = getCandidateSyllabusItems(combinedSourceText, undefined, 8);
  const candidateCodes = candidateItems.map(c => c.code);

  const stage1UserPrompt = [
    `SOURCE_ID: ${primarySourceId}`,
    `PUBLISHER: ${cleanPublisher}`,
    `EDITION_DATE_IST: ${input.editionDateIndia}`,
    wrapUntrustedArticleData('headline', cleanTitle, 500),
    wrapUntrustedArticleData('article_excerpt', cleanExcerpt, 5000),
    `CANDIDATE SYLLABUS ENTRIES (select codes ONLY from this list):\n${formatSyllabusCandidates(candidateItems)}`
  ].join('\n\n');

  const stage1Call = await callGemini({
    apiKey,
    model: config.fastModel || config.modelName,
    fallbackModels: [],
    systemInstruction: STAGE1_CLASSIFICATION_PROMPT,
    contents: [{ role: 'user', parts: [{ text: stage1UserPrompt }] }],
    temperature: 0.1,
    maxOutputTokens: 900,
    responseMimeType: 'application/json',
    timeoutMs: 20_000,
    maxRetries: 2
  });

  totalTokens = addTokens(totalTokens, stage1Call.tokenUsage);
  totalRetries += stage1Call.retries;
  if (stage1Call.ok) modelsUsed.add(stage1Call.modelUsed);

  if (!stage1Call.ok) {
    warnings.push(`Stage 1 Gemini call failed (${stage1Call.error || 'unknown error'}); falling back to conservative rules.`);
    return buildFallbackOutput(input, contentHash, cacheKey, primarySourceId, totalTokens, totalRetries, startMs, errors, warnings);
  }

  const s1Parsed = parseStrictJson(stage1Call.text);
  if (!s1Parsed.ok) {
    errors.push(`Stage 1 JSON syntax error: ${s1Parsed.error}`);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${stage1Call.modelUsed})`, 'failed', true)
    };
  }

  const s1Validated = validateStage1Output(s1Parsed.data, combinedSourceText, primarySourceId, candidateCodes);
  warnings.push(...s1Validated.warnings);
  if (!s1Validated.ok || !s1Validated.result) {
    errors.push(...s1Validated.errors);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${stage1Call.modelUsed})`, 'failed', true)
    };
  }

  const classification = s1Validated.result;

  // HARD STOP: Excluded articles incur ZERO downstream Gemini calls!
  if (classification.relevanceDecision === 'exclude' || !classification.isUPSCRelevant) {
    const isExcluded = classification.relevanceDecision === 'exclude';
    const meta = makeMeta(
      `Gemini AI (${stage1Call.modelUsed})`,
      isExcluded ? 'excluded' : 'needs_review',
      !isExcluded
    );
    return {
      outcome: isExcluded ? 'excluded' : 'needs_review',
      status: isExcluded ? 'excluded' : 'needs_review',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: meta
    };
  }

  // ---- STAGE 2: Evidence Extraction & Quick Brief (fast model) ----
  const stage2UserPrompt = [
    `SOURCE_ID: ${primarySourceId}`,
    `PUBLISHER: ${cleanPublisher}`,
    `APPROVED_SUBJECT: ${classification.primarySubject}`,
    `APPROVED_TOPIC: ${classification.topic}`,
    wrapUntrustedArticleData('headline', cleanTitle, 500),
    wrapUntrustedArticleData('article_excerpt', cleanExcerpt, 5000)
  ].join('\n\n');

  const stage2Call = await callGemini({
    apiKey,
    model: config.fastModel || config.modelName,
    fallbackModels: [],
    systemInstruction: STAGE2_EVIDENCE_PROMPT,
    contents: [{ role: 'user', parts: [{ text: stage2UserPrompt }] }],
    temperature: 0.1,
    maxOutputTokens: 800,
    responseMimeType: 'application/json',
    timeoutMs: 20_000,
    maxRetries: 2
  });

  totalTokens = addTokens(totalTokens, stage2Call.tokenUsage);
  totalRetries += stage2Call.retries;
  if (stage2Call.ok) modelsUsed.add(stage2Call.modelUsed);

  if (!stage2Call.ok) {
    errors.push(`Stage 2 evidence extraction failed: ${stage2Call.error || 'unknown error'}`);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${Array.from(modelsUsed).join(', ')})`, 'failed', true)
    };
  }

  const s2Parsed = parseStrictJson(stage2Call.text);
  if (!s2Parsed.ok) {
    errors.push(`Stage 2 JSON syntax error: ${s2Parsed.error}`);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${Array.from(modelsUsed).join(', ')})`, 'failed', true)
    };
  }

  const s2Validated = validateStage2Output(s2Parsed.data, combinedSourceText, primarySourceId);
  warnings.push(...s2Validated.warnings);
  if (!s2Validated.ok || !s2Validated.result) {
    errors.push(...s2Validated.errors);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${Array.from(modelsUsed).join(', ')})`, 'failed', true)
    };
  }

  const evidencePack = s2Validated.result;

  // ---- STAGE 3: Deterministic Syllabus Mapping Validation ----
  const syllabusMap = validateSyllabusMapping(classification);
  warnings.push(...syllabusMap.errors);

  // ---- STAGE 4: Study Synthesis (Prelims + Mains + Optional Essay + Quick Revision) ----
  // Pass compact evidence pack + approved syllabus mapping (NOT giant duplicate payloads!)
  const synthesisModel =
    classification.importanceScore >= 4 && config.synthesisModel
      ? config.synthesisModel
      : config.fastModel || config.modelName;

  const compactEvidenceJson = JSON.stringify({
    headline: cleanTitle,
    publisher: cleanPublisher,
    primarySubject: classification.primarySubject,
    paper: syllabusMap.primaryPaper,
    papers: syllabusMap.papers,
    topic: classification.topic,
    officialSyllabusPhrase: syllabusMap.officialSyllabusPhrase,
    quickBrief: evidencePack.quickBrief,
    factAnalysisUncertainty: evidencePack.whyItMatters.factAnalysisUncertainty
  });

  const stage4UserPrompt = [
    `APPROVED EVIDENCE PACK AND SYLLABUS MAPPING:\n${compactEvidenceJson}`,
    `Generate Prelims, Mains, optional Essay (null if not genuinely supported), and Quick Revision strictly from this evidence pack.`
  ].join('\n\n');

  const stage4Call = await callGemini({
    apiKey,
    model: synthesisModel,
    fallbackModels: [],
    systemInstruction: STAGE4_SYNTHESIS_PROMPT,
    contents: [{ role: 'user', parts: [{ text: stage4UserPrompt }] }],
    temperature: 0.15,
    maxOutputTokens: 2000,
    responseMimeType: 'application/json',
    timeoutMs: 35_000,
    maxRetries: 2
  });

  totalTokens = addTokens(totalTokens, stage4Call.tokenUsage);
  totalRetries += stage4Call.retries;
  if (stage4Call.ok) modelsUsed.add(stage4Call.modelUsed);

  if (!stage4Call.ok) {
    errors.push(`Stage 4 study synthesis failed: ${stage4Call.error || 'unknown error'}`);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${Array.from(modelsUsed).join(', ')})`, 'failed', true)
    };
  }

  const s4Parsed = parseStrictJson(stage4Call.text);
  if (!s4Parsed.ok) {
    errors.push(`Stage 4 JSON syntax error: ${s4Parsed.error}`);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${Array.from(modelsUsed).join(', ')})`, 'failed', true)
    };
  }

  const s4Validated = validateStage4Output(
    s4Parsed.data,
    syllabusMap.primaryPaper!,
    syllabusMap.officialSyllabusPhrase,
    combinedSourceText
  );
  warnings.push(...s4Validated.warnings);
  if (!s4Validated.ok || !s4Validated.prelimsNotes || !s4Validated.mainsReady || !s4Validated.quickRevision) {
    errors.push(...s4Validated.errors);
    return {
      outcome: 'failed',
      status: 'failed',
      article: null,
      usedFallback: false,
      shouldPersist: false,
      errors,
      warnings,
      metadata: makeMeta(`Gemini AI (${Array.from(modelsUsed).join(', ')})`, 'failed', true)
    };
  }

  // ---- STAGE 5: Retrieval-Only PYQ & Static Reference Matching (NO Gemini generation!) ----
  const staticBookMappings: StaticReferenceRecord[] = [];
  const allSubjects = [classification.primarySubject!, ...classification.secondarySubjects];
  for (const subj of allSubjects) {
    const matches = getStaticPointersForArticle(
      input.articleId,
      subj,
      classification.topic,
      combinedSourceText,
      2
    );
    for (const m of matches) {
      if (!staticBookMappings.some(existing => existing.id === m.id)) {
        staticBookMappings.push(validateStaticReferenceIntegrity(m));
      }
    }
  }

  const previousQuestions: PYQRecord[] = findMatchingPYQs(
    syllabusMap.syllabusCodes,
    classification.topic,
    classification.tags,
    { includeNeedsReview: false, maxResults: 4 }
  );

  // ---- STAGE 6: Final Validation Status & Honest Provenance ----
  const needsReview = classification.needsReview || syllabusMap.needsReview || warnings.length > 0;
  const finalStatus = determineValidationStatus(errors, warnings, needsReview, false);
  const classifierLabel = `Gemini AI (${Array.from(modelsUsed).join(', ')})`;
  const meta = makeMeta(classifierLabel, finalStatus, needsReview, false);

  const citations: ClaimCitation[] = [
    {
      claim: cleanTitle,
      sourceTitle: cleanPublisher,
      sourceUrl: input.canonicalUrl,
      evidenceType: 'reported_fact'
    },
    ...evidencePack.evidenceClaims
      .filter(ec => ec.verifiedSpan)
      .slice(0, 4)
      .map(ec => ({
        claim: ec.claim,
        sourceTitle: cleanPublisher,
        sourceUrl: input.canonicalUrl,
        evidenceQuote: ec.evidenceQuote,
        evidenceType: ec.evidenceType
      }))
  ];

  const article: Article = {
    id: input.articleId,
    title: cleanTitle,
    canonicalUrl: input.canonicalUrl,
    publisher: cleanPublisher,
    publishedAtUtc: input.publishedAtUtc,
    publishedAtIstFormatted: input.publishedAtIstFormatted,
    ingestedAtUtc: new Date().toISOString(),
    excerpt: cleanExcerpt,
    language: 'en',
    editionDateIndia: input.editionDateIndia,
    isSample: false,
    contentHash,
    aiProcessingStatus: finalStatus,
    sources: input.sources,
    isBookmarked: input.existingArticle?.isBookmarked,
    classification: {
      id: `c-${input.articleId}`,
      articleId: input.articleId,
      primarySubject: classification.primarySubject!,
      secondarySubjects: classification.secondarySubjects,
      correlatedSubjects: [classification.primarySubject!, ...classification.secondarySubjects],
      papers: syllabusMap.papers,
      topicCorrelations: syllabusMap.topicCorrelations,
      topic: classification.topic,
      subtopic: classification.subtopic,
      stage: classification.stage,
      paper: syllabusMap.primaryPaper!,
      syllabusCodes: syllabusMap.syllabusCodes,
      officialSyllabusPhrase: syllabusMap.officialSyllabusPhrase,
      syllabusConnectionExplanation: syllabusMap.syllabusConnectionExplanation,
      importanceScore: classification.importanceScore,
      importanceReason: classification.importanceReason,
      tags: classification.tags,
      confidence: classification.confidence,
      confidenceLevel: classification.confidenceLevel,
      rationale: classification.rationale,
      relevanceDecision: classification.relevanceDecision,
      relevanceReason: classification.relevanceReason,
      needsReview,
      unmappedTopic: syllabusMap.unmapped,
      evidenceRefs: classification.evidenceRefs
    },
    studyAnalysis: {
      id: `sa-${input.articleId}`,
      articleId: input.articleId,
      quickBrief: evidencePack.quickBrief,
      whyItMatters: evidencePack.whyItMatters,
      prelimsReady: s4Validated.prelimsNotes,
      mainsReady: s4Validated.mainsReady,
      essayConnection: s4Validated.essayConnection,
      quickRevision: s4Validated.quickRevision,
      citations,
      evidenceClaims: evidencePack.evidenceClaims,
      modelVersion: classifierLabel,
      promptVersion: PIPELINE_PROMPT_VERSION,
      // AI-generated content is NEVER automatically labelled human-verified!
      reviewStatus: finalStatus === 'validated' ? 'ai_validated' : 'needs_review',
      validationStatus: finalStatus,
      validationErrors: [...errors, ...warnings],
      aiMetadata: meta
    },
    staticBookMappings: staticBookMappings.slice(0, 4),
    previousQuestions
  };

  return {
    outcome: finalStatus === 'validated' ? 'validated' : 'needs_review',
    status: finalStatus,
    article,
    usedFallback: false,
    shouldPersist: shouldReplaceExistingAnalysis(input.existingArticle, finalStatus, false, Boolean(input.forceEnrich)),
    errors,
    warnings,
    metadata: meta
  };
}

function buildFallbackOutput(
  input: PipelineInput,
  contentHash: string,
  cacheKey: string,
  _primarySourceId: string,
  tokenUsage: TokenUsage,
  retries: number,
  startMs: number,
  errors: string[],
  warnings: string[]
): PipelineOutput {
  const fb = classifyConservatively(
    input.articleId,
    input.title,
    input.excerpt,
    input.publisher,
    input.canonicalUrl
  );

  const isExcluded = fb.classification.relevanceDecision === 'exclude';
  const status: AIProcessingStatus = isExcluded ? 'excluded' : 'needs_review';
  const meta: AIProcessingMetadata = {
    schemaVersion: SCHEMA_VERSION,
    promptVersion: 'deterministic-rules-v1',
    syllabusVersion: SYLLABUS_REGISTRY_METADATA.syllabusVersion,
    taxonomyVersion: TAXONOMY_VERSION,
    referenceBankVersion: REFERENCE_BANK_VERSION,
    modelPolicyVersion: MODEL_POLICY_VERSION,
    contentHash,
    cacheKey,
    classifierUsed: 'deterministic-rules-v1',
    modelsUsed: [],
    validationStatus: status,
    validationErrors: errors,
    validationWarnings: warnings,
    needsReview: !isExcluded,
    tokenUsage,
    latencyMs: Date.now() - startMs,
    retries,
    cacheHit: false,
    generatedAt: new Date().toISOString()
  };

  if (!fb.classification.primarySubject || !fb.classification.paper || !fb.minimalStudyAnalysis) {
    return {
      outcome: isExcluded ? 'excluded' : 'needs_review',
      status,
      article: null,
      usedFallback: true,
      shouldPersist: false,
      errors,
      warnings,
      metadata: meta
    };
  }

  fb.minimalStudyAnalysis.aiMetadata = meta;

  const staticBookMappings = getStaticPointersForArticle(
    input.articleId,
    fb.classification.primarySubject,
    fb.classification.topic,
    `${input.title} ${input.excerpt}`,
    2
  ).map(validateStaticReferenceIntegrity);

  const previousQuestions = findMatchingPYQs(
    fb.classification.syllabusCodes,
    fb.classification.topic,
    fb.classification.tags,
    { includeNeedsReview: false, maxResults: 4 }
  );

  const article: Article = {
    id: input.articleId,
    title: input.title.trim(),
    canonicalUrl: input.canonicalUrl,
    publisher: input.publisher.trim(),
    publishedAtUtc: input.publishedAtUtc,
    publishedAtIstFormatted: input.publishedAtIstFormatted,
    ingestedAtUtc: new Date().toISOString(),
    excerpt: input.excerpt.trim(),
    language: 'en',
    editionDateIndia: input.editionDateIndia,
    isSample: false,
    contentHash,
    aiProcessingStatus: status,
    sources: input.sources,
    isBookmarked: input.existingArticle?.isBookmarked,
    classification: {
      id: `c-${input.articleId}`,
      articleId: input.articleId,
      primarySubject: fb.classification.primarySubject,
      secondarySubjects: fb.classification.secondarySubjects,
      correlatedSubjects: [fb.classification.primarySubject, ...fb.classification.secondarySubjects],
      papers: fb.classification.papers,
      topicCorrelations: [],
      topic: fb.classification.topic,
      subtopic: fb.classification.subtopic,
      stage: fb.classification.stage,
      paper: fb.classification.paper,
      syllabusCodes: fb.classification.syllabusCodes,
      officialSyllabusPhrase: fb.classification.officialSyllabusPhrase,
      syllabusConnectionExplanation: fb.classification.syllabusConnectionExplanation,
      importanceScore: fb.classification.importanceScore,
      importanceReason: fb.classification.importanceReason,
      tags: fb.classification.tags,
      confidence: fb.classification.confidence,
      confidenceLevel: fb.classification.confidenceLevel,
      rationale: fb.classification.rationale,
      relevanceDecision: fb.classification.relevanceDecision,
      relevanceReason: fb.classification.relevanceReason,
      needsReview: true,
      unmappedTopic: fb.classification.unmappedTopic,
      evidenceRefs: []
    },
    studyAnalysis: fb.minimalStudyAnalysis,
    staticBookMappings,
    previousQuestions
  };

  return {
    outcome: 'needs_review',
    status,
    article,
    usedFallback: true,
    shouldPersist: shouldReplaceExistingAnalysis(input.existingArticle, status, true, Boolean(input.forceEnrich)),
    errors,
    warnings,
    metadata: meta
  };
}
