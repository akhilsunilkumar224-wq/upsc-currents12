// Conservative Deterministic Fallback Classifier
// Replaces the legacy fabricating semantic-graph fallback.
// RULES:
// - NEVER defaults unmatched stories to Polity & Governance or isUPSCRelevant: true.
// - NEVER invents article facts, stakeholders, dates, triggers, Prelims traps, Mains frameworks, or Essay connections.
// - Returns `exclude` for clear noise, `needs_review` for weak/ambiguous inputs, or minimal grounded classification on strong matches.

import {
  ArticleClassificationResult,
  ArticleStudyAnalysis,
  GSPaperType,
  SubjectType
} from '../types';
import {
  EXPLICIT_ETHICS_PATTERN,
  GENUINE_SCIENCE_TECH_PATTERN,
  GOVERNANCE_PORTAL_OR_LOCAL_PATTERN,
  NOISE_EXCLUSION_PATTERN,
  PAPER_TO_TAG,
  STAGE_TO_TAG,
  SUBJECT_DEFAULT_PAPER,
  SUBJECT_TO_TAG
} from './taxonomy';
import { getSyllabusItemByCode } from '../syllabus-data';

interface StrongRule {
  subject: SubjectType;
  paper: GSPaperType;
  syllabusCode: string;
  topicTag: string;
  pattern: RegExp;
  suppressIf?: (text: string) => boolean;
}

