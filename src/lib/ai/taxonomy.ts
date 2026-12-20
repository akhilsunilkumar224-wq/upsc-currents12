// Canonical UPSC.Currents Taxonomy, Controlled Tags, and Boundary Rules
// Derived from Skills Pack 02_TAXONOMY_AND_TAGS.md

import { GSPaperType, StageType, SubjectType } from '../types';

export const TAXONOMY_VERSION = 'taxonomy-v1.0.0';

export const SUBJECT_ENUM: readonly SubjectType[] = [
  'Polity & Governance',
  'History',
  'Geography',
  'Economy',
  'Environment & Ecology',
  'Science & Technology',
  'International Relations',
  'Internal Security',
  'Social Justice',
  'Society',
  'Art & Culture',
  'Ethics',
  'Disaster Management'
] as const;

export const GS_PAPER_ENUM: readonly GSPaperType[] = [
  'GS I',
  'GS II',
  'GS III',
  'GS IV',
  'Essay',
  'Prelims GS I'
] as const;

export const STAGE_ENUM: readonly StageType[] = [
  'Prelims',
  'Mains',
  'Essay',
  'Prelims & Mains',
  'All Stages'
] as const;

export const SUBJECT_TO_TAG: Record<SubjectType, string> = {
  'Polity & Governance': 'subject:polity-governance',
  'History': 'subject:history',
  'Geography': 'subject:geography',
  'Economy': 'subject:economy',
  'Environment & Ecology': 'subject:environment-ecology',
  'Science & Technology': 'subject:science-technology',
  'International Relations': 'subject:international-relations',
  'Internal Security': 'subject:internal-security',
  'Social Justice': 'subject:social-justice',
  'Society': 'subject:society',
  'Art & Culture': 'subject:art-culture',
  'Ethics': 'subject:ethics',
  'Disaster Management': 'subject:disaster-management'
};

export const PAPER_TO_TAG: Record<GSPaperType, string> = {
  'GS I': 'paper:gs1',
  'GS II': 'paper:gs2',
  'GS III': 'paper:gs3',
  'GS IV': 'paper:gs4',
  'Essay': 'paper:essay',
  'Prelims GS I': 'paper:prelims-gs1'
};

export const STAGE_TO_TAG: Record<StageType, string> = {
  'Prelims': 'stage:prelims',
  'Mains': 'stage:mains',
  'Essay': 'stage:essay',
  'Prelims & Mains': 'stage:prelims-mains',
  'All Stages': 'stage:all'
};

export const SUBJECT_DEFAULT_PAPER: Record<SubjectType, GSPaperType> = {
  'Polity & Governance': 'GS II',
  'History': 'GS I',
  'Geography': 'GS I',
  'Economy': 'GS III',
  'Environment & Ecology': 'GS III',
  'Science & Technology': 'GS III',
  'International Relations': 'GS II',
  'Internal Security': 'GS III',
  'Social Justice': 'GS II',
  'Society': 'GS I',
  'Art & Culture': 'GS I',
  'Ethics': 'GS IV',
  'Disaster Management': 'GS III'
};

export const CONTROLLED_TOPIC_TAGS: readonly string[] = [
  'topic:art-culture',
  'topic:modern-history',
  'topic:post-independence',
  'topic:world-history',
  'topic:indian-society',
  'topic:women-gender',
  'topic:urbanisation',
  'topic:population-demography',
  'topic:physical-geography',
  'topic:natural-resources',
  'topic:constitution',
  'topic:federalism',
  'topic:local-self-government',
  'topic:separation-of-powers',
  'topic:parliament-legislature',
  'topic:judiciary',
  'topic:constitutional-bodies',
  'topic:statutory-regulatory-bodies',
  'topic:public-policy',
  'topic:e-governance',
  'topic:social-welfare',
  'topic:health-education',
  'topic:neighbourhood-relations',
  'topic:international-groupings',
  'topic:foreign-policy',
  'topic:monetary-policy',
  'topic:fiscal-policy',
  'topic:banking-finance',
  'topic:growth-employment',
  'topic:agriculture-msp',
  'topic:infrastructure',
  'topic:space-missions',
  'topic:ai-compute',
  'topic:semiconductors',
  'topic:biotechnology',
  'topic:defence-tech',
  'topic:biodiversity',
  'topic:climate-change',
  'topic:pollution-air-quality',
  'topic:wetlands-conservation',
  'topic:disaster-risk-reduction',
  'topic:early-warning',
  'topic:cybersecurity',
  'topic:border-security',
  'topic:extremism-terrorism',
  'topic:money-laundering',
  'topic:public-service-ethics',
  'topic:probity-governance',
  'topic:conflict-of-interest'
] as const;

export const CONTROLLED_ISSUE_TAGS: readonly string[] = [
  'issue:federalism',
  'issue:accountability',
  'issue:transparency',
  'issue:inclusion',
  'issue:climate-adaptation',
  'issue:inflation',
  'issue:devolution',
  'issue:judicial-review',
  'issue:data-governance',
  'issue:energy-transition',
  'issue:food-security',
  'issue:child-protection',
  'issue:disaster-resilience',
  'issue:strategic-autonomy',
  'issue:integrity-probity'
] as const;

