// Official UPSC CSE Syllabus Registry (Versioned Working Reference)
// Source: UPSC Civil Services (Preliminary) Examination 2026 Notice, Section III
// Note: Internal topic codes and taxonomy labels are application-maintained identifiers,
// NOT official UPSC codes. Official phrasing is stored separately in `officialPhrase`.

import crypto from 'node:crypto';
import { GSPaperType, SyllabusItem, SyllabusMetadata, SubjectType } from './types';

export const UPSC_SYLLABUS: SyllabusItem[] = [
  // --- GENERAL STUDIES I ---
  {
    id: 'syl-gs1-01',
    code: 'GS1-ART-CULTURE',
    paper: 'GS I',
    subject: 'Art & Culture',
    topic: 'Indian Culture - Art Forms, Literature, and Architecture',
    officialPhrase: 'Indian culture will cover the salient aspects of Art Forms, literature and Architecture from ancient to modern times.',
    subtopics: ['Classical Dances', 'Temple Architecture', 'Literary Traditions', 'Heritage Sites', 'Folk Traditions'],
    keywords: ['architecture', 'sculpture', 'monument', 'unesco world heritage', 'heritage site', 'classical dance', 'folk tradition', 'literature', 'buddhism', 'jainism', 'temple']
  },
  {
    id: 'syl-gs1-02',
    code: 'GS1-MODERN-HIST',
    paper: 'GS I',
    subject: 'History',
    topic: 'Modern Indian History, Freedom Struggle, and Post-Independence Consolidation',
    officialPhrase: 'Modern Indian history from about the middle of the eighteenth century until the present- significant events, personalities, issues.',
    subtopics: ['Freedom Struggle', 'Reform Movements', 'Tribal & Peasant Movements', 'Post-Independence Consolidation', 'World History'],
    keywords: ['freedom struggle', 'colonial rule', 'indian national movement', 'revolt of 1857', 'post-independence', 'partition of india', 'integration of princely states', 'world war', 'decolonisation', 'industrial revolution']
  },
  {
    id: 'syl-gs1-03',
    code: 'GS1-SOC-DIVERSITY',
    paper: 'GS I',
    subject: 'Society',
    topic: 'Salient Features of Indian Society and Diversity of India',
    officialPhrase: 'Salient features of Indian Society, Diversity of India.',
    subtopics: ['Caste System', 'Linguistic Diversity', 'Secularism & Pluralism', 'Kinship & Family', 'Globalisation Effects', 'Communalism & Regionalism'],
    keywords: ['indian society', 'caste system', 'social diversity', 'pluralism', 'linguistic diversity', 'secularism', 'communalism', 'regionalism', 'globalisation on society', 'kinship']
  },
  {
    id: 'syl-gs1-04',
    code: 'GS1-SOC-WOMEN',
    paper: 'GS I',
    subject: 'Society',
    topic: 'Role of Women, Population, Poverty, and Urbanisation',
    officialPhrase: 'Role of women and women\'s organization, population and associated issues, poverty and developmental issues, urbanization, their problems and their remedies.',
    subtopics: ['Gender Norms & Social Empowerment', 'Urbanisation & Housing', 'Demographic Dividend', 'Migration', 'Population Trends'],
    keywords: ['gender norms', 'women\'s organisation', 'urbanisation', 'urbanization', 'slums', 'rural-urban migration', 'demographic dividend', 'total fertility rate', 'population trend', 'sex ratio']
  },
  {
    id: 'syl-gs1-05',
    code: 'GS1-GEO-PHYSICAL',
    paper: 'GS I',
    subject: 'Geography',
    topic: 'World Physical Geography & Important Geophysical Phenomena',
    officialPhrase: 'Salient features of world\'s physical geography; Important Geophysical phenomena such as earthquakes, Tsunami, Volcanic activity, cyclone etc., geographical features and their location.',
    subtopics: ['Monsoons', 'Earthquakes & Tsunamis', 'Cyclones', 'Plate Tectonics', 'Ocean Currents', 'Glaciers & Water Bodies'],
    keywords: ['monsoon', 'earthquake', 'volcanic', 'tsunami', 'plate tectonics', 'ocean current', 'el nino', 'la nina', 'jet stream', 'glacier', 'ice cap', 'western disturbance', 'physical geography', 'bay of bengal']
  },
  {
    id: 'syl-gs1-06',
    code: 'GS1-GEO-RESOURCES',
    paper: 'GS I',
    subject: 'Geography',
    topic: 'Distribution of Key Natural Resources and Industrial Location',
    officialPhrase: 'Distribution of key natural resources across the world (including South Asia and the Indian sub-continent); factors responsible for the location of primary, secondary, and tertiary sector industries.',
    subtopics: ['Critical Minerals', 'Water Resources', 'Soil Degradation', 'Industrial Location Factors'],
    keywords: ['critical minerals', 'lithium reserves', 'rare earth', 'mineral distribution', 'groundwater depletion', 'industrial location', 'soil degradation']
  },

  // --- GENERAL STUDIES II ---
  {
    id: 'syl-gs2-01',
    code: 'GS2-CONST-FRAMEWORK',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Indian Constitution - Underpinnings, Features, Amendments, and Basic Structure',
    officialPhrase: 'Indian Constitution—historical underpinnings, evolution, features, amendments, significant provisions and basic structure.',
    subtopics: ['Preamble', 'Fundamental Rights', 'Directive Principles', 'Constitutional Amendments', 'Basic Structure Doctrine'],
    keywords: ['constitution', 'fundamental rights', 'constitutional amendment', 'basic structure', 'directive principles', 'dpsp', 'judicial review', 'article 14', 'article 19', 'article 21', 'citizenship']
  },
  {
    id: 'syl-gs2-02',
    code: 'GS2-FEDERAL-RELATIONS',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Union-State Functions, Federal Structure, and Inter-State Relations',
    officialPhrase: 'Functions and responsibilities of the Union and the States, issues and challenges pertaining to the federal structure, devolution of powers and finances up to local levels and challenges therein.',
    subtopics: ['Inter-State Relations', 'Fiscal Federalism', 'Governor\'s Role', 'Seventh Schedule', 'Cooperative Federalism'],
    keywords: ['federalism', 'centre-state', 'center-state', 'governor', 'inter-state council', 'inter-state water', 'article 262', 'article 263', 'seventh schedule', 'concurrent list', 'cooperative federalism', 'fiscal federalism']
  },
  {
    id: 'syl-gs2-02b',
    code: 'GS2-LOCAL-GOV',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Devolution of Powers and Finances to Local Levels; Panchayati Raj and ULBs',
    officialPhrase: 'Devolution of powers and finances up to local levels and challenges therein.',
    subtopics: ['Zila Panchayat / Zila Parishad', '73rd & 74th Constitutional Amendments', 'Gram Sabha & PESA Act', 'Municipal Corporations', 'State Finance Commission'],
    keywords: ['panchayat', 'panchayati raj', 'zila panchayat', 'zila parishad', 'zp chairperson', 'gram sabha', '73rd amendment', '74th amendment', 'local self-government', 'local self government', 'municipal corporation', 'municipality', 'devolution', 'article 243', 'sarpanch', 'ward member', 'pesa act']
  },
  {
    id: 'syl-gs2-03',
    code: 'GS2-SEPARATION-POWERS',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Separation of Powers and Dispute Redressal Mechanisms',
    officialPhrase: 'Separation of powers between various organs dispute redressal mechanisms and institutions.',
    subtopics: ['Executive-Judiciary Relations', 'Tribunals', 'Alternative Dispute Resolution', 'Water Dispute Tribunals'],
    keywords: ['separation of powers', 'tribunal', 'dispute redressal', 'alternative dispute resolution', 'arbitration', 'contempt of court', 'judicial independence']
  },
  {
    id: 'syl-gs2-04',
    code: 'GS2-PARLIAMENT-LEG',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Parliament and State Legislatures - Structure, Functioning, and Privileges',
    officialPhrase: 'Parliament and State legislatures—structure, functioning, conduct of business, powers & privileges and issues arising out of these.',
    subtopics: ['Parliamentary Committees', 'Ordinance Making', 'Money Bills', 'Anti-Defection Law', 'Privileges', 'Legislative Sessions'],
    keywords: ['parliament', 'lok sabha', 'rajya sabha', 'state legislature', 'legislative assembly', 'ordinance', 'anti-defection', 'money bill', 'parliamentary committee', 'parliamentary privilege']
  },
  {
    id: 'syl-gs2-05',
    code: 'GS2-JUDICIARY',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Structure, Organization and Functioning of Executive and Judiciary',
    officialPhrase: 'Structure, organization and functioning of the Executive and the Judiciary—Ministries and Departments of the Government; pressure groups and formal/informal associations and their role in the Polity.',
    subtopics: ['Collegium System', 'Supreme Court Jurisdiction', 'High Courts', 'Judicial Pendency', 'Pressure Groups'],
    keywords: ['supreme court', 'high court', 'constitution bench', 'collegium', 'special leave petition', 'article 136', 'curative petition', 'judicial pendency', 'pressure group']
  },
  {
    id: 'syl-gs2-06',
    code: 'GS2-CONST-BODIES',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Constitutional Posts and Constitutional Bodies',
    officialPhrase: 'Appointment to various Constitutional posts, powers, functions and responsibilities of various Constitutional Bodies.',
    subtopics: ['Election Commission', 'CAG', 'UPSC & State PSCs', 'Finance Commission', 'Representation of the People Act'],
    keywords: ['election commission', 'comptroller and auditor general', 'cag', 'finance commission', 'article 280', 'upsc', 'attorney general', 'representation of the people act', 'constitutional body', 'article 324']
  },
  {
    id: 'syl-gs2-07',
    code: 'GS2-STATUTORY-REG',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Statutory, Regulatory and Quasi-Judicial Bodies',
    officialPhrase: 'Statutory, regulatory and various quasi-judicial bodies.',
    subtopics: ['NHRC', 'CCI', 'SEBI', 'TRAI', 'NGT', 'ED & CBI', 'Lokpal'],
    keywords: ['statutory body', 'regulatory body', 'quasi-judicial', 'national green tribunal', 'ngt', 'nhrc', 'competition commission', 'trai', 'lokpal', 'sebi regulation', 'enforcement directorate', 'cbi']
  },
  {
    id: 'syl-gs2-08',
    code: 'GS2-GOV-SCHEMES',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Government Policies, Governance, Transparency, and E-Governance',
    officialPhrase: 'Government policies and interventions for development in various sectors and issues arising out of their design and implementation; Important aspects of governance, transparency and accountability, e-governance.',
    subtopics: ['Public Service Delivery', 'Grievance Redressal', 'E-Governance Portals', 'Citizens Charters', 'Transparency & Accountability', 'Role of Civil Services'],
    keywords: ['government scheme', 'government policy', 'service delivery', 'grievance redressal', 'citizen charter', 'e-governance', 'online portal', 'citizen portal', 'helpline', 'digital public infrastructure', 'transparency', 'administrative reform', 'direct benefit transfer', 'civil services']
  },
  {
    id: 'syl-gs2-09',
    code: 'GS2-SOC-JUSTICE',
    paper: 'GS II',
    subject: 'Social Justice',
    topic: 'Welfare Schemes for Vulnerable Sections, Health, Education, and Human Resources',
    officialPhrase: 'Welfare schemes for vulnerable sections of the population by the Centre and States and the performance of these schemes; Issues relating to development and management of Social Sector/Services relating to Health, Education, Human Resources.',
    subtopics: ['Ayushman Bharat', 'National Education Policy', 'Child Safety & POCSO', 'SC/ST/OBC/Disability Welfare', 'Nutrition & PDS'],
    keywords: ['welfare scheme', 'vulnerable sections', 'ayushman bharat', 'public health', 'education policy', 'school education', 'malnutrition', 'pocso', 'child protection', 'child safety', 'disability rights', 'tribal welfare', 'sc/st', 'hunger', 'poverty alleviation']
  },
  {
    id: 'syl-gs2-10',
    code: 'GS2-IR-BILATERAL',
    paper: 'GS II',
    subject: 'International Relations',
    topic: 'India and its Neighborhood, Bilateral/Regional Groupings, and Global Institutions',
    officialPhrase: 'India and its neighborhood- relations; Bilateral, regional and global groupings and agreements involving India and/or affecting India\'s interests.',
    subtopics: ['Neighbourhood First', 'Bilateral Summits', 'QUAD & BRICS', 'G20 & ASEAN', 'UN Reforms', 'Indian Diaspora'],
    keywords: ['bilateral', 'diplomacy', 'diplomatic', 'foreign policy', 'geopolitics', 'summit', 'quad', 'brics', 'g20', 'asean', 'saarc', 'sco', 'unsc', 'united nations', 'indo-pacific', 'neighbourhood', 'neighborhood', 'treaty', 'diaspora', 'trade agreement']
  },

  // --- GENERAL STUDIES III ---
  {
    id: 'syl-gs3-01',
    code: 'GS3-ECON-GROWTH',
    paper: 'GS III',
    subject: 'Economy',
    topic: 'Indian Economy - Growth, Monetary Policy, Fiscal Policy, and Employment',
    officialPhrase: 'Indian Economy and issues relating to planning, mobilization of resources, growth, development and employment; Inclusive growth; Government Budgeting.',
    subtopics: ['Monetary Policy & RBI', 'Inflation Management', 'Fiscal Deficit & Budgeting', 'Banking & NBFCs', 'GDP & Employment', 'Taxation & GST'],
    keywords: ['rbi', 'reserve bank', 'monetary policy', 'repo rate', 'mpc', 'variable rate repo', 'vrr', 'treasury bill', 'g-sec', 'government securities', 'inflation', 'cpi', 'wpi', 'fiscal deficit', 'union budget', 'gdp growth', 'employment', 'taxation', 'gst', 'nbfc', 'banking sector', 'capital market', 'inclusive growth', 'forex reserve']
  },
  {
    id: 'syl-gs3-02',
    code: 'GS3-AGRICULTURE',
    paper: 'GS III',
    subject: 'Economy',
    topic: 'Agriculture - Crops, Irrigation, Subsidies, MSP, PDS, and Food Security',
    officialPhrase: 'Major crops-cropping patterns in various parts of the country; different types of irrigation and irrigation systems storage, transport and marketing of agricultural produce; Issues related to direct and indirect farm subsidies and minimum support prices.',
    subtopics: ['Minimum Support Price (MSP)', 'Farm Subsidies', 'PDS & Buffer Stocks', 'Food Processing', 'Land Reforms', 'Irrigation'],
    keywords: ['agriculture', 'cropping pattern', 'minimum support price', 'msp', 'farm subsidy', 'fertilizer subsidy', 'irrigation', 'food processing', 'food security', 'buffer stock', 'public distribution system', 'kharif', 'rabi', 'land reform']
  },
  {
    id: 'syl-gs3-03',
    code: 'GS3-INFRASTRUCTURE',
    paper: 'GS III',
    subject: 'Economy',
    topic: 'Infrastructure and Investment Models',
    officialPhrase: 'Infrastructure: Energy, Ports, Roads, Airports, Railways etc.; Investment models.',
    subtopics: ['Energy Infrastructure', 'Logistics & Freight', 'Ports & Railways', 'PPP Models', 'Industrial Policy'],
    keywords: ['infrastructure', 'national highway', 'expressway', 'dedicated freight corridor', 'port development', 'power grid', 'ppp model', 'investment model', 'logistics policy', 'renewable capacity', 'industrial corridor']
  },
  {
    id: 'syl-gs3-04',
    code: 'GS3-SCIENCE-TECH',
    paper: 'GS III',
    subject: 'Science & Technology',
    topic: 'Science & Technology - Developments, Applications, and Indigenisation',
    officialPhrase: 'Science and Technology- developments and their applications and effects in everyday life; Achievements of Indians in science & technology; indigenization of technology and developing new technology.',
    subtopics: ['Space Missions & ISRO', 'Semiconductors & Compute', 'Foundational AI', 'Biotechnology & Gene Editing', 'Quantum Technology', 'Nuclear & Defence Tech'],
    keywords: ['isro', 'chandrayaan', 'gaganyaan', 'aditya-l1', 'space mission', 'launch vehicle', 'semiconductor fab', 'chip manufacturing', 'quantum computer', 'qubit', 'crispr', 'gene editing', 'biotechnology', 'nanotechnology', 'supercomputer', 'foundational model', 'large language model', 'generative ai', 'nuclear fusion', 'indigenization of technology', 'indigenisation of technology', 'hypersonic missile'],
    negativeKeywords: ['zila panchayat', 'gram panchayat', 'ration card portal', 'grievance portal', 'helpline']
  },
  {
    id: 'syl-gs3-05',
    code: 'GS3-ENV-ECOLOGY',
    paper: 'GS III',
    subject: 'Environment & Ecology',
    topic: 'Conservation, Environmental Pollution, Biodiversity, and Climate Change',
    officialPhrase: 'Conservation, environmental pollution and degradation, environmental impact assessment.',
    subtopics: ['Climate Change & COP', 'Biodiversity & Protected Areas', 'Air & Water Pollution', 'Wetlands & Ramsar', 'Environmental Impact Assessment'],
    keywords: ['biodiversity', 'wildlife sanctuary', 'national park', 'wildlife protection act', 'ramsar', 'wetland', 'caqm', 'air quality index', 'aqi', 'pollution', 'smog', 'stubble burning', 'climate change', 'cop28', 'cop29', 'cop30', 'paris agreement', 'ndc', 'environmental impact assessment', 'forest conservation', 'conservation', 'endangered species']
  },
  {
    id: 'syl-gs3-06',
    code: 'GS3-DISASTER-MGMT',
    paper: 'GS III',
    subject: 'Disaster Management',
    topic: 'Disaster and Disaster Management',
    officialPhrase: 'Disaster and disaster management.',
    subtopics: ['Cyclone Preparedness', 'Early Warning Systems', 'Urban Flooding', 'Landslides', 'Sendai Framework', 'NDMA & NDRF'],
    keywords: ['disaster management', 'disaster', 'cyclone', 'cyclonic storm', 'ndma', 'ndrf', 'sdma', 'early warning system', 'evacuation', 'flood relief', 'urban flooding', 'landslide', 'drought relief', 'sendai framework', 'storm surge']
  },
  {
    id: 'syl-gs3-07',
    code: 'GS3-INTERNAL-SEC',
    paper: 'GS III',
    subject: 'Internal Security',
    topic: 'Internal Security, Cybersecurity, Border Management, and Extremism',
    officialPhrase: 'Linkages between development and spread of extremism; Role of external state and non-state actors in creating challenges to internal security; Challenges to internal security through communication networks, cyber security, money-laundering; Security challenges in border areas.',
    subtopics: ['Cybersecurity', 'Border Management', 'Money Laundering', 'Left-Wing Extremism', 'Terrorism & Organised Crime', 'Coastal Security'],
    keywords: ['internal security', 'cybersecurity', 'cyber attack', 'border security', 'border management', 'terrorism', 'insurgency', 'money laundering', 'pmla', 'left-wing extremism', 'naxalism', 'organised crime', 'coastal security', 'narco-terrorism']
  },

  // --- GENERAL STUDIES IV ---
  {
    id: 'syl-gs4-01',
    code: 'GS4-ETHICS-HUMAN',
    paper: 'GS IV',
    subject: 'Ethics',
    topic: 'Ethics, Integrity, Aptitude, and Probity in Governance',
    officialPhrase: 'Ethics and Human Interface; Aptitude and foundational values for Civil Service; Emotional intelligence; Public/Civil service values and Ethics in Public administration; Probity in Governance.',
    subtopics: ['Ethical Dilemmas', 'Conflict of Interest', 'Public Service Values', 'Probity in Governance', 'Emotional Intelligence', 'Codes of Conduct'],
    keywords: ['ethical dilemma', 'conflict of interest', 'probity', 'code of ethics', 'code of conduct', 'impartiality', 'non-partisanship', 'emotional intelligence', 'dedication to public service', 'public service values', 'whistleblowing', 'ethical governance', 'integrity in administration', 'moral thinker', 'conscience']
  }
];