const STRONG_RULES: StrongRule[] = [
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    syllabusCode: 'GS2-LOCAL-GOV',
    topicTag: 'topic:local-self-government',
    pattern: /\b(zila panchayat|zila parishad|zp chairperson|gram panchayat|gram sabha|panchayati raj|73rd amendment|74th amendment|local self-government|local self government|municipal corporation|municipality|pesa act|article 243)\b/i
  },
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    syllabusCode: 'GS2-FEDERAL-RELATIONS',
    topicTag: 'topic:federalism',
    pattern: /\b(inter-state water|inter-state council|article 262|article 263|seventh schedule|cooperative federalism|fiscal federalism|centre-state relations|center-state relations)\b/i
  },
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    syllabusCode: 'GS2-CONST-BODIES',
    topicTag: 'topic:constitutional-bodies',
    pattern: /\b(election commission of india|finance commission|article 280|article 324|comptroller and auditor general|representation of the people act)\b/i
  },
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    syllabusCode: 'GS2-JUDICIARY',
    topicTag: 'topic:judiciary',
    pattern: /\b(supreme court|constitution bench|high court|collegium|article 136|special leave petition|judicial review)\b/i
  },
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    syllabusCode: 'GS2-PARLIAMENT-LEG',
    topicTag: 'topic:parliament-legislature',
    pattern: /\b(parliament passes|lok sabha|rajya sabha|money bill|anti-defection|parliamentary committee|ordinance-making)\b/i
  },
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    syllabusCode: 'GS2-GOV-SCHEMES',
    topicTag: 'topic:e-governance',
    pattern: /\b(grievance redressal|single helpline|citizen charter|e-governance portal|citizen portal|service delivery portal|online portal)\b/i
  },
  {
    subject: 'Economy',
    paper: 'GS III',
    syllabusCode: 'GS3-ECON-GROWTH',
    topicTag: 'topic:monetary-policy',
    pattern: /\b(reserve bank of india|rbi|monetary policy committee|mpc|repo rate|variable rate repo|vrr auction|treasury bill|g-sec|state government securities|fiscal deficit|union budget|cpi inflation|nbfc)\b/i
  },
  {
    subject: 'Economy',
    paper: 'GS III',
    syllabusCode: 'GS3-AGRICULTURE',
    topicTag: 'topic:agriculture-msp',
    pattern: /\b(minimum support price|msp|farm subsid(?:y|ies)|public distribution system|buffer stock|food security)\b/i
  },
  {
    subject: 'International Relations',
    paper: 'GS II',
    syllabusCode: 'GS2-IR-BILATERAL',
    topicTag: 'topic:foreign-policy',
    pattern: /\b(bilateral summit|state visit|diplomatic talks|joint statement|foreign policy|quad|brics|g20 summit|asean|saarc|sco|unsc|indo-pacific|bilateral treaty|india[- ]nepal|india[- ]bangladesh|india[- ]china|india[- ]us)\b/i
  },
  {
    subject: 'Environment & Ecology',
    paper: 'GS III',
    syllabusCode: 'GS3-ENV-ECOLOGY',
    topicTag: 'topic:biodiversity',
    pattern: /\b(biodiversity|wildlife protection act|national park|wildlife sanctuary|ramsar|wetland|commission for air quality management|caqm|air quality index|aqi|paris agreement|cop28|cop29|cop30|environmental impact assessment|climate change)\b/i
  },
  {
    subject: 'Disaster Management',
    paper: 'GS III',
    syllabusCode: 'GS3-DISASTER-MGMT',
    topicTag: 'topic:disaster-risk-reduction',
    pattern: /\b(cyclone|cyclonic storm|ndma|ndrf|sdma|early warning system|evacuation|disaster management|disaster response|landslide|urban flooding|storm surge|sendai framework)\b/i
  },
  {
    subject: 'Social Justice',
    paper: 'GS II',
    syllabusCode: 'GS2-SOC-JUSTICE',
    topicTag: 'topic:social-welfare',
    pattern: /\b(pocso|child protection|ayushman bharat|malnutrition|vulnerable sections|disability rights|tribal welfare|welfare scheme|pds beneficiaries|school education reform)\b/i
  },
  {
    subject: 'Science & Technology',
    paper: 'GS III',
    syllabusCode: 'GS3-SCIENCE-TECH',
    topicTag: 'topic:space-missions',
    pattern: GENUINE_SCIENCE_TECH_PATTERN,
    suppressIf: (text) => GOVERNANCE_PORTAL_OR_LOCAL_PATTERN.test(text) && !/\b(isro|chandrayaan|gaganyaan|semiconductor fab|quantum comput|crispr|nuclear fusion|large language model)\b/i.test(text)
  },
  {
    subject: 'Internal Security',
    paper: 'GS III',
    syllabusCode: 'GS3-INTERNAL-SEC',
    topicTag: 'topic:cybersecurity',
    pattern: /\b(internal security|border security|terrorism|insurgency|left-wing extremism|naxalism|cyber attack on critical|money laundering|pmla|narco-terrorism|coastal security)\b/i
  },
  {
    subject: 'Ethics',
    paper: 'GS IV',
    syllabusCode: 'GS4-ETHICS-HUMAN',
    topicTag: 'topic:public-service-ethics',
    pattern: EXPLICIT_ETHICS_PATTERN
  },
  {
    subject: 'Geography',
    paper: 'GS I',
    syllabusCode: 'GS1-GEO-PHYSICAL',
    topicTag: 'topic:physical-geography',
    pattern: /\b(plate tectonics|volcanic eruption|monsoon trough|el nino|la nina|ocean current|glacier retreat|western disturbance|bay of bengal depression)\b/i
  },
  {
    subject: 'History',
    paper: 'GS I',
    syllabusCode: 'GS1-MODERN-HIST',
    topicTag: 'topic:modern-history',
    pattern: /\b(indian national movement|freedom struggle|revolt of 1857|integration of princely states|post-independence consolidation|world war ii|decolonisation)\b/i
  },
  {
    subject: 'Art & Culture',
    paper: 'GS I',
    syllabusCode: 'GS1-ART-CULTURE',
    topicTag: 'topic:art-culture',
    pattern: /\b(unesco world heritage|classical dance|temple architecture|intangible cultural heritage|archaeological survey)\b/i
  },
  {
    subject: 'Society',
    paper: 'GS I',
    syllabusCode: 'GS1-SOC-DIVERSITY',
    topicTag: 'topic:indian-society',
    pattern: /\b(demographic dividend|total fertility rate|rural-urban migration|urbanisation|caste census|gender norm|social diversity|secularism)\b/i
  }
];

export interface FallbackResult {
  classification: ArticleClassificationResult;
  minimalStudyAnalysis: ArticleStudyAnalysis | null;
}