const VALID_TAG_SET = new Set<string>([
  ...Object.values(SUBJECT_TO_TAG),
  ...Object.values(PAPER_TO_TAG),
  ...Object.values(STAGE_TO_TAG),
  ...CONTROLLED_TOPIC_TAGS,
  ...CONTROLLED_ISSUE_TAGS
]);

export function isValidSubject(value: unknown): value is SubjectType {
  return typeof value === 'string' && (SUBJECT_ENUM as readonly string[]).includes(value);
}

export function isValidPaper(value: unknown): value is GSPaperType {
  return typeof value === 'string' && (GS_PAPER_ENUM as readonly string[]).includes(value);
}

export function isValidStage(value: unknown): value is StageType {
  return typeof value === 'string' && (STAGE_ENUM as readonly string[]).includes(value);
}

export function isValidControlledTag(tag: string): boolean {
  if (VALID_TAG_SET.has(tag)) return true;
  // Allow canonical entity tags strictly shaped like `institution:rbi` or `law:rpa-1951`
  return /^(institution|law):[a-z0-9][a-z0-9-]{1,48}$/.test(tag);
}

export function normalizeAndValidateTags(
  rawTags: string[],
  primarySubject: SubjectType,
  paper: GSPaperType,
  stage: StageType
): { validTags: string[]; rejectedTags: string[] } {
  const validSet = new Set<string>([
    SUBJECT_TO_TAG[primarySubject],
    PAPER_TO_TAG[paper],
    STAGE_TO_TAG[stage]
  ]);
  const rejectedTags: string[] = [];

  for (const t of rawTags) {
    if (typeof t !== 'string') continue;
    const normalized = t.trim().toLowerCase();
    if (!normalized) continue;
    if (isValidControlledTag(normalized)) {
      validSet.add(normalized);
    } else {
      rejectedTags.push(t);
    }
  }

  return {
    validTags: Array.from(validSet).slice(0, 10),
    rejectedTags
  };
}

// ---------- Deterministic Boundary Detectors (used in fallback & validation) ----------

// Genuine Science & Technology positive concepts (strict word/phrase boundaries; NEVER naked 'ai')
export const GENUINE_SCIENCE_TECH_PATTERN =
  /\b(isro|chandrayaan|gaganyaan|aditya-l1|pslv|gslv|lvm3|space mission|launch vehicle|satellite launch|orbital|semiconductor(?:s| fab| fabrication| chip)|chip manufacturing|wafer fab|quantum comput(?:er|ing)|qubit|crispr|gene editing|mrna|indigenous vaccine|biotechnology|nanotechnology|nuclear fusion|nuclear reactor|smr|small modular reactor|supercomput(?:er|ing)|gpu cluster|large language model|llm|generative ai|foundational model|ai safety|artificial intelligence (?:model|research|mission|chip|regulation)|machine learning model|robotics|quantum cryptography|5g core|6g standard|hypersonic|ballistic missile|indigenous defence|stealth drone|uav propulsion)\b/i;

// Routine governance/local-body/portal patterns that must NOT be misclassified as Science & Technology
export const GOVERNANCE_PORTAL_OR_LOCAL_PATTERN =
  /\b(zila panchayat|zila parishad|gram panchayat|gram sabha|panchayati raj|73rd amendment|74th amendment|municipality|municipal corporation|sarpanch|ward member|zp chairperson|single helpline|grievance portal|citizen portal|service delivery portal|ration card portal|online portal|e-governance portal|official website|mobile app for citizen)\b/i;

// Explicit ethical/probity/value concepts required for GS IV mapping
export const EXPLICIT_ETHICS_PATTERN =
  /\b(ethical dilemma|conflict of interest|code of ethics|code of conduct|probity|impartiality|non-partisanship|objectivity|emotional intelligence|dedication to public service|moral philosophy|moral thinker|conscience|whistleblow(?:er|ing)|empathy|compassion|public service value(?:s)?|integrity in (?:administration|public life|governance)|ethical governance|ethical accountability|corporate governance ethics|virtue ethics|deontolog|utilitarian)\b/i;

// Clear noise exclusion patterns (must NOT have strong policy/institutional substance)
export const NOISE_EXCLUSION_PATTERN =
  /\b(bollywood|box office|movie review|trailer release|ott release|celebrity wedding|dating rumours|horoscope|astrology|ipl auction|t20 match highlights|cricket scorecard|football transfer|premier league result|viral video|lottery result|recipe of the day|fashion week)\b/i;

export function hasGenuineScienceTechSignal(text: string): boolean {
  return GENUINE_SCIENCE_TECH_PATTERN.test(text);
}

export function hasGovernanceLocalOrPortalSignal(text: string): boolean {
  return GOVERNANCE_PORTAL_OR_LOCAL_PATTERN.test(text);
}

export function hasExplicitEthicsSignal(text: string): boolean {
  return EXPLICIT_ETHICS_PATTERN.test(text);
}
