// UPSC CSE Study Platform - Domain Data Types and Interfaces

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

export type ReviewStatus = 'verified' | 'curated_sample' | 'needs_review' | 'flagged';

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
  paragraphIndex?: number;
}

export interface MultidimensionalAngle {
  dimension: string; // e.g. "Constitutional & Federal", "Economic & Fiscal", "Socio-Environmental"
  points: string[];
}

export interface AnswerFramework {
  introduction: string;
  bodyPoints: string[];
  practicalWayForward: string;
  conclusion: string;
  valueAddition?: string[]; // Committees, best practices, data/indices
  suggestedWordLimit: string;
  suggestedTime: string;
}

export interface EssayAngle {
  broaderTheme: string;
  angles: string[];
  thesisStatement: string;
  dimensions: string[];
}

export interface PrelimsNotes {
  staticConcepts: string[];
  institutionalStatus?: string[]; // Statutory/constitutional/executive, regulatory vs advisory, composition, powers
  dataReportsIndices?: string[];  // Key data, reports, indices, schemes, maps, species, places, personalities
  oneLinerFacts?: string[];       // Crisp option-ready facts for Prelims MCQs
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
  bulletRecap?: string[]; // 6-10 bullet/flowchart summary readable in 60-90s
}

export interface FactAnalysisUncertainty {
  reportedFacts: string[];
  analysis: string[];
  uncertainties: string[];
}

export interface StudyAnalysis {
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
  mainsReady: {
    gsPaper: GSPaperType;
    syllabusHeading: string;
    dimensions: MultidimensionalAngle[];
    answerFramework: AnswerFramework;
    stakeholderImpacts: string[];
    practicalWayForward: string[];
  };
  essayConnection?: EssayAngle;
  quickRevision: QuickRevisionRecap;
  citations: ClaimCitation[];
  modelVersion: string;
  promptVersion: string;
  reviewStatus: ReviewStatus;
}

export interface StaticBookMapping {
  id: string;
  articleId: string;
  resourceName: string; // e.g. "Indian Polity by M. Laxmikanth"
  edition: string;      // e.g. "7th Edition (McGraw Hill)"
  chapterNumber?: number;
  chapterTitle?: string;
  topicTitle?: string;
  verified: boolean;
  verificationSource?: string;
  verificationStatusText: string; // e.g. "Verified against Laxmikanth 7th Ed, Ch. 22" or "Suggested static link; chapter reference needs verification"
  confidence: 'verified' | 'suggested_needs_verification';
  notes?: string;
}

export interface PreviousQuestion {
  id: string;
  articleId?: string;
  examAuthority: 'UPSC' | 'State PSC';
  stateOrCommission?: string; // e.g. "UPPSC", "BPSC", "KPSC"
  examName: string;           // "Civil Services Examination", "Combined State Upper Subordinate"
  year: number;
  stage: 'Prelims' | 'Mains';
  paper: string;              // "General Studies Paper I", "GS Paper II", "GS Paper III"
  questionNumber?: number;
  topic: string;
  questionText: string;
  exactOrParaphrased: 'exact' | 'paraphrased';
  sourceReference: string;    // "UPSC Official CSE Prelims 2023 GS Paper 1, Question 47"
  rightsStatus: string;       // "Official Examination Record (Public Domain)"
  relatedWhy: string;
  matchStrength: MatchStrength;
  syllabusCode?: string;
}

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
  correlatedSubjects?: SubjectType[]; // All correlated subjects (e.g. Polity + Science & Tech)
  papers?: GSPaperType[];             // All correlated GS Papers (e.g. GS II + GS III)
  topicCorrelations?: SubjectCorrelation[]; // Specific correlation for each subject
  topic: string;
  subtopic: string;
  stage: StageType;
  paper: GSPaperType;
  syllabusCodes: string[];
  officialSyllabusPhrase: string;
  syllabusConnectionExplanation: string;
  importanceScore: number; // 1 to 5
  importanceReason: string;
  tags: string[];
  confidence: number; // 0.0 to 1.0
  rationale: string;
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
  editionDateIndia: string; // YYYY-MM-DD
  isSample: boolean;
  sources: ArticleSourceInfo[];
  classification: ArticleClassification;
  studyAnalysis: StudyAnalysis;
  staticBookMappings: StaticBookMapping[];
  previousQuestions: PreviousQuestion[];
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
    errors?: string;
    latencyMs: number;
  }>;
  totalIngested: number;
  errorMessage?: string;
}

export interface EditionInfo {
  dateIndia: string; // YYYY-MM-DD
  formattedDate: string; // e.g. "Sunday, 22 November 2026"
  articleCount: number;
  isToday: boolean;
  isSampleEdition: boolean;
  lastRefreshedUtc: string;
  hasErrors: boolean;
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