function computeSyllabusHash(): string {
  const payload = UPSC_SYLLABUS.map(item => `${item.code}|${item.paper}|${item.subject}|${item.officialPhrase}`).join('\n');
  return crypto.createHash('sha256').update(payload, 'utf-8').digest('hex').slice(0, 16);
}

export const SYLLABUS_REGISTRY_METADATA: SyllabusMetadata = {
  syllabusVersion: 'UPSC_CSE_2026_NOTICE',
  sourceUrl: 'https://upsc.gov.in/uploads/2026/05/Civil-Services-Preliminary-Examination-2026-Notice-E.pdf',
  examPageUrl: 'https://www.upsc.gov.in/active-examinations/civil-services-preliminary-examination-2026/',
  sourcePublishedDate: '2026-05',
  retrievedAt: '2026-12-20',
  effectiveFrom: '2026-05',
  contentHash: computeSyllabusHash(),
  reviewStatus: 'needs_review',
  disclaimer: 'Structured working reference derived from the UPSC CSE 2026 notification. Internal codes and topic labels are application-maintained identifiers, not official UPSC codes. Verify against the latest official UPSC notice before each exam cycle.'
};

const SYLLABUS_BY_CODE = new Map<string, SyllabusItem>(
  UPSC_SYLLABUS.map(item => [item.code, item])
);