export function classifyConservatively(
  articleId: string,
  title: string,
  excerpt: string,
  publisher: string,
  sourceUrl: string
): FallbackResult {
  const cleanTitle = title.trim();
  const cleanExcerpt = excerpt.trim();
  const combined = `${cleanTitle} ${cleanExcerpt}`;

  // 1. Check clear noise exclusions first (only exclude if no strong policy rule matches)
  const matches: StrongRule[] = [];
  for (const rule of STRONG_RULES) {
    if (rule.suppressIf?.(combined)) continue;
    if (rule.pattern.test(combined)) {
      matches.push(rule);
    }
  }

  if (NOISE_EXCLUSION_PATTERN.test(combined) && matches.length === 0) {
    return {
      classification: {
        isUPSCRelevant: false,
        relevanceDecision: 'exclude',
        relevanceReason: 'Matched non-examinable entertainment/sports/lifestyle/noise exclusion pattern with no UPSC syllabus match.',
        primarySubject: null,
        secondarySubjects: [],
        paper: null,
        papers: [],
        topic: '',
        subtopic: '',
        syllabusCodes: [],
        officialSyllabusPhrase: '',
        syllabusConnectionExplanation: '',
        stage: 'Prelims & Mains',
        importanceScore: 1,
        importanceReason: 'Excluded as non-UPSC-relevant content.',
        tags: [],
        rationale: 'Deterministic noise filter exclusion.',
        confidence: 0.75,
        confidenceLevel: 'medium',
        needsReview: false,
        unmappedTopic: true,
        evidenceRefs: []
      },
      minimalStudyAnalysis: null
    };
  }

  // 2. Insufficient evidence guard: headline-only or extremely short text
  if (cleanExcerpt.length < 40) {
    return {
      classification: {
        isUPSCRelevant: false,
        relevanceDecision: 'needs_review',
        relevanceReason: 'Insufficient article text to determine relevance or syllabus mapping reliably (needs_review).',
        primarySubject: null,
        secondarySubjects: [],
        paper: null,
        papers: [],
        topic: 'Insufficient evidence for classification',
        subtopic: '',
        syllabusCodes: [],
        officialSyllabusPhrase: '',
        syllabusConnectionExplanation: '',
        stage: 'Prelims & Mains',
        importanceScore: 1,
        importanceReason: 'Insufficient source text; held for review.',
        tags: [],
        rationale: 'Deterministic fallback abstained due to insufficient source text.',
        confidence: 0.1,
        confidenceLevel: 'low',
        needsReview: true,
        unmappedTopic: true,
        evidenceRefs: []
      },
      minimalStudyAnalysis: null
    };
  }

  // 3. No strong rule match: NEVER default to Polity & Governance or relevant!
  if (matches.length === 0) {
    return {
      classification: {
        isUPSCRelevant: false,
        relevanceDecision: 'needs_review',
        relevanceReason: 'No strong deterministic syllabus rule matched. Requires Gemini AI or human review.',
        primarySubject: null,
        secondarySubjects: [],
        paper: null,
        papers: [],
        topic: 'Unclassified (needs review)',
        subtopic: '',
        syllabusCodes: [],
        officialSyllabusPhrase: '',
        syllabusConnectionExplanation: '',
        stage: 'Prelims & Mains',
        importanceScore: 1,
        importanceReason: 'Unclassified in deterministic fallback.',
        tags: [],
        rationale: 'Conservative fallback abstained rather than defaulting to Polity & Governance.',
        confidence: 0.2,
        confidenceLevel: 'low',
        needsReview: true,
        unmappedTopic: true,
        evidenceRefs: []
      },
      minimalStudyAnalysis: null
    };
  }

  // 4. Strong grounded match: build minimal honest classification ONLY (no fake full notes!)
  const primary = matches[0];
  const syllabusItem = getSyllabusItemByCode(primary.syllabusCode);

  const uniqueSecondary: SubjectType[] = [];
  const uniquePapers: GSPaperType[] = [primary.paper];
  const syllabusCodes: string[] = [primary.syllabusCode];

  for (const m of matches.slice(1)) {
    if (m.subject !== primary.subject && !uniqueSecondary.includes(m.subject) && uniqueSecondary.length < 3) {
      uniqueSecondary.push(m.subject);
    }
    if (!uniquePapers.includes(m.paper) && uniquePapers.length < 2) {
      uniquePapers.push(m.paper);
    }
    if (!syllabusCodes.includes(m.syllabusCode) && uniquePapers.includes(m.paper)) {
      syllabusCodes.push(m.syllabusCode);
    }
  }

  const tags = Array.from(new Set([
    SUBJECT_TO_TAG[primary.subject],
    PAPER_TO_TAG[primary.paper || SUBJECT_DEFAULT_PAPER[primary.subject]],
    STAGE_TO_TAG['Prelims & Mains'],
    primary.topicTag
  ]));

  const classification: ArticleClassificationResult = {
    isUPSCRelevant: true,
    relevanceDecision: 'needs_review',
    relevanceReason: `Deterministic rule matched ${primary.subject} (${primary.paper}). Full AI/human review required before treating as confirmed.`,
    primarySubject: primary.subject,
    secondarySubjects: uniqueSecondary,
    paper: primary.paper,
    papers: uniquePapers,
    topic: syllabusItem?.topic || primary.subject,
    subtopic: '',
    syllabusCodes,
    officialSyllabusPhrase: syllabusItem?.officialPhrase || '',
    syllabusConnectionExplanation: `Matched registered deterministic rule for ${primary.syllabusCode}; requires AI or human review to confirm nuanced linkage.`,
    stage: 'Prelims & Mains',
    importanceScore: 3,
    importanceReason: 'Tentative deterministic classification pending AI or human review.',
    tags,
    rationale: `Strong deterministic pattern match on ${primary.syllabusCode}.`,
    confidence: 0.5,
    confidenceLevel: 'medium',
    needsReview: true,
    unmappedTopic: !syllabusItem,
    evidenceRefs: []
  };

  // Minimal honest placeholder: NEVER invents facts, stakeholders, traps, Mains body, or Essay!
  const minimalStudyAnalysis: ArticleStudyAnalysis = {
    id: `sa-${articleId}`,
    articleId,
    quickBrief: {
      factualSummary: cleanExcerpt,
      whatHappened: cleanTitle,
      whoAffected: 'Not extracted (deterministic fallback mode — AI synthesis pending).',
      whereWhen: 'Not extracted (deterministic fallback mode — AI synthesis pending).',
      whyInEdition: `Tentatively matched ${primary.subject} (${primary.paper}); pending review.`
    },
    whyItMatters: {
      underlyingIssue: 'AI synthesis unavailable or skipped. Verify source directly.',
      currentSignificance: 'Pending AI or human review.',
      reportedFactVsAnalysis: `Reported excerpt sourced from ${publisher}. No analytical claims generated in deterministic fallback mode.`,
      factAnalysisUncertainty: {
        reportedFacts: [cleanExcerpt],
        analysis: [],
        uncertainties: ['Full AI extraction and verification have not been completed for this article.']
      },
      uncertaintiesAndContext: 'Deterministic fallback does not generate legal, institutional, or policy analysis.'
    },
    prelimsReady: {
      staticConcepts: [],
      institutionalStatus: [],
      dataReportsIndices: [],
      oneLinerFacts: [],
      keyFacts: [],
      institutionsOrLaws: [],
      commonConfusions: []
    },
    mainsReady: {
      gsPaper: primary.paper,
      syllabusHeading: syllabusItem?.officialPhrase || '',
      dimensions: [],
      answerFramework: {
        introduction: '',
        bodyPoints: [],
        practicalWayForward: '',
        conclusion: '',
        valueAddition: []
      },
      stakeholderImpacts: [],
      practicalWayForward: []
    },
    essayConnection: null,
    quickRevision: {
      coreIssue: cleanTitle,
      staticLink: syllabusItem?.topic || '',
      prelimsTakeaway: '',
      mainsAngle: '',
      keyCaveat: 'Deterministic fallback only — review original source or run Gemini enrichment.'
    },
    citations: sourceUrl
      ? [{ claim: cleanTitle, sourceTitle: publisher, sourceUrl, evidenceType: 'reported_fact' }]
      : [],
    evidenceClaims: [],
    modelVersion: 'deterministic-rules-v1',
    promptVersion: 'none',
    reviewStatus: 'needs_review',
    validationStatus: 'needs_review',
    validationErrors: ['Generated by conservative deterministic fallback; Gemini AI enrichment pending.']
  };

  return { classification, minimalStudyAnalysis };
}
