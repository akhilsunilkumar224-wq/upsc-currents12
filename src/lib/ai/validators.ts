// 5-Layer Output Validation Engine (Syntax, Structural Schema, Registry, Semantic, Evidence)
// Implements Skills Pack 11_OUTPUT_SCHEMA_AND_VALIDATION.md with zero external dependencies.

import {
  AIProcessingStatus,
  ArticleClassificationResult,
  ArticleEvidencePack,
  ConfidenceLevel,
  EssayConnection,
  EvidenceClaim,
  EvidenceType,
  GSPaperType,
  MainsAnalysis,
  PrelimsNotes,
  QuickRevisionRecap,
  RelevanceDecisionType,
  SubjectType,
  SyllabusMappingResult,
  SubjectCorrelation,
  StaticReferenceRecord
} from '../types';
import {
  hasExplicitEthicsSignal,
  hasGenuineScienceTechSignal,
  hasGovernanceLocalOrPortalSignal,
  isValidPaper,
  isValidStage,
  isValidSubject,
  normalizeAndValidateTags
} from './taxonomy';
import {
  getSyllabusItemByCode,
  isCodeValidForPaper,
  isValidSyllabusCode
} from '../syllabus-data';
import { getStaticReferenceById } from '../static-references';
import { containsNonEnglishScript } from '../ingestion/adapters/source-adapter';

const MAX_JSON_RESPONSE_CHARS = 50_000;
const VALID_RELEVANCE: RelevanceDecisionType[] = ['include', 'exclude', 'needs_review'];
const VALID_CONFIDENCE: ConfidenceLevel[] = ['high', 'medium', 'low'];
const VALID_EVIDENCE_TYPES: EvidenceType[] = ['reported_fact', 'verified_context', 'analysis', 'uncertainty'];

export function confidenceLevelToNumeric(level: ConfidenceLevel): number {
  if (level === 'high') return 0.85;
  if (level === 'medium') return 0.6;
  return 0.3;
}

// ---------- Layer 1: Strict Syntax Validation ----------

export function parseStrictJson(rawText: string): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  if (typeof rawText !== 'string') {
    return { ok: false, error: 'Response is not a string.' };
  }
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty JSON response.' };
  }
  if (trimmed.length > MAX_JSON_RESPONSE_CHARS) {
    return { ok: false, error: `JSON response exceeds size limit (${MAX_JSON_RESPONSE_CHARS} chars).` };
  }
  if (/^```/.test(trimmed) || /```$/.test(trimmed)) {
    return { ok: false, error: 'JSON response contains prohibited Markdown code fences.' };
  }
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    return { ok: false, error: 'JSON response must be a single object without preamble or trailing text.' };
  }
  if (containsNonEnglishScript(trimmed)) {
    return { ok: false, error: 'Strict English-only violation: response contains non-English script characters.' };
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Parsed JSON must be an object.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Malformed JSON';
    return { ok: false, error: `Invalid JSON syntax: ${msg}` };
  }
}

function asTrimmedString(val: unknown, maxLen: number = 1200): string | null {
  if (typeof val !== 'string') return null;
  const s = val.trim();
  return s.length <= maxLen ? s : s.slice(0, maxLen);
}

