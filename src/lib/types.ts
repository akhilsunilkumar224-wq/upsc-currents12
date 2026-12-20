// UPSC CSE Study Platform — Canonical Domain Data Types & Contracts
// Schema Version: 2.0.0

export type StageType = 'Prelims' | 'Mains' | 'Essay' | 'Prelims & Mains' | 'All Stages';

export type GSPaperType = 'GS I' | 'GS II' | 'GS III' | 'GS IV' | 'Essay' | 'Prelims GS I';

export type SubjectType =
  | 'Polity & Governance'
  | 'History'
  | 'Geography'
  | 'Economy'
  | 'Environment & Ecology'
  | 'Science & Technology'
  | 'International Relations'
  | 'Internal Security'
  | 'Social Justice'
  | 'Society'
  | 'Art & Culture'
  | 'Ethics'
  | 'Disaster Management';

export type SourceType = 'official_primary' | 'reputable_journalism';

export type MatchStrength = 'Direct' | 'Closely related' | 'Background concept';

export type RelevanceDecisionType = 'include' | 'exclude' | 'needs_review';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type EvidenceType = 'reported_fact' | 'verified_context' | 'analysis' | 'uncertainty';

export type AIProcessingStatus =
  | 'pending'
  | 'processing'
  | 'validated'
  | 'needs_review'
  | 'failed'
  | 'excluded';

export type ReviewStatus =
  | 'verified'          // Human-verified against official sources
  | 'ai_validated'      // AI-generated and passed automated schema/registry/semantic validation (NOT human-verified)
  | 'curated_sample'    // Pre-built sample/demonstration editorial data
  | 'needs_review'      // Ambiguous, low confidence, incomplete evidence, or validation warning
  | 'pending'           // Awaiting processing
  | 'processing'        // Currently processing
  | 'failed'            // Processing failed
  | 'excluded'          // Filtered out as non-UPSC-relevant
  | 'flagged';          // Disputed via user report

export type VerificationState = 'verified' | 'needs_review' | 'unverified';

export interface EvidenceClaim {
  claim: string;
  evidenceQuote: string;
  sourceId: string;
  evidenceType: EvidenceType;
  verifiedSpan?: boolean;
}

