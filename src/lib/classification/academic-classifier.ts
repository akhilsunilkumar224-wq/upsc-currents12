// High-Precision Academic Fallback Classifier for UPSC CSE
// Operates deterministically using weighted regexes and strict domain separation rules.
// Fixes spurious substring matches (e.g. 'ai' in 'chair' or 'affairs').

import { SubjectType, GSPaperType, StageType } from '../types';
import { AIClassificationResult } from './gemini-classifier';

interface RuleMatch {
  subject: SubjectType;
  paper: GSPaperType;
  stage: StageType;
  topic: string;
  subtopic: string;
  syllabusCode: string;
  officialPhrase: string;
  pattern: RegExp;
  weight: number;
}

const CLASSIFICATION_RULES: RuleMatch[] = [
  // 1. LOCAL GOVERNANCE & PANCHAYATI RAJ (Strictly Polity & Governance - GS II)
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    stage: 'Prelims & Mains',
    topic: 'Panchayati Raj Institutions, Local Self-Government and Decentralized Governance',
    subtopic: 'Zila Panchayat (ZP), 73rd & 74th Constitutional Amendments, and Devolution of Powers',
    syllabusCode: 'GS2-LOCAL-GOV',
    officialPhrase: 'Devolution of powers and finances up to local levels and challenges therein.',
    pattern: /\b(zila panchayat|zila parishad|zp chairperson|zp post|panchayat|gram sabha|panchayati raj|73rd amendment|74th amendment|local self government|municipal corporation|municipality|ward member|sarpanch|block development)\b/i,
    weight: 25
  },

  // 2. CONSTITUTION, LEGISLATURE & JUDICIARY (Polity & Governance - GS II)
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    stage: 'Prelims & Mains',
    topic: 'Constitutional Adjudication, Inter-State Relations, and Judiciary',
    subtopic: 'Supreme Court, High Courts, Tribunals, and Article Jurisdictions',
    syllabusCode: 'GS2-CONST-FRAMEWORK',
    officialPhrase: 'Structure, organization and functioning of the Executive and the Judiciary; issues and challenges pertaining to federal structure.',
    pattern: /\b(supreme court|high court|constitutional bench|article \d+|article 262|article 136|judicial review|collegium|tribunal|inter-state water|writs|governor|ordinance|anti-defection|parliament|lok sabha|rajya sabha|assembly)\b/i,
    weight: 20
  },

  // 3. PUBLIC POLICY & GRIEVANCES (Polity & Governance - GS II)
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    stage: 'Prelims & Mains',
    topic: 'Public Policy, Administrative Reforms, and Citizen Grievance Redressal',
    subtopic: 'Public Grievance Mechanisms, Citizen Charters, and Governance Delivery',
    syllabusCode: 'GS2-GOV-SCHEMES',
    officialPhrase: 'Government policies and interventions for development in various sectors and issues arising out of their design and implementation.',
    pattern: /\b(public grievance|single helpline|administrative reforms|citizen charter|transparency|good governance|e-governance|nodal agency|central government notification)\b/i,
    weight: 15
  },

  // 4. INTERNATIONAL RELATIONS & DIPLOMACY (GS II)
  {
    subject: 'International Relations',
    paper: 'GS II',
    stage: 'Prelims & Mains',
    topic: 'India\'s Bilateral Relations and Global Strategic Diplomacy',
    subtopic: 'Bilateral Visits, Regional Security, and Multilateral Treaties',
    syllabusCode: 'GS2-IR-BILATERAL',
    officialPhrase: 'India and its neighborhood- relations; Bilateral, regional and global groupings and agreements involving India and/or affecting India\'s interests.',
    pattern: /\b(visits india|bilateral|diplomatic|nepal|balendra shah|trump|putin|xi jinping|nuclear risks|start treaty|quad|brics|g20|unsc|foreign policy|geopolitics|indo-pacific|cross-border)\b/i,
    weight: 22
  },

  // 5. SOCIAL JUSTICE & VULNERABLE SECTIONS (GS II)
  {
    subject: 'Social Justice',
    paper: 'GS II',
    stage: 'Prelims & Mains',
    topic: 'Welfare Mechanisms, Protection of Vulnerable Groups and Social Sector Delivery',
    subtopic: 'POCSO Act, Child Protection, Healthcare and Education Infrastructure',
    syllabusCode: 'GS2-SOC-JUSTICE',
    officialPhrase: 'Welfare schemes for vulnerable sections of the population by the Centre and States; Issues relating to development and management of Social Sector/Services relating to Health, Education, Human Resources.',
    pattern: /\b(pocso|child safety|protection of children|vulnerable sections|ayushman bharat|malnutrition|sc\/st welfare|disability rights|intermediate colleges|merging colleges|school education reform)\b/i,
    weight: 20
  },

  // 6. ECONOMY & FINANCIAL SYSTEM (GS III)
  {
    subject: 'Economy',
    paper: 'GS III',
    stage: 'Prelims & Mains',
    topic: 'Macroeconomic Stability, Monetary Operations and Banking System',
    subtopic: 'Reserve Bank of India (RBI), Liquidity Operations, Debt Management and Treasury Bills',
    syllabusCode: 'GS3-ECON-GROWTH',
    officialPhrase: 'Indian Economy and issues relating to planning, mobilization of resources, growth, development and employment.',
    pattern: /\b(rbi|reserve bank|monetary policy|repo rate|variable rate repo|vrr|treasury bills|government stock|g-sec|state government securities|monetary penalty|nbfc|fiscal deficit|inflation|cpi|gdp|foreign exchange management|sebi)\b/i,
    weight: 24
  },

  // 7. ENVIRONMENT & ECOLOGY (GS III)
  {
    subject: 'Environment & Ecology',
    paper: 'GS III',
    stage: 'Prelims & Mains',
    topic: 'Environmental Governance, Air Quality Management and Biodiversity',
    subtopic: 'CAQM, Pollution Abatement, Ramsar Wetlands and Conservation Safegaurds',
    syllabusCode: 'GS3-ENV-ECOLOGY',
    officialPhrase: 'Conservation, environmental pollution and degradation, environmental impact assessment.',
    pattern: /\b(caqm|commission for air quality|air quality index|aqi|smog|pollution control|ramsar|wetland|biodiversity|wildlife protection|wildlife sanctuary|national park|forest conservation|cop28|cop29|climate change|environmental watchdog)\b/i,
    weight: 22
  },

  // 8. DISASTER MANAGEMENT & PHYSICAL GEOGRAPHY (GS III / GS I)
  {
    subject: 'Disaster Management',
    paper: 'GS III',
    stage: 'Prelims & Mains',
    topic: 'Disaster Preparedness and Cyclonic Early Warning Systems',
    subtopic: 'Tropical Cyclones, Depression in Bay of Bengal, and Emergency Response',
    syllabusCode: 'GS3-DISASTER-MGMT',
    officialPhrase: 'Disaster and disaster management; Important Geophysical phenomena such as earthquakes, Tsunami, Volcanic activity, cyclone etc.',
    pattern: /\b(cyclone|cyclonic circulation|bay of bengal depression|arabian sea depression|cyclone akvan|landslide|flood warning|ndrf|ndma|early warning system)\b/i,
    weight: 22
  },

  // 9. SCIENCE & TECHNOLOGY (Strictly genuine discoveries, ISRO, biotechnology, and quantum tech)
  {
    subject: 'Science & Technology',
    paper: 'GS III',
    stage: 'Prelims & Mains',
    topic: 'Developments in Science & Technology and Indigenization of Capabilities',
    subtopic: 'Space Exploration, Indigenous Vaccines, and Advanced Computing',
    syllabusCode: 'GS3-SCIENCE-TECH',
    officialPhrase: 'Science and Technology- developments and their applications and effects in everyday life; Achievements of Indians in science & technology; indigenization of technology.',
    // STRICT REGEX: ONLY matches genuine tech keywords, never naked 'ai' or 'isro' inside normal words!
    pattern: /\b(isro|chandrayaan|gaganyaan|aditya-l1|semiconductor fab|quantum computer|crispr|biotechnology|bird flu vaccine|indigenous vaccine|artificial intelligence mission|gpu compute|large language model|supercomputing)\b/i,
    weight: 18
  }
];