export function getSyllabusItemByCode(code: string): SyllabusItem | undefined {
  return SYLLABUS_BY_CODE.get(code);
}

export function isValidSyllabusCode(code: string): boolean {
  return SYLLABUS_BY_CODE.has(code);
}

export function isCodeValidForPaper(code: string, paper: GSPaperType): boolean {
  const item = SYLLABUS_BY_CODE.get(code);
  if (!item) return false;
  if (paper === 'Prelims GS I' || paper === 'Essay') return true;
  return item.paper === paper;
}

export function getValidCodesForPaper(paper: GSPaperType): string[] {
  return UPSC_SYLLABUS.filter(item => item.paper === paper).map(item => item.code);
}

function matchesPhraseTokenAware(normalizedText: string, phrase: string): boolean {
  const escaped = phrase.toLowerCase().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return false;
  const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
  return regex.test(normalizedText);
}

export function findSyllabusByKeywords(text: string): SyllabusItem[] {
  const normalized = text.toLowerCase();
  return UPSC_SYLLABUS.filter(item => {
    if (item.negativeKeywords?.some(neg => matchesPhraseTokenAware(normalized, neg))) {
      // Only suppress if no strong multi-word positive phrase overrides it
      const strongMatch = item.keywords.some(kw => kw.includes(' ') && matchesPhraseTokenAware(normalized, kw));
      if (!strongMatch) return false;
    }
    return item.keywords.some(kw => matchesPhraseTokenAware(normalized, kw));
  });
}