export interface TokenUsage {
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

export interface AIValidationResult {
  valid: boolean;
  status: AIProcessingStatus;
  errors: string[];
  warnings: string[];
}

export interface AIProcessingMetadata {
  schemaVersion: string;
  promptVersion: string;
  syllabusVersion: string;
  taxonomyVersion: string;
  referenceBankVersion: string;
  modelPolicyVersion: string;
  contentHash: string;
  cacheKey: string;
  classifierUsed: string;
  modelsUsed: string[];
  validationStatus: AIProcessingStatus;
  validationErrors: string[];
  validationWarnings: string[];
  needsReview: boolean;
  tokenUsage: TokenUsage;
  latencyMs: number;
  retries: number;
  cacheHit: boolean;
  generatedAt: string;
}

export interface Source {
  id: string;
  name: string;
  code: string;
  type: SourceType;
  baseUrl: string;
  feedUrl?: string;
  reliabilityNotes: string;
  enabled: boolean;
  createdAt: string;
}

export interface ArticleSourceInfo {
  sourceId: string;
  sourceName: string;
  sourceType: SourceType;
  canonicalUrl: string;
  publishedAtUtc: string;
  isPrimary: boolean;
}

export interface ClaimCitation {
  claim: string;
  sourceTitle: string;
  sourceUrl: string;
  evidenceQuote?: string;
  evidenceType?: EvidenceType;
  paragraphIndex?: number;
}

export interface MultidimensionalAngle {
  dimension: string;
  points: string[];
}

export interface AnswerFramework {
  introduction: string;
  bodyPoints: string[];
  practicalWayForward: string;
  conclusion: string;
  valueAddition?: string[];
  suggestedWordLimit?: string | number;
  suggestedTime?: string;
}

export interface EssayConnection {
  broaderTheme: string;
  angles: string[];
  thesisStatement: string;
  dimensions: string[];
}

// Legacy alias kept for UI compatibility
export type EssayAngle = EssayConnection;

export interface PrelimsNotes {
  staticConcepts: string[];
  institutionalStatus?: string[];
  dataReportsIndices?: string[];
  oneLinerFacts?: string[];
  keyFacts: string[];
  institutionsOrLaws: string[];
  commonConfusions: string[];
}

export interface QuickRevisionRecap {
  coreIssue: string;
  staticLink: string;
  prelimsTakeaway: string;
  mainsAngle: string;
  keyCaveat: string;
  bulletRecap?: string[];
}

export interface FactAnalysisUncertainty {
  reportedFacts: string[];
  analysis: string[];
  uncertainties: string[];
}

export interface RelevanceDecision {
  isUPSCRelevant: boolean;
  relevanceDecision: RelevanceDecisionType;
  relevanceReason: string;
  relevanceEvidence: EvidenceClaim[];
}

export interface ArticleClassificationResult {
  isUPSCRelevant: boolean;
  relevanceDecision: RelevanceDecisionType;
  relevanceReason: string;
  primarySubject: SubjectType | null;
  secondarySubjects: SubjectType[];
  paper: GSPaperType | null;
  papers: GSPaperType[];
  topic: string;
  subtopic: string;
  syllabusCodes: string[];
  officialSyllabusPhrase: string;
  syllabusConnectionExplanation: string;
  stage: StageType;
  importanceScore: number;
  importanceReason: string;
  tags: string[];
  rationale: string;
  confidence: number;
  confidenceLevel: ConfidenceLevel;
  needsReview: boolean;
  unmappedTopic: boolean;
  evidenceRefs: EvidenceClaim[];
}

export interface ArticleEvidencePack {
  quickBrief: {
    factualSummary: string;
    whatHappened: string;
    whoAffected: string;
    whereWhen: string;
    immediateTrigger?: string;
    whyInEdition: string;
  };
  whyItMatters: {
    underlyingIssue: string;
    currentSignificance: string;
    reportedFactVsAnalysis: string;
    factAnalysisUncertainty: FactAnalysisUncertainty;
    uncertaintiesAndContext: string;
  };
  evidenceClaims: EvidenceClaim[];
}

export interface SyllabusMappingResult {
  primaryPaper: GSPaperType | null;
  papers: GSPaperType[];
  syllabusCodes: string[];
  officialSyllabusPhrase: string;
  syllabusConnectionExplanation: string;
  topicCorrelations: SubjectCorrelation[];
  unmapped: boolean;
  confidence: ConfidenceLevel;
  needsReview: boolean;
  errors: string[];
}

export interface MainsAnalysis {
  gsPaper: GSPaperType;
  syllabusHeading: string;
  dimensions: MultidimensionalAngle[];
  answerFramework: AnswerFramework;
  stakeholderImpacts: string[];
  practicalWayForward: string[];
}

export interface ArticleStudyAnalysis {
  id: string;
  articleId: string;
  quickBrief: {
    factualSummary: string;
    whatHappened: string;
    whoAffected: string;
    whereWhen: string;
    immediateTrigger?: string;
    whyInEdition: string;
  };
  whyItMatters: {
    underlyingIssue: string;
    currentSignificance: string;
    reportedFactVsAnalysis: string;
    factAnalysisUncertainty?: FactAnalysisUncertainty;
    uncertaintiesAndContext: string;
  };
  prelimsReady: PrelimsNotes;
  mainsReady: MainsAnalysis;
  essayConnection?: EssayConnection | null;
  quickRevision: QuickRevisionRecap;
  citations: ClaimCitation[];
  evidenceClaims?: EvidenceClaim[];
  modelVersion: string;
  promptVersion: string;
  reviewStatus: ReviewStatus;
  validationStatus?: AIProcessingStatus;
  validationErrors?: string[];
  aiMetadata?: AIProcessingMetadata;
}

// Legacy alias kept for UI compatibility
export type StudyAnalysis = ArticleStudyAnalysis;

export interface StaticReferenceRecord {
  id: string;
  articleId: string;
  resourceName: string;
  edition: string;
  chapterNumber?: number;
  chapterTitle?: string;
  topicTitle?: string;
  verified: boolean;
  verificationSource?: string;
  verificationStatusText: string;
  confidence: 'verified' | 'suggested_needs_verification' | 'unavailable';
  notes?: string;
}

// Legacy alias kept for UI compatibility
export type StaticBookMapping = StaticReferenceRecord;

export interface PYQRecord {
  id: string;
  articleId?: string;
  examAuthority: 'UPSC' | 'State PSC';
  stateOrCommission?: string;
  examName: string;
  year: number;
  stage: 'Prelims' | 'Mains';
  paper: string;
  questionNumber?: number;
  topic: string;
  questionText: string;
  exactOrParaphrased: 'exact' | 'paraphrased';
  sourceReference: string;
  sourceUrl?: string;
  rightsStatus: string;
  relatedWhy: string;
  matchStrength: MatchStrength;
  syllabusCode?: string;
  verificationStatus?: VerificationState;
  provenanceNotes?: string;
}

// Legacy alias kept for UI compatibility
export type PreviousQuestion = PYQRecord;

export interface SubjectCorrelation {
  subject: SubjectType;
  paper: GSPaperType;
  topic: string;
  subtopic: string;
  syllabusCode: string;
  syllabusPhrase: string;
  whyRelated: string;
}

export interface ArticleClassification {
  id: string;
  articleId: string;
  primarySubject: SubjectType;
  secondarySubjects: SubjectType[];
  correlatedSubjects?: SubjectType[];
  papers?: GSPaperType[];
  topicCorrelations?: SubjectCorrelation[];
  topic: string;
  subtopic: string;
  stage: StageType;
  paper: GSPaperType;
  syllabusCodes: string[];
  officialSyllabusPhrase: string;
  syllabusConnectionExplanation: string;
  importanceScore: number;
  importanceReason: string;
  tags: string[];
  confidence: number;
  confidenceLevel?: ConfidenceLevel;
  rationale: string;
  relevanceDecision?: RelevanceDecisionType;
  relevanceReason?: string;
  needsReview?: boolean;
  unmappedTopic?: boolean;
  evidenceRefs?: EvidenceClaim[];
}

export interface Article {
  id: string;
  title: string;
  canonicalUrl: string;
  publisher: string;
  publishedAtUtc: string;
  publishedAtIstFormatted: string;
  ingestedAtUtc: string;
  excerpt: string;
  language: string;
  editionDateIndia: string;
  isSample: boolean;
  contentHash?: string;
  aiProcessingStatus?: AIProcessingStatus;
  sources: ArticleSourceInfo[];
  classification: ArticleClassification;
  studyAnalysis: ArticleStudyAnalysis;
  staticBookMappings: StaticReferenceRecord[];
  previousQuestions: PYQRecord[];
  isBookmarked?: boolean;
}

export interface IngestionRun {
  id: string;
  startedAtUtc: string;
  completedAtUtc: string;
  status: 'success' | 'partial_failure' | 'failure';
  perSourceStatus: Record<string, {
    fetched: number;
    added: number;
    skipped?: number;
    excluded?: number;
    needsReview?: number;
    failed?: number;
    errors?: string;
    latencyMs: number;
  }>;
  totalIngested: number;
  queuedCount?: number;
  deferredCount?: number;
  excludedCount?: number;
  needsReviewCount?: number;
  failedCount?: number;
  errorMessage?: string;
}

export interface ReclassificationJob {
  id: string;
  startedAtUtc: string;
  completedAtUtc?: string;
  status: 'running' | 'completed' | 'paused' | 'failed';
  dryRun: boolean;
  batchSize: number;
  cursorOffset: number;
  totalCount: number;
  processedCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  excludedCount: number;
  needsReviewCount: number;
  lastError?: string;
}

export interface EditionInfo {
  dateIndia: string;
  formattedDate: string;
  articleCount: number;
  isToday: boolean;
  isSampleEdition: boolean;
  lastRefreshedUtc: string;
  hasErrors: boolean;
}

export interface SyllabusMetadata {
  syllabusVersion: string;
  sourceUrl: string;
  examPageUrl: string;
  sourcePublishedDate: string;
  retrievedAt: string;
  effectiveFrom: string;
  contentHash: string;
  reviewStatus: VerificationState;
  disclaimer: string;
}

export interface SyllabusItem {
  id: string;
  code: string;
  paper: GSPaperType;
  subject: SubjectType;
  topic: string;
  officialPhrase: string;
  subtopics: string[];
  keywords: string[];
  negativeKeywords?: string[];
}

export interface ReferenceBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  standardEdition: string;
  subject: SubjectType;
  verifiedChapters: {
    chapterNumber: number;
    title: string;
    subtopics: string[];
  }[];
}