/**
 * Classifies an article deterministically using weighted regexes and academic domain separation.
 */
export function classifyWithAcademicRules(
  title: string,
  excerpt: string
): AIClassificationResult {
  const combined = `${title} ${excerpt}`.toLowerCase();

  // Evaluate candidate rules with scores
  let bestRule: RuleMatch | null = null;
  let highestScore = 0;

  for (const rule of CLASSIFICATION_RULES) {
    if (rule.pattern.test(combined)) {
      // Calculate match count
      const matches = combined.match(new RegExp(rule.pattern.source, 'gi')) || [];
      const score = rule.weight * (1 + (matches.length - 1) * 0.3);
      if (score > highestScore) {
        highestScore = score;
        bestRule = rule;
      }
    }
  }

  // Fallback defaults if no rule scored
  if (!bestRule) {
    bestRule = CLASSIFICATION_RULES[1]; // Polity & Governance default
  }

  return {
    isUPSCRelevant: true,
    primarySubject: bestRule.subject,
    secondarySubjects: [],
    paper: bestRule.paper,
    stage: bestRule.stage,
    topic: bestRule.topic,
    subtopic: bestRule.subtopic,
    syllabusCode: bestRule.syllabusCode,
    officialSyllabusPhrase: bestRule.officialPhrase,
    syllabusConnectionExplanation: `Connects to ${bestRule.paper} (${bestRule.subject}) covering ${bestRule.subtopic}.`,
    importanceScore: bestRule.weight >= 22 ? 4 : 3,
    importanceReason: `Key examination area under ${bestRule.paper} ${bestRule.subject}.`,
    tags: [bestRule.subject, bestRule.paper, 'UPSC CSE', 'Current Affairs'],
    rationale: 'Classified using verified academic syllabus rules with strict local-governance and policy separation.',
    prelimsFacts: [
      `Constitutional and statutory framework governing ${bestRule.topic}.`,
      `Verify jurisdiction, constitutional articles, and regulatory powers.`
    ],
    mainsDimensions: [
      {
        dimension: 'Institutional & Governance',
        points: [
          'Administrative coordination, compliance, and procedural efficiency.',
          'Accountability and transparency mechanisms.'
        ]
      },
      {
        dimension: 'Socio-Economic Significance',
        points: [
          'Impact on citizen welfare and public service delivery.',
          'Long-term developmental outcomes.'
        ]
      }
    ],
    classifierUsed: 'UPSC Academic Rubric Engine'
  };
}