/**
 * Retrieves a compact list of candidate syllabus entries relevant to an article
 * to avoid sending the entire syllabus in every Gemini prompt.
 */
export function getCandidateSyllabusItems(
  text: string,
  preferredSubjects?: SubjectType[],
  maxItems: number = 8
): SyllabusItem[] {
  const keywordMatches = findSyllabusByKeywords(text);
  const scored = new Map<string, { item: SyllabusItem; score: number }>();

  for (const item of keywordMatches) {
    scored.set(item.code, { item, score: 10 });
  }

  if (preferredSubjects && preferredSubjects.length > 0) {
    for (const item of UPSC_SYLLABUS) {
      if (preferredSubjects.includes(item.subject)) {
        const existing = scored.get(item.code);
        scored.set(item.code, { item, score: (existing?.score || 0) + 5 });
      }
    }
  }

  if (scored.size === 0) {
    // Return a minimal compact set covering core papers rather than defaulting to Polity only
    const coreFallbackCodes = [
      'GS2-CONST-FRAMEWORK',
      'GS2-GOV-SCHEMES',
      'GS2-IR-BILATERAL',
      'GS3-ECON-GROWTH',
      'GS3-ENV-ECOLOGY',
      'GS3-SCIENCE-TECH',
      'GS3-DISASTER-MGMT',
      'GS1-GEO-PHYSICAL'
    ];
    return coreFallbackCodes
      .map(c => SYLLABUS_BY_CODE.get(c))
      .filter((x): x is SyllabusItem => Boolean(x))
      .slice(0, maxItems);
  }

  return Array.from(scored.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems)
    .map(entry => entry.item);
}