function asStringArray(val: unknown, maxItems: number, maxLen: number = 400): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const item of val) {
    if (typeof item === 'string') {
      const s = item.trim();
      if (s) out.push(s.length <= maxLen ? s : s.slice(0, maxLen));
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function rejectUnknownKeys(obj: Record<string, unknown>, allowed: string[]): string[] {
  const allowedSet = new Set(allowed);
  return Object.keys(obj).filter(k => !allowedSet.has(k));
}

// ---------- Layer 5: Evidence Span Validation ----------

function normalizeForMatch(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function validateEvidenceClaims(
  rawClaims: unknown,
  sourceTextById: Record<string, string>,
  defaultSourceId: string
): { validClaims: EvidenceClaim[]; warnings: string[] } {
  const warnings: string[] = [];
  if (!Array.isArray(rawClaims)) return { validClaims: [], warnings };

  const validClaims: EvidenceClaim[] = [];
  for (const item of rawClaims.slice(0, 12)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const claim = asTrimmedString(rec.claim, 400);
    const quote = asTrimmedString(rec.evidenceQuote ?? rec.evidence_quote, 320);
    const sourceId = asTrimmedString(rec.sourceId ?? rec.source_id, 120) || defaultSourceId;
    const rawType = asTrimmedString(rec.evidenceType ?? rec.evidence_type, 40) as EvidenceType | null;

    if (!claim || !rawType || !VALID_EVIDENCE_TYPES.includes(rawType)) {
      warnings.push('Dropped malformed evidence claim.');
      continue;
    }

    const sourceBody = sourceTextById[sourceId];
    if (!sourceBody) {
      warnings.push(`Evidence sourceId "${sourceId}" not found in supplied sources.`);
      continue;
    }

    let verifiedSpan = false;
    if (quote && quote.length >= 6) {
      verifiedSpan = normalizeForMatch(sourceBody).includes(normalizeForMatch(quote));
      if (!verifiedSpan) {
        warnings.push(`Evidence quote could not be matched verbatim in source "${sourceId}".`);
      }
    }

    validClaims.push({
      claim,
      evidenceQuote: quote || '',
      sourceId,
      evidenceType: rawType,
      verifiedSpan
    });
  }

  return { validClaims, warnings };
}

// ---------- Stage 1 Validator (Classification & Relevance) ----------

const STAGE1_ALLOWED_KEYS = [
  'isUPSCRelevant',
  'relevanceDecision',
  'relevanceReason',
  'primarySubject',
  'secondarySubjects',
  'paper',
  'papers',
  'topic',
  'subtopic',
  'syllabusCodes',
  'officialSyllabusPhrase',
  'syllabusConnectionExplanation',
  'stage',
  'importanceScore',
  'importanceReason',
  'tags',
  'rationale',
  'confidence',
  'needsReview',
  'unmappedTopic',
  'evidenceRefs'
];

export function validateStage1Output(
  raw: Record<string, unknown>,
  sourceText: string,
  sourceId: string,
  allowedCandidateCodes: string[]
): {
  ok: boolean;
  result?: ArticleClassificationResult;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const unknown = rejectUnknownKeys(raw, STAGE1_ALLOWED_KEYS);
  if (unknown.length > 0) {
    errors.push(`Unexpected Stage 1 keys: ${unknown.join(', ')}`);
  }

  // NO fabricated defaults for required core fields!
  if (typeof raw.isUPSCRelevant !== 'boolean') {
    errors.push('Missing or non-boolean isUPSCRelevant.');
  }
  const relevanceDecision = asTrimmedString(raw.relevanceDecision, 30) as RelevanceDecisionType | null;
  if (!relevanceDecision || !VALID_RELEVANCE.includes(relevanceDecision)) {
    errors.push('Missing or invalid relevanceDecision.');
  }
  const relevanceReason = asTrimmedString(raw.relevanceReason, 500);
  if (!relevanceReason) {
    errors.push('Missing relevanceReason.');
  }
  const confidenceLevel = asTrimmedString(raw.confidence, 20) as ConfidenceLevel | null;
  if (!confidenceLevel || !VALID_CONFIDENCE.includes(confidenceLevel)) {
    errors.push('Missing or invalid confidence level (expected high/medium/low).');
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  const isRelevant = raw.isUPSCRelevant as boolean;
  const { validClaims, warnings: evWarnings } = validateEvidenceClaims(
    raw.evidenceRefs,
    { [sourceId]: sourceText },
    sourceId
  );
  warnings.push(...evWarnings);

  // Exclude / insufficient-evidence path: stop strictly without requiring subjects/papers
  if (!isRelevant || relevanceDecision === 'exclude' || (relevanceDecision === 'needs_review' && raw.primarySubject === null)) {
    return {
      ok: true,
      errors,
      warnings,
      result: {
        isUPSCRelevant: false,
        relevanceDecision: relevanceDecision!,
        relevanceReason: relevanceReason!,
        primarySubject: null,
        secondarySubjects: [],
        paper: null,
        papers: [],
        topic: asTrimmedString(raw.topic, 200) || '',
        subtopic: asTrimmedString(raw.subtopic, 200) || '',
        syllabusCodes: [],
        officialSyllabusPhrase: '',
        syllabusConnectionExplanation: '',
        stage: isValidStage(raw.stage) ? raw.stage : 'Prelims & Mains',
        importanceScore:
          typeof raw.importanceScore === 'number' && Number.isInteger(raw.importanceScore) && raw.importanceScore >= 1 && raw.importanceScore <= 5
            ? raw.importanceScore
            : 1,
        importanceReason: asTrimmedString(raw.importanceReason, 300) || relevanceReason!,
        tags: [],
        rationale: asTrimmedString(raw.rationale, 500) || relevanceReason!,
        confidence: confidenceLevelToNumeric(confidenceLevel!),
        confidenceLevel: confidenceLevel!,
        needsReview: relevanceDecision === 'needs_review' || Boolean(raw.needsReview),
        unmappedTopic: true,
        evidenceRefs: validClaims
      }
    };
  }

  // Included/relevant path: strict enum & range validation (NO silent defaults to Polity/GS II!)
  if (!isValidSubject(raw.primarySubject)) {
    errors.push(`Invalid or missing primarySubject: "${String(raw.primarySubject)}".`);
  }
  if (!isValidPaper(raw.paper)) {
    errors.push(`Invalid or missing paper: "${String(raw.paper)}".`);
  }
  if (!isValidStage(raw.stage)) {
    errors.push(`Invalid or missing stage: "${String(raw.stage)}".`);
  }
  if (
    typeof raw.importanceScore !== 'number' ||
    !Number.isInteger(raw.importanceScore) ||
    raw.importanceScore < 1 ||
    raw.importanceScore > 5
  ) {
    errors.push('importanceScore must be an integer between 1 and 5.');
  }

  const topic = asTrimmedString(raw.topic, 200);
  if (!topic) {
    errors.push('Missing topic.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  const primarySubject = raw.primarySubject as SubjectType;
  const primaryPaper = raw.paper as GSPaperType;
  const stage = raw.stage as ArticleClassificationResult['stage'];

  // Secondary subjects: max 3 unique, never duplicate primary
  const rawSecondary = Array.isArray(raw.secondarySubjects) ? raw.secondarySubjects : [];
  const secondarySubjects: SubjectType[] = [];
  for (const s of rawSecondary) {
    if (!isValidSubject(s)) {
      warnings.push(`Ignored invalid secondarySubject: "${String(s)}".`);
      continue;
    }
    if (s !== primarySubject && !secondarySubjects.includes(s) && secondarySubjects.length < 3) {
      secondarySubjects.push(s);
    }
  }

  // Papers: primary first, max 2 by default
  const rawPapers = Array.isArray(raw.papers) ? raw.papers : [primaryPaper];
  const papers: GSPaperType[] = [primaryPaper];
  for (const p of rawPapers) {
    if (!isValidPaper(p)) {
      warnings.push(`Ignored invalid paper: "${String(p)}".`);
      continue;
    }
    if (!papers.includes(p)) {
      if (papers.length >= 2) {
        warnings.push(`Dropped excess paper mapping "${p}" (default max 2 papers).`);
      } else {
        papers.push(p);
      }
    }
  }

  // Semantic boundary checks (Layer 4)
  let needsReview = Boolean(raw.needsReview) || confidenceLevel === 'low' || relevanceDecision === 'needs_review';

  if (primarySubject === 'Science & Technology') {
    if (hasGovernanceLocalOrPortalSignal(sourceText) && !hasGenuineScienceTechSignal(sourceText)) {
      errors.push('Semantic violation: routine governance/local-body/portal article cannot be classified as Science & Technology.');
      return { ok: false, errors, warnings };
    }
    if (!hasGenuineScienceTechSignal(sourceText)) {
      warnings.push('Science & Technology classification lacks strong technical indicator in source text; flagged for review.');
      needsReview = true;
    }
  }

  if (
    (primaryPaper === 'GS IV' || papers.includes('GS IV') || primarySubject === 'Ethics') &&
    !hasExplicitEthicsSignal(sourceText)
  ) {
    warnings.push('GS IV / Ethics mapping lacks explicit ethical value/dilemma/probity term in source text; flagged for review.');
    if (primaryPaper === 'GS IV' || primarySubject === 'Ethics') {
      errors.push('Semantic violation: GS IV / Ethics requires explicit ethical dimension in article text.');
      return { ok: false, errors, warnings };
    }
    // Strip unwarranted secondary GS IV
    const idx = papers.indexOf('GS IV');
    if (idx > 0) papers.splice(idx, 1);
  }

  // Registry validation of syllabus codes
  const candidateSet = new Set(allowedCandidateCodes);
  const rawCodes = asStringArray(raw.syllabusCodes, 5, 60);
  const validCodes: string[] = [];

  for (const code of rawCodes) {
    if (!isValidSyllabusCode(code)) {
      warnings.push(`Rejected unknown syllabusCode "${code}".`);
      continue;
    }
    if (candidateSet.size > 0 && !candidateSet.has(code)) {
      warnings.push(`Rejected syllabusCode "${code}" outside supplied candidate set.`);
      continue;
    }
    if (!papers.some(p => isCodeValidForPaper(code, p))) {
      warnings.push(`Rejected syllabusCode "${code}" incompatible with selected paper(s) [${papers.join(', ')}].`);
      continue;
    }
    if (!validCodes.includes(code)) validCodes.push(code);
  }

  const unmappedTopic = validCodes.length === 0 || Boolean(raw.unmappedTopic);
  if (unmappedTopic) {
    warnings.push('No valid registered syllabus code matched; marked unmappedTopic for review.');
    needsReview = true;
  }

  // Always use canonical syllabus phrase from registry when code resolved
  const primaryItem = validCodes.length > 0 ? getSyllabusItemByCode(validCodes[0]) : undefined;
  const officialSyllabusPhrase = primaryItem ? primaryItem.officialPhrase : '';

  // Controlled tags normalization
  const rawTags = asStringArray(raw.tags, 15, 80);
  const { validTags, rejectedTags } = normalizeAndValidateTags(rawTags, primarySubject, primaryPaper, stage);
  if (rejectedTags.length > 0) {
    warnings.push(`Dropped non-controlled tags: ${rejectedTags.slice(0, 5).join(', ')}`);
  }

  return {
    ok: true,
    errors,
    warnings,
    result: {
      isUPSCRelevant: true,
      relevanceDecision: needsReview ? 'needs_review' : relevanceDecision!,
      relevanceReason: relevanceReason!,
      primarySubject,
      secondarySubjects,
      paper: primaryPaper,
      papers,
      topic: topic!,
      subtopic: asTrimmedString(raw.subtopic, 200) || '',
      syllabusCodes: validCodes,
      officialSyllabusPhrase,
      syllabusConnectionExplanation: asTrimmedString(raw.syllabusConnectionExplanation, 500) || '',
      stage,
      importanceScore: raw.importanceScore as number,
      importanceReason: asTrimmedString(raw.importanceReason, 400) || '',
      tags: validTags,
      rationale: asTrimmedString(raw.rationale, 600) || '',
      confidence: confidenceLevelToNumeric(confidenceLevel!),
      confidenceLevel: confidenceLevel!,
      needsReview,
      unmappedTopic,
      evidenceRefs: validClaims
    }
  };
}

// ---------- Stage 2 Validator (Evidence Pack & Quick Brief) ----------

const STAGE2_ALLOWED_KEYS = ['quickBrief', 'whyItMatters', 'evidenceClaims'];

function checkUnsupportedEnactedLaw(sourceText: string, generatedText: string): string | null {
  const sourceLooksDraft = /\b(bill|draft|proposal|proposed|consultation paper|pending approval|yet to be enacted|tabled)\b/i.test(sourceText);
  const sourceLooksEnacted = /\b(enacted|assent of the president|notified in the gazette|became law|now an act)\b/i.test(sourceText);
  const genSaysEnacted = /\b(enacted law|now enacted|became an act|has been enacted|law passed and enacted)\b/i.test(generatedText);

  if (sourceLooksDraft && !sourceLooksEnacted && genSaysEnacted) {
    return 'Semantic warning: source describes a draft/proposal/bill, but output references it as an enacted law.';
  }
  return null;
}

export function extractNumbers(text: string): string[] {
  const matches = text.match(/\b\d+(?:\.\d+)?%?\b/g) || [];
  // Filter out common benign single digits (1, 2, 3) used in phrasing/list numbering
  return matches.filter(m => m.length >= 2 || m.endsWith('%'));
}

export function validateStage2Output(
  raw: Record<string, unknown>,
  sourceText: string,
  sourceId: string
): {
  ok: boolean;
  result?: ArticleEvidencePack;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const unknown = rejectUnknownKeys(raw, STAGE2_ALLOWED_KEYS);
  if (unknown.length > 0) {
    errors.push(`Unexpected Stage 2 keys: ${unknown.join(', ')}`);
  }

  const qb = raw.quickBrief as Record<string, unknown> | undefined;
  const wim = raw.whyItMatters as Record<string, unknown> | undefined;

  if (!qb || typeof qb !== 'object') errors.push('Missing quickBrief object.');
  if (!wim || typeof wim !== 'object') errors.push('Missing whyItMatters object.');
  if (errors.length > 0) return { ok: false, errors, warnings };

  const factualSummary = asTrimmedString(qb!.factualSummary, 900);
  const whatHappened = asTrimmedString(qb!.whatHappened, 500);
  if (!factualSummary || !whatHappened) {
    errors.push('quickBrief requires factualSummary and whatHappened.');
    return { ok: false, errors, warnings };
  }

  const fau = (wim!.factAnalysisUncertainty || {}) as Record<string, unknown>;
  const reportedFacts = asStringArray(fau.reportedFacts, 6, 400);
  const analysis = asStringArray(fau.analysis, 6, 400);
  const uncertainties = asStringArray(fau.uncertainties, 6, 400);

  const { validClaims, warnings: evWarnings } = validateEvidenceClaims(
    raw.evidenceClaims,
    { [sourceId]: sourceText },
    sourceId
  );
  warnings.push(...evWarnings);

  // Semantic check: proposal/draft must not become enacted law
  const combinedGenerated = [factualSummary, whatHappened, ...reportedFacts].join(' ');
  const draftWarning = checkUnsupportedEnactedLaw(sourceText, combinedGenerated);
  if (draftWarning) {
    errors.push(draftWarning);
    return { ok: false, errors, warnings };
  }

  // Semantic check: numbers in quickBrief should exist in supplied source text
  const sourceNumbers = new Set(extractNumbers(sourceText));
  const briefNumbers = extractNumbers(`${factualSummary} ${whatHappened}`);
  for (const num of briefNumbers) {
    if (!sourceNumbers.has(num)) {
      warnings.push(`Numeric value "${num}" in quickBrief not found verbatim in source text — verify.`);
    }
  }

  return {
    ok: true,
    errors,
    warnings,
    result: {
      quickBrief: {
        factualSummary,
        whatHappened,
        whoAffected: asTrimmedString(qb!.whoAffected, 400) || 'Not stated in supplied source.',
        whereWhen: asTrimmedString(qb!.whereWhen, 300) || 'Not stated in supplied source.',
        immediateTrigger: asTrimmedString(qb!.immediateTrigger, 400) || 'Not stated in supplied source.',
        whyInEdition: asTrimmedString(qb!.whyInEdition, 400) || ''
      },
      whyItMatters: {
        underlyingIssue: asTrimmedString(wim!.underlyingIssue, 900) || '',
        currentSignificance: asTrimmedString(wim!.currentSignificance, 700) || '',
        reportedFactVsAnalysis: asTrimmedString(wim!.reportedFactVsAnalysis, 800) || '',
        factAnalysisUncertainty: { reportedFacts, analysis, uncertainties },
        uncertaintiesAndContext: asTrimmedString(wim!.uncertaintiesAndContext, 600) || ''
      },
      evidenceClaims: validClaims
    }
  };
}

// ---------- Stage 3: Deterministic Syllabus Mapping Validator ----------

export function validateSyllabusMapping(
  classification: ArticleClassificationResult
): SyllabusMappingResult {
  const errors: string[] = [];
  const correlations: SubjectCorrelation[] = [];

  if (!classification.primarySubject || !classification.paper) {
    return {
      primaryPaper: null,
      papers: [],
      syllabusCodes: [],
      officialSyllabusPhrase: '',
      syllabusConnectionExplanation: '',
      topicCorrelations: [],
      unmapped: true,
      confidence: 'low',
      needsReview: true,
      errors: ['Missing primary subject or paper from Stage 1.']
    };
  }

  const validCodes: string[] = [];
  const validPapers: GSPaperType[] = [];

  for (const p of classification.papers) {
    if (isValidPaper(p) && !validPapers.includes(p) && validPapers.length < 2) {
      validPapers.push(p);
    }
  }
  if (!validPapers.includes(classification.paper)) {
    validPapers.unshift(classification.paper);
  }

  for (const code of classification.syllabusCodes) {
    const item = getSyllabusItemByCode(code);
    if (!item) {
      errors.push(`Unknown syllabus code rejected: ${code}`);
      continue;
    }
    if (!validPapers.some(p => isCodeValidForPaper(code, p))) {
      errors.push(`Syllabus code ${code} does not belong to selected papers [${validPapers.join(', ')}]`);
      continue;
    }
    if (!validCodes.includes(code)) {
      validCodes.push(code);
      correlations.push({
        subject: item.subject,
        paper: item.paper,
        topic: item.topic,
        subtopic: classification.subtopic || '',
        syllabusCode: item.code,
        syllabusPhrase: item.officialPhrase,
        whyRelated: classification.syllabusConnectionExplanation || classification.rationale
      });
    }
  }

  const primaryItem = validCodes.length > 0 ? getSyllabusItemByCode(validCodes[0]) : undefined;
  const unmapped = validCodes.length === 0;

  return {
    primaryPaper: classification.paper,
    papers: validPapers,
    syllabusCodes: validCodes,
    officialSyllabusPhrase: primaryItem?.officialPhrase || '',
    syllabusConnectionExplanation: classification.syllabusConnectionExplanation,
    topicCorrelations: correlations,
    unmapped,
    confidence: unmapped ? 'low' : classification.confidenceLevel,
    needsReview: unmapped || classification.needsReview || errors.length > 0,
    errors
  };
}

// ---------- Stage 4 Validator (Prelims, Mains, Optional Essay, Quick Revision) ----------

const STAGE4_ALLOWED_KEYS = ['prelimsNotes', 'mainsReady', 'essayConnection', 'quickRevision'];

export function validateStage4Output(
  raw: Record<string, unknown>,
  approvedPaper: GSPaperType,
  approvedSyllabusPhrase: string,
  evidenceText: string
): {
  ok: boolean;
  prelimsNotes?: PrelimsNotes;
  mainsReady?: MainsAnalysis;
  essayConnection?: EssayConnection | null;
  quickRevision?: QuickRevisionRecap;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const unknown = rejectUnknownKeys(raw, STAGE4_ALLOWED_KEYS);
  if (unknown.length > 0) {
    errors.push(`Unexpected Stage 4 keys: ${unknown.join(', ')}`);
  }

  const pn = raw.prelimsNotes as Record<string, unknown> | undefined;
  const mr = raw.mainsReady as Record<string, unknown> | undefined;
  const qr = raw.quickRevision as Record<string, unknown> | undefined;

  if (!pn || typeof pn !== 'object') errors.push('Missing prelimsNotes object.');
  if (!mr || typeof mr !== 'object') errors.push('Missing mainsReady object.');
  if (!qr || typeof qr !== 'object') errors.push('Missing quickRevision object.');
  if (errors.length > 0) return { ok: false, errors, warnings };

  const prelimsNotes: PrelimsNotes = {
    staticConcepts: asStringArray(pn!.staticConcepts, 6, 350),
    institutionalStatus: asStringArray(pn!.institutionalStatus, 5, 350),
    dataReportsIndices: asStringArray(pn!.dataReportsIndices, 5, 350),
    oneLinerFacts: asStringArray(pn!.oneLinerFacts, 6, 260),
    keyFacts: asStringArray(pn!.keyFacts, 6, 300),
    institutionsOrLaws: asStringArray(pn!.institutionsOrLaws, 8, 160),
    commonConfusions: asStringArray(pn!.commonConfusions, 5, 350)
  };

  // Validate Mains dimensions (0–4 relevant dimensions only)
  const rawDims = Array.isArray(mr!.dimensions) ? mr!.dimensions : [];
  const dimensions: Array<{ dimension: string; points: string[] }> = [];
  for (const d of rawDims.slice(0, 4)) {
    if (!d || typeof d !== 'object') continue;
    const dimRec = d as Record<string, unknown>;
    const dimension = asTrimmedString(dimRec.dimension, 100);
    const points = asStringArray(dimRec.points, 4, 350);
    if (dimension && points.length > 0) {
      dimensions.push({ dimension, points });
    }
  }

  const af = (mr!.answerFramework || {}) as Record<string, unknown>;
  const suggestedWordLimit =
    af.suggestedWordLimit === 150 || af.suggestedWordLimit === 250
      ? af.suggestedWordLimit
      : af.suggestedWordLimit === '150 words' || af.suggestedWordLimit === '250 words'
      ? af.suggestedWordLimit
      : undefined;

  const mainsReady: MainsAnalysis = {
    gsPaper: approvedPaper,
    syllabusHeading: approvedSyllabusPhrase,
    dimensions,
    answerFramework: {
      introduction: asTrimmedString(af.introduction, 500) || '',
      bodyPoints: asStringArray(af.bodyPoints, 6, 380),
      practicalWayForward: asTrimmedString(af.practicalWayForward, 500) || '',
      conclusion: asTrimmedString(af.conclusion, 450) || '',
      valueAddition: asStringArray(af.valueAddition, 5, 300),
      suggestedWordLimit,
      suggestedTime: asTrimmedString(af.suggestedTime, 40) || undefined
    },
    stakeholderImpacts: asStringArray(mr!.stakeholderImpacts, 5, 300),
    practicalWayForward: asStringArray(mr!.practicalWayForward, 5, 300)
  };

  // Optional essay connection
  let essayConnection: EssayConnection | null = null;
  if (raw.essayConnection && typeof raw.essayConnection === 'object') {
    const ec = raw.essayConnection as Record<string, unknown>;
    const broaderTheme = asTrimmedString(ec.broaderTheme, 240);
    const thesisStatement = asTrimmedString(ec.thesisStatement, 400);
    const angles = asStringArray(ec.angles, 4, 240);
    const ecDims = asStringArray(ec.dimensions, 5, 120);
    if (broaderTheme && thesisStatement) {
      essayConnection = {
        broaderTheme,
        thesisStatement,
        angles,
        dimensions: ecDims
      };
    } else {
      warnings.push('Dropped incomplete essayConnection (missing broaderTheme or thesisStatement).');
    }
  }

  const quickRevision: QuickRevisionRecap = {
    coreIssue: asTrimmedString(qr!.coreIssue, 260) || '',
    staticLink: asTrimmedString(qr!.staticLink, 260) || '',
    prelimsTakeaway: asTrimmedString(qr!.prelimsTakeaway, 260) || '',
    mainsAngle: asTrimmedString(qr!.mainsAngle, 260) || '',
    keyCaveat: asTrimmedString(qr!.keyCaveat, 260) || '',
    bulletRecap: asStringArray(qr!.bulletRecap, 10, 220)
  };

  // Draft/enacted consistency guard across synthesis
  const draftCheck = checkUnsupportedEnactedLaw(
    evidenceText,
    [...prelimsNotes.oneLinerFacts || [], ...prelimsNotes.keyFacts, mainsReady.answerFramework.introduction].join(' ')
  );
  if (draftCheck) {
    warnings.push(draftCheck);
  }

  return {
    ok: true,
    prelimsNotes,
    mainsReady,
    essayConnection,
    quickRevision,
    errors,
    warnings
  };
}

// ---------- Static Reference Verification Integrity Check ----------

export function validateStaticReferenceIntegrity(record: StaticReferenceRecord): StaticReferenceRecord {
  if (!record.verified) {
    return {
      ...record,
      verified: false,
      confidence: record.confidence === 'unavailable' ? 'unavailable' : 'suggested_needs_verification'
    };
  }
  // Extract catalogue pointer id if present (`map-<articleId>-<refId>`)
  const refPrefixIdx = record.id.indexOf('ref-');
  const catalogEntry = refPrefixIdx >= 0 ? getStaticReferenceById(record.id.slice(refPrefixIdx)) : undefined;
  if (!catalogEntry || !catalogEntry.verified || !catalogEntry.verificationSource || !catalogEntry.chapterNumber) {
    return {
      ...record,
      verified: false,
      chapterNumber: undefined,
      chapterTitle: undefined,
      verificationSource: undefined,
      confidence: 'suggested_needs_verification',
      verificationStatusText: 'Suggested conceptual link; exact edition/chapter reference needs verification'
    };
  }
  return record;
}

export function determineValidationStatus(
  errors: string[],
  warnings: string[],
  needsReview: boolean,
  isExcluded: boolean
): AIProcessingStatus {
  if (isExcluded) return 'excluded';
  if (errors.length > 0) return 'failed';
  if (needsReview || warnings.length > 0) return 'needs_review';
  return 'validated';
}
