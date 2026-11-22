// Official UPSC CSE Syllabus Structure and Code Taxonomy
import { SyllabusItem } from './types';

export const UPSC_SYLLABUS: SyllabusItem[] = [
  // --- GENERAL STUDIES I ---
  {
    id: 'syl-gs1-01',
    code: 'GS1-ART-CULTURE',
    paper: 'GS I',
    subject: 'Art & Culture',
    topic: 'Indian Culture - Salient Aspects of Art Forms, Literature, and Architecture',
    officialPhrase: 'Indian culture will cover the salient aspects of Art Forms, literature and Architecture from ancient to modern times.',
    subtopics: ['Classical Dances', 'Temple Architecture', 'Literary Traditions', 'Heritage Sites', 'Folk Traditions'],
    keywords: ['architecture', 'sculpture', 'monument', 'unesco', 'heritage', 'dance', 'folk', 'literature', 'buddhism', 'jainism', 'temple']
  },
  {
    id: 'syl-gs1-02',
    code: 'GS1-MODERN-HIST',
    paper: 'GS I',
    subject: 'History',
    topic: 'Modern Indian History from mid-18th Century to Present',
    officialPhrase: 'Modern Indian history from about the middle of the eighteenth century until the present- significant events, personalities, issues.',
    subtopics: ['Freedom Struggle', 'Reform Movements', 'Tribal & Peasant Movements', 'Post-Independence Consolidation'],
    keywords: ['freedom struggle', 'colonial', 'british', 'revolt', 'congress', 'gandhi', 'partition', 'integration']
  },
  {
    id: 'syl-gs1-03',
    code: 'GS1-SOC-DIVERSITY',
    paper: 'GS I',
    subject: 'Society',
    topic: 'Salient Features of Indian Society and Diversity of India',
    officialPhrase: 'Salient features of Indian Society, Diversity of India.',
    subtopics: ['Caste System', 'Linguistic Diversity', 'Secularism & Pluralism', 'Kinship & Family'],
    keywords: ['caste', 'diversity', 'pluralism', 'demography', 'linguistic', 'cultural identity']
  },
  {
    id: 'syl-gs1-04',
    code: 'GS1-SOC-WOMEN',
    paper: 'GS I',
    subject: 'Society',
    topic: 'Role of Women and Women\'s Organizations, Population, and Poverty',
    officialPhrase: 'Role of women and women\'s organization, population and associated issues, poverty and developmental issues, urbanization, their problems and their remedies.',
    subtopics: ['Gender Equality', 'Urbanization & Housing', 'Demographic Dividend', 'Self-Help Groups'],
    keywords: ['women', 'gender', 'poverty', 'urbanization', 'slums', 'migration', 'population', 'shg']
  },
  {
    id: 'syl-gs1-05',
    code: 'GS1-GEO-PHYSICAL',
    paper: 'GS I',
    subject: 'Geography',
    topic: 'Salient Features of World Physical Geography & Geophysical Phenomena',
    officialPhrase: 'Salient features of world\'s physical geography; Important Geophysical phenomena such as earthquakes, Tsunami, Volcanic activity, cyclone etc.',
    subtopics: ['Monsoons', 'Earthquakes & Tsunamis', 'Cyclones', 'Plate Tectonics', 'Ocean Currents'],
    keywords: ['monsoon', 'earthquake', 'cyclone', 'volcano', 'tsunami', 'oceanography', 'climate', 'tectonics']
  },
  {
    id: 'syl-gs1-06',
    code: 'GS1-GEO-RESOURCES',
    paper: 'GS I',
    subject: 'Geography',
    topic: 'Distribution of Key Natural Resources Across the World',
    officialPhrase: 'Distribution of key natural resources across the world including South Asia and the Indian sub-continent.',
    subtopics: ['Critical Minerals', 'Water Resources', 'Soil Degradation', 'Location of Primary Industries'],
    keywords: ['minerals', 'lithium', 'water stress', 'groundwater', 'soil', 'energy resources', 'oil and gas']
  },

  // --- GENERAL STUDIES II ---
  {
    id: 'syl-gs2-01',
    code: 'GS2-CONST-FRAMEWORK',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Indian Constitution - Historical Underpinnings, Features, Amendments, Significant Provisions and Basic Structure',
    officialPhrase: 'Indian Constitution—historical underpinnings, evolution, features, amendments, significant provisions and basic structure.',
    subtopics: ['Preamble', 'Fundamental Rights', 'Directive Principles', 'Constitutional Amendments', 'Basic Structure Doctrine'],
    keywords: ['constitution', 'fundamental rights', 'article', 'amendment', 'basic structure', 'dpsp', 'judicial review', 'citizenship']
  },
  {
    id: 'syl-gs2-02',
    code: 'GS2-FEDERAL-RELATIONS',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Functions and Responsibilities of Union and States, Federal Issues and Local Self-Governance',
    officialPhrase: 'Functions and responsibilities of the Union and the States, issues and challenges pertaining to the federal structure, devolution of powers and finances up to local levels and challenges therein.',
    subtopics: ['Inter-State Relations', 'Fiscal Federalism', 'Governor\'s Role', 'Panchayati Raj & Municipalities', 'Seventh Schedule'],
    keywords: ['federalism', 'centre-state', 'governor', 'inter-state', 'seventh schedule', 'panchayat', 'finance commission', 'cooperative federalism']
  },
  {
    id: 'syl-gs2-03',
    code: 'GS2-SEPARATION-POWERS',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Separation of Powers, Dispute Redressal Mechanisms and Institutions',
    officialPhrase: 'Separation of powers between various organs dispute redressal mechanisms and institutions.',
    subtopics: ['Executive-Judiciary Relations', 'Tribunals', 'Alternative Dispute Resolution', 'Subordinate Judiciary'],
    keywords: ['separation of powers', 'tribunal', 'adr', 'dispute resolution', 'contempt', 'judicial independence']
  },
  {
    id: 'syl-gs2-04',
    code: 'GS2-PARLIAMENT-LEG',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Parliament and State Legislatures - Structure, Functioning, Conduct of Business, Powers & Privileges',
    officialPhrase: 'Parliament and State legislatures—structure, functioning, conduct of business, powers & privileges and issues arising out of these.',
    subtopics: ['Parliamentary Committees', 'Ordinance Making', 'Money Bills', 'Anti-Defection Law', 'Privileges'],
    keywords: ['parliament', 'lok sabha', 'rajya sabha', 'ordinance', 'anti-defection', 'committee', 'legislature', 'bill', 'session']
  },
  {
    id: 'syl-gs2-05',
    code: 'GS2-JUDICIARY',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Structure, Organization and Functioning of the Executive and the Judiciary',
    officialPhrase: 'Structure, organization and functioning of the Executive and the Judiciary—Ministries and Departments of the Government; pressure groups and formal/informal associations.',
    subtopics: ['Collegium System', 'Supreme Court Jurisdiction', 'Public Interest Litigation', 'Judicial Pendency'],
    keywords: ['supreme court', 'high court', 'collegium', 'master of rolls', 'curative petition', 'special leave petition', 'judge']
  },
  {
    id: 'syl-gs2-06',
    code: 'GS2-CONST-BODIES',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Appointment to various Constitutional Posts, Powers, Functions and Responsibilities of various Constitutional Bodies',
    officialPhrase: 'Appointment to various Constitutional posts, powers, functions and responsibilities of various Constitutional Bodies.',
    subtopics: ['Election Commission', 'Comptroller & Auditor General', 'UPSC & State PSCs', 'Finance Commission'],
    keywords: ['election commission', 'cag', 'finance commission', 'upsc', 'attorney general', 'national commission for sc/st']
  },
  {
    id: 'syl-gs2-07',
    code: 'GS2-STATUTORY-REG',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Statutory, Regulatory and various Quasi-judicial Bodies',
    officialPhrase: 'Statutory, regulatory and various quasi-judicial bodies.',
    subtopics: ['NHRC', 'CCI', 'SEBI', 'TRAI', 'National Green Tribunal', 'ED & CBI'],
    keywords: ['statutory body', 'ngt', 'nhrc', 'cbi', 'ed', 'sebi', 'trai', 'quasi-judicial', 'regulator']
  },
  {
    id: 'syl-gs2-08',
    code: 'GS2-GOV-SCHEMES',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Government Policies and Interventions for Development in Various Sectors',
    officialPhrase: 'Government policies and interventions for development in various sectors and issues arising out of their design and implementation.',
    subtopics: ['Implementation Gaps', 'Direct Benefit Transfer', 'Citizen Charters', 'Digital Public Infrastructure'],
    keywords: ['government scheme', 'policy', 'implementation', 'dbt', 'citizen charter', 'transparency', 'accountability']
  },
  {
    id: 'syl-gs2-09',
    code: 'GS2-SOC-JUSTICE',
    paper: 'GS II',
    subject: 'Social Justice',
    topic: 'Welfare Schemes for Vulnerable Sections, Health, Education, Human Resources',
    officialPhrase: 'Welfare schemes for vulnerable sections of the population by the Centre and States; Issues relating to development and management of Social Sector/Services relating to Health, Education, Human Resources.',
    subtopics: ['Ayushman Bharat', 'National Education Policy', 'Malnutrition & PDS', 'Disability Rights'],
    keywords: ['health', 'education', 'welfare', 'vulnerable', 'tribal welfare', 'sc/st', 'pds', 'malnutrition', 'human capital']
  },
  {
    id: 'syl-gs2-10',
    code: 'GS2-IR-BILATERAL',
    paper: 'GS II',
    subject: 'International Relations',
    topic: 'India and its Neighborhood- Relations, Bilateral, Regional and Global Groupings',
    officialPhrase: 'India and its neighborhood- relations; Bilateral, regional and global groupings and agreements involving India and/or affecting India\'s interests.',
    subtopics: ['Neighborhood First', 'QUAD & BRICS', 'Act East Policy', 'Indo-Pacific Strategy', 'WTO & UN Reforms'],
    keywords: ['bilateral', 'geopolitics', 'diplomacy', 'quad', 'brics', 'g20', 'unsc', 'indopacific', 'china', 'usa', 'neighbourhood']
  },

  // --- GENERAL STUDIES III ---
  {
    id: 'syl-gs3-01',
    code: 'GS3-ECON-GROWTH',
    paper: 'GS III',
    subject: 'Economy',
    topic: 'Indian Economy and Issues Relating to Planning, Mobilization of Resources, Growth, Development and Employment',
    officialPhrase: 'Indian Economy and issues relating to planning, mobilization, of resources, growth, development and employment.',
    subtopics: ['Monetary Policy', 'Inflation Management', 'Fiscal Deficit', 'Labor Market Dynamics', 'GDP Growth'],
    keywords: ['economy', 'rbi', 'inflation', 'monetary policy', 'fiscal deficit', 'employment', 'gdp', 'growth', 'taxation']
  },
  {
    id: 'syl-gs3-02',
    code: 'GS3-AGRICULTURE',
    paper: 'GS III',
    subject: 'Economy',
    topic: 'Major Crops, Cropping Patterns, Irrigation, Storage, Transport & Marketing of Agricultural Produce, MSP',
    officialPhrase: 'Major crops-cropping patterns in various parts of the country; different types of irrigation and irrigation systems storage; Issues related to direct and indirect farm subsidies and minimum support prices.',
    subtopics: ['Minimum Support Price (MSP)', 'Organic & Natural Farming', 'Food Processing', 'Agri-Tech & Subsidies'],
    keywords: ['agriculture', 'farmer', 'msp', 'irrigation', 'fertilizer subsidy', 'crops', 'horticulture', 'food security']
  },
  {
    id: 'syl-gs3-03',
    code: 'GS3-INFRASTRUCTURE',
    paper: 'GS III',
    subject: 'Economy',
    topic: 'Infrastructure: Energy, Ports, Roads, Airports, Railways etc. and Investment Models',
    officialPhrase: 'Infrastructure: Energy, Ports, Roads, Airports, Railways etc. Investment models.',
    subtopics: ['Renewable Energy Transition', 'Logistics Policy', 'PPP Models', 'Dedicated Freight Corridors'],
    keywords: ['infrastructure', 'ports', 'highways', 'railways', 'renewable energy', 'solar', 'grid', 'ppp', 'logistics']
  },
  {
    id: 'syl-gs2-02b',
    code: 'GS2-LOCAL-GOV',
    paper: 'GS II',
    subject: 'Polity & Governance',
    topic: 'Devolution of Powers and Finances up to Local Levels; Panchayati Raj and Urban Local Bodies',
    officialPhrase: 'Devolution of powers and finances up to local levels and challenges therein.',
    subtopics: ['Zila Panchayat and ZP Administration', '73rd & 74th Constitutional Amendment Acts', 'Gram Sabha & PESA Act', 'Municipal Corporations and Urban Governance'],
    keywords: ['panchayat', 'zila panchayat', 'zila parishad', 'zp chairperson', 'gram sabha', '73rd amendment', '74th amendment', 'local self-government', 'municipality', 'municipal corporation', 'devolution', 'article 243', 'sarpanch', 'ward member']
  },
  {
    id: 'syl-gs3-04',
    code: 'GS3-SCIENCE-TECH',
    paper: 'GS III',
    subject: 'Science & Technology',
    topic: 'Developments in Science & Technology and their Applications in Everyday Life',
    officialPhrase: 'Science and Technology- developments and their applications and effects in everyday life; Achievements of Indians in science & technology; indigenization of technology.',
    subtopics: ['Space Missions', 'Artificial Intelligence & Semiconductor', 'Biotechnology & Gene Editing', 'Quantum Computing'],
    keywords: ['isro', 'space mission', 'artificial intelligence', 'semiconductor fab', 'biotechnology', 'crispr', 'quantum computer', 'supercomputer']
  },
  {
    id: 'syl-gs3-05',
    code: 'GS3-ENV-ECOLOGY',
    paper: 'GS III',
    subject: 'Environment & Ecology',
    topic: 'Conservation, Environmental Pollution and Degradation, Environmental Impact Assessment',
    officialPhrase: 'Conservation, environmental pollution and degradation, environmental impact assessment.',
    subtopics: ['Climate Change & COP', 'Biodiversity & National Parks', 'Air & Water Pollution', 'Plastic Waste Management'],
    keywords: ['environment', 'pollution', 'biodiversity', 'wildlife', 'conservation', 'climate change', 'cop28', 'cop29', 'wetlands', 'forest']
  },
  {
    id: 'syl-gs3-06',
    code: 'GS3-DISASTER-MGMT',
    paper: 'GS III',
    subject: 'Disaster Management',
    topic: 'Disaster and Disaster Management',
    officialPhrase: 'Disaster and disaster management.',
    subtopics: ['Early Warning Systems', 'Urban Flooding', 'Landslides', 'Sendai Framework', 'NDRF Response'],
    keywords: ['disaster', 'ndma', 'flood', 'landslide', 'drought', 'sendai', 'resilience', 'mitigation']
  },
  {
    id: 'syl-gs3-07',
    code: 'GS3-INTERNAL-SEC',
    paper: 'GS III',
    subject: 'Internal Security',
    topic: 'Linkages Between Development and Spread of Extremism; Challenges to Internal Security',
    officialPhrase: 'Linkages between development and spread of extremism; Role of external state and non-state actors in creating challenges to internal security; Security challenges and their management in border areas.',
    subtopics: ['Cybersecurity', 'Border Management', 'Money Laundering', 'Left-Wing Extremism', 'Coastal Security'],
    keywords: ['security', 'cybersecurity', 'border', 'terrorism', 'money laundering', 'extremism', 'naxalism', 'coastal security']
  },

  // --- GENERAL STUDIES IV ---
  {
    id: 'syl-gs4-01',
    code: 'GS4-ETHICS-HUMAN',
    paper: 'GS IV',
    subject: 'Ethics',
    topic: 'Ethics and Human Interface - Essence, Determinants and Consequences of Ethics',
    officialPhrase: 'Ethics and Human Interface: Essence, determinants and consequences of Ethics in-human actions; dimensions of ethics; ethics - in private and public relationships.',
    subtopics: ['Ethical Dilemmas', 'Public Service Values', 'Probity in Governance', 'Conflict of Interest'],
    keywords: ['ethics', 'probity', 'integrity', 'moral', 'conflict of interest', 'transparency', 'whistleblowing', 'accountability']
  }
];

export function findSyllabusByKeywords(text: string): SyllabusItem[] {
  const normalized = text.toLowerCase();
  return UPSC_SYLLABUS.filter(item => {
    return item.keywords.some(kw => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      return regex.test(normalized);
    });
  });
}
