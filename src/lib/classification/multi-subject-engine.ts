// Advanced Multi-Subject Recognition, Correlation & Dynamic 9-Point Study Generation Engine
import { SubjectType, GSPaperType, StageType, SubjectCorrelation, PrelimsNotes, AnswerFramework, EssayAngle, QuickRevisionRecap } from '../types';
import { getClassifierConfig, saveClassifierConfig } from './settings';
import { listAvailableGeminiModels } from './gemini-classifier';

export interface MultiSubjectAnalysisResult {
  isUPSCRelevant: boolean;
  primarySubject: SubjectType;
  secondarySubjects: SubjectType[];
  correlatedSubjects: SubjectType[];
  papers: GSPaperType[];
  topicCorrelations: SubjectCorrelation[];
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
  rationale: string;
  quickBrief: {
    factualSummary: string;
    whatHappened: string;
    whoAffected: string;
    whereWhen: string;
    whyInEdition: string;
  };
  whyItMatters: {
    underlyingIssue: string;
    currentSignificance: string;
    reportedFactVsAnalysis: string;
    uncertaintiesAndContext: string;
  };
  prelimsNotes: PrelimsNotes;
  mainsReady: {
    gsPaper: GSPaperType;
    syllabusHeading: string;
    dimensions: { dimension: string; points: string[] }[];
    answerFramework: AnswerFramework;
    stakeholderImpacts: string[];
    practicalWayForward: string[];
  };
  essayConnection?: EssayAngle;
  quickRevision: QuickRevisionRecap;
  classifierUsed: string;
}

const MULTI_SUBJECT_GEMINI_PROMPT = `
You are a senior UPSC CSE Academic Director and Syllabus Specialist.
Your mission is to perform in-depth multi-subject correlation for current news articles and produce a complete 9-point study breakdown.

KEY UPSC CORRELATION MANDATE:
UPSC CSE questions are frequently multi-disciplinary. A single news article may correlate with multiple UPSC subjects and General Studies papers simultaneously:
- An article discussing digital governance, AI surveillance, or data protection correlates with BOTH 'Polity & Governance' (GS II - Fundamental Rights/Article 21, Data Protection Board, Regulatory Law) AND 'Science & Technology' (GS III - AI algorithms, cybersecurity, compute infrastructure).
- An article discussing Zila Panchayat administration, rural local bodies, or public welfare delivery correlates with 'Polity & Governance' (GS II - 73rd/74th Amendments, Devolution of Powers) and 'Social Justice' (GS II - Rural welfare delivery). (Zila Panchayat is PURELY Policy & Governance; it is NEVER Science & Technology).
- An article discussing bilateral border talks or historic treaties with Nepal, Bangladesh, or Sri Lanka correlates with BOTH 'International Relations' (GS II) AND 'History' (GS I).
- An article on electric vehicle subsidies or green hydrogen correlates with 'Economy' (GS III - fiscal subsidies, industrial manufacturing), 'Environment & Ecology' (GS III - decarbonization, Net Zero 2070), AND 'Science & Technology' (GS III - fuel cell electrochemistry).
- An article on caste census or demographic shifts correlates with 'Polity & Governance' (GS II - constitutional affirmative action, Articles 15/16) AND 'Society' (GS I - social stratification, caste dynamics).
- An article on civil servant conduct, judicial transparency, or police corruption correlates with 'Polity & Governance' (GS II) AND 'Ethics' (GS IV - probity in governance, conflict of interest).

INSTRUCTIONS:
1. Identify ALL UPSC subjects that are legitimately discussed or correlated (1, 2, 3, or more subjects).
2. Choose one dominant subject as 'primarySubject', and list all other connected subjects in 'correlatedSubjects'.
3. For each correlated subject, identify the connected GS Paper, specific topic, subtopic, and why it is related.
4. Synthesize the complete 9-point study template combining insights from ALL identified subjects.

RETURN STRICT VALID JSON adhering exactly to this structure:
{
  "isUPSCRelevant": true,
  "primarySubject": "Polity & Governance",
  "secondarySubjects": ["Science & Technology"],
  "correlatedSubjects": ["Polity & Governance", "Science & Technology"],
  "papers": ["GS II", "GS III"],
  "topic": "Concise main topic",
  "subtopic": "Concise subtopic",
  "stage": "Prelims & Mains",
  "paper": "GS II",
  "syllabusCodes": ["GS2-CONST-FRAMEWORK", "GS3-SCIENCE-TECH"],
  "officialSyllabusPhrase": "Official UPSC syllabus phrase covering the main dimension",
  "syllabusConnectionExplanation": "Explanation of how the article bridges the correlated subjects",
  "importanceScore": 4,
  "importanceReason": "Why this multi-subject topic is important for Prelims and Mains",
  "tags": ["Tag1", "Tag2", "Tag3"],
  "rationale": "Multi-disciplinary correlation rationale",
  "topicCorrelations": [
    {
      "subject": "Polity & Governance",
      "paper": "GS II",
      "topic": "Topic under Polity",
      "subtopic": "Subtopic under Polity",
      "syllabusCode": "GS2-LOCAL-GOV",
      "syllabusPhrase": "Official phrase",
      "whyRelated": "Detailed explanation of the Polity connection"
    },
    {
      "subject": "Science & Technology",
      "paper": "GS III",
      "topic": "Topic under S&T",
      "subtopic": "Subtopic under S&T",
      "syllabusCode": "GS3-SCIENCE-TECH",
      "syllabusPhrase": "Official phrase",
      "whyRelated": "Detailed explanation of the S&T connection"
    }
  ],
  "quickBrief": {
    "factualSummary": "Concise factual summary",
    "whatHappened": "What happened",
    "whoAffected": "Who is affected",
    "whereWhen": "Where and when",
    "whyInEdition": "Why relevant for daily edition"
  },
  "whyItMatters": {
    "underlyingIssue": "Underlying structural issue",
    "currentSignificance": "Current significance across the correlated subjects",
    "reportedFactVsAnalysis": "Fact vs editorial analysis",
    "uncertaintiesAndContext": "Context and uncertainties"
  },
  "prelimsNotes": {
    "staticConcepts": ["Concept from Subject 1", "Concept from Subject 2", "Constitutional/Legal concept"],
    "keyFacts": ["Key exam fact 1", "Key exam fact 2"],
    "institutionsOrLaws": ["Institution / Statute 1", "Institution / Statute 2"],
    "commonConfusions": ["Common exam trap or close distinction"]
  },
  "mainsReady": {
    "gsPaper": "GS II",
    "syllabusHeading": "Governance, Technology & Policy Intersections",
    "dimensions": [
      { "dimension": "Polity & Governance Dimension", "points": ["Point A", "Point B"] },
      { "dimension": "Technological & Scientific Dimension", "points": ["Point C", "Point D"] },
      { "dimension": "Socio-Economic & Federal Dimension", "points": ["Point E", "Point F"] }
    ],
    "answerFramework": {
      "introduction": "Introductory hook defining the issue across the connected papers",
      "bodyPoints": ["Body point 1", "Body point 2", "Body point 3"],
      "practicalWayForward": "Holistic way forward addressing policy, legal, and operational angles",
      "conclusion": "Forward-looking conclusion",
      "suggestedWordLimit": "250 words",
      "suggestedTime": "15 minutes"
    },
    "stakeholderImpacts": ["Impact on Citizens", "Impact on Administration", "Impact on Industry/Institutions"],
    "practicalWayForward": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
  },
  "essayConnection": {
    "broaderTheme": "Interdisciplinary Theme Title",
    "angles": ["Essay angle 1", "Essay angle 2"],
    "thesisStatement": "Philosophical and practical thesis statement",
    "dimensions": ["Ethical", "Democratic", "Technological", "Human-centric"]
  },
  "quickRevision": {
    "coreIssue": "Core takeaway",
    "staticLink": "Static textbook reference",
    "prelimsTakeaway": "Key Prelims memory hook",
    "mainsAngle": "Key Mains argument",
    "keyCaveat": "Nuance to keep in mind"
  }
}
`;

/**
 * Executes multi-subject correlation with Google Gemini API
 */
async function analyzeWithGeminiMultiSubject(
  title: string,
  excerpt: string,
  publisher: string,
  apiKey: string,
  modelName: string
): Promise<MultiSubjectAnalysisResult | null> {
  let activeModel = modelName.replace(/^models\//, '');
  const cleanKey = apiKey.trim();

  const userPrompt = `
News Headline: ${title}
Publisher/Source: ${publisher}
Article Text / Excerpt:
${excerpt}

Analyze this article, identify all correlated UPSC subjects, and generate the complete 9-point study breakdown in strict JSON format.
`;

  const makeApiCall = async (model: string, apiVersion: string = 'v1beta') => {
    const url = `https://generativelanguage.googleapis.com/${apiVersion}/models/${model}:generateContent?key=${cleanKey}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 22000);

    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: MULTI_SUBJECT_GEMINI_PROMPT }] },
        generationConfig: {
          temperature: 0.15,
          responseMimeType: 'application/json'
        }
      })
    });

    clearTimeout(timeout);
    return response;
  };

  try {
    let response = await makeApiCall(activeModel, 'v1beta');

    // If 404 model not found, auto-discover active models for this key
    if (response.status === 404 || !response.ok) {
      const available = await listAvailableGeminiModels(cleanKey);
      if (available.length > 0) {
        const preferred = available.find(m => m.includes('2.0-flash'))
          || available.find(m => m.includes('2.5-flash'))
          || available.find(m => m.includes('1.5-flash'))
          || available.find(m => m.includes('flash'))
          || available[0];
        if (preferred && preferred !== activeModel) {
          activeModel = preferred;
          saveClassifierConfig({ modelName: activeModel });
          response = await makeApiCall(activeModel, 'v1beta');
          if (!response.ok) {
            response = await makeApiCall(activeModel, 'v1');
          }
        }
      }
    }

    if (!response.ok) {
      console.error(`Gemini multi-subject error HTTP ${response.status}:`, await response.text());
      return null;
    }

    const data = await response.json();
    const outputText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!outputText) return null;

    const parsed = JSON.parse(outputText);

    // Normalize correlated subjects
    const correlatedSubjects: SubjectType[] = Array.isArray(parsed.correlatedSubjects) && parsed.correlatedSubjects.length > 0
      ? parsed.correlatedSubjects
      : [parsed.primarySubject || 'Polity & Governance'];

    const papers: GSPaperType[] = Array.isArray(parsed.papers) && parsed.papers.length > 0
      ? parsed.papers
      : [parsed.paper || 'GS II'];

    return {
      isUPSCRelevant: Boolean(parsed.isUPSCRelevant ?? true),
      primarySubject: parsed.primarySubject || correlatedSubjects[0] || 'Polity & Governance',
      secondarySubjects: Array.isArray(parsed.secondarySubjects) ? parsed.secondarySubjects : correlatedSubjects.slice(1),
      correlatedSubjects,
      papers,
      topicCorrelations: Array.isArray(parsed.topicCorrelations) ? parsed.topicCorrelations : [],
      topic: parsed.topic || 'Contemporary National & Policy Issue',
      subtopic: parsed.subtopic || 'General Studies Dimension',
      stage: parsed.stage || 'Prelims & Mains',
      paper: parsed.paper || papers[0] || 'GS II',
      syllabusCodes: Array.isArray(parsed.syllabusCodes) ? parsed.syllabusCodes : ['GS2-GOV-SCHEMES'],
      officialSyllabusPhrase: parsed.officialSyllabusPhrase || 'Government policies and interventions for development',
      syllabusConnectionExplanation: parsed.syllabusConnectionExplanation || 'Connects across multiple General Studies areas.',
      importanceScore: Math.min(5, Math.max(1, Number(parsed.importanceScore) || 3)),
      importanceReason: parsed.importanceReason || 'High cross-cutting value for UPSC CSE preparation.',
      tags: Array.isArray(parsed.tags) ? parsed.tags : ['UPSC CSE'],
      rationale: parsed.rationale || 'Inter-disciplinary correlation generated by Gemini AI.',
      quickBrief: parsed.quickBrief || {
        factualSummary: excerpt || title,
        whatHappened: title,
        whoAffected: 'Stakeholders and administration',
        whereWhen: publisher,
        whyInEdition: 'Multi-subject UPSC relevance'
      },
      whyItMatters: parsed.whyItMatters || {
        underlyingIssue: 'Structural development across policy and governance.',
        currentSignificance: 'Contemporary significance for GS answers.',
        reportedFactVsAnalysis: 'Sourced reporting verified against syllabus concepts.',
        uncertaintiesAndContext: 'Subsequent developments to follow.'
      },
      prelimsNotes: parsed.prelimsNotes || {
        staticConcepts: ['Key constitutional/statutory concepts'],
        keyFacts: ['Key factual points'],
        institutionsOrLaws: [publisher],
        commonConfusions: ['Distinguish between policy directives and statutory rules.']
      },
      mainsReady: parsed.mainsReady || {
        gsPaper: papers[0] || 'GS II',
        syllabusHeading: 'Governance & Policy Framework',
        dimensions: [],
        answerFramework: {
          introduction: `Introduce the issue and its significance across ${correlatedSubjects.join(' and ')}.`,
          bodyPoints: ['Analyze institutional aspects.', 'Examine implementation hurdles.'],
          practicalWayForward: 'Multi-stakeholder collaboration and systemic reforms.',
          conclusion: 'Balanced conclusion reflecting constitutional ethos.',
          suggestedWordLimit: '250 words',
          suggestedTime: '15 minutes'
        },
        stakeholderImpacts: ['Citizens', 'Public Administration'],
        practicalWayForward: ['Enhance administrative capacity', 'Strengthen regulatory oversight']
      },
      essayConnection: parsed.essayConnection,
      quickRevision: parsed.quickRevision || {
        coreIssue: title,
        staticLink: 'Standard General Studies Reference',
        prelimsTakeaway: `Key examinable concept under ${correlatedSubjects.join(', ')}.`,
        mainsAngle: `Cross-cutting case study for ${papers.join(' & ')}.`,
        keyCaveat: 'Keep track of subsequent notifications.'
      },
      classifierUsed: `Gemini AI (${modelName})`
    };
  } catch (err: any) {
    console.error('Gemini Multi-Subject analysis exception:', err.message || err);
    return null;
  }
}

// =======================================================================
// LOCAL SEMANTIC GRAPH & MULTI-SUBJECT CORRELATION ENGINE (FALLBACK)
// =======================================================================

interface SubjectCluster {
  subject: SubjectType;
  paper: GSPaperType;
  primaryKeywords: RegExp;
  contextKeywords: RegExp;
  negativePatterns?: RegExp;
  defaultTopic: string;
  defaultSubtopic: string;
  syllabusCode: string;
  officialPhrase: string;
  staticPointers: string[];
}

const SUBJECT_CLUSTERS: SubjectCluster[] = [
  // 1. Polity & Governance
  {
    subject: 'Polity & Governance',
    paper: 'GS II',
    primaryKeywords: /\b(zila panchayat|zila parishad|zp chairperson|zp post|panchayat|gram sabha|panchayati raj|73rd amendment|74th amendment|local self-government|municipal corporation|municipality|ward member|sarpanch|constitution|fundamental rights|article \d+|governor|supreme court|high court|collegium|ordinance|parliament|lok sabha|rajya sabha|assembly|public grievance|single helpline|administrative reforms|citizen charter|e-governance|bjp|congress|sp|bsp|election commission|cag|finance commission|inter-state)\b/i,
    contextKeywords: /\b(powers|statute|bill|act|devolution|dispute|bench|writ|justice|hearing|order|gazette|ministry|cabinet|commission|chairperson)\b/i,
    defaultTopic: 'Panchayati Raj, Constitutional Governance and Administrative Mechanisms',
    defaultSubtopic: 'Decentralized Governance, Devolution of Powers, and Institutional Functioning',
    syllabusCode: 'GS2-LOCAL-GOV',
    officialPhrase: 'Functions and responsibilities of the Union and the States, issues and challenges pertaining to federal structure, devolution of powers and finances up to local levels.',
    staticPointers: ['Standard Reference on Indian Polity: Constitutional Framework and Local Governments (Part IX & IX-A).']
  },

  // 2. Economy
  {
    subject: 'Economy',
    paper: 'GS III',
    primaryKeywords: /\b(rbi|reserve bank|monetary policy|repo rate|vrr|variable rate repo|treasury bills|government stock|g-sec|state government securities|monetary penalty|banking|nbfc|fiscal|inflation|cpi|gdp|foreign exchange management|sebi|ongc|disinvestment|msp|farmer subsidy|crops|taxation|gst)\b/i,
    contextKeywords: /\b(auction|yield|interest rate|liquidity|market|borrowing|export|import|investment|economic growth|financial sector)\b/i,
    defaultTopic: 'Macroeconomic Management, Monetary Policy, and Financial Architecture',
    defaultSubtopic: 'Reserve Bank Operations, Debt Management, and Market Liquidity',
    syllabusCode: 'GS3-ECON-GROWTH',
    officialPhrase: 'Indian Economy and issues relating to planning, mobilization of resources, growth, development and employment.',
    staticPointers: ['Foundational Reference on Indian Economy: Central Banking, Money Market & Public Debt.']
  },

  // 3. International Relations
  {
    subject: 'International Relations',
    paper: 'GS II',
    primaryKeywords: /\b(visits india|bilateral|diplomatic|nepal|balendra shah|trump|putin|xi jinping|nuclear risks|start treaty|quad|brics|g20|unsc|foreign policy|geopolitics|indo-pacific|border pact|cross-border|israel|middle east|treaty)\b/i,
    contextKeywords: /\b(summit|dialogue|ambassador|treaty|accord|regional security|foreign affairs|strategic partnership|consulate)\b/i,
    defaultTopic: 'Bilateral, Regional and Global Groupings and Strategic Partnerships',
    defaultSubtopic: 'Neighborhood Relations, Strategic Autonomy, and Global Security Dialogues',
    syllabusCode: 'GS2-IR-BILATERAL',
    officialPhrase: 'India and its neighborhood- relations; Bilateral, regional and global groupings and agreements involving India and/or affecting India\'s interests.',
    staticPointers: ['Standard Guide on International Relations: India\'s Foreign Policy and Neighborhood Diplomacy.']
  },

  // 4. Science & Technology
  {
    subject: 'Science & Technology',
    paper: 'GS III',
    // Strictly whole phrases and tech concepts, NEVER naked 'ai' or 'daily'
    primaryKeywords: /\b(isro|chandrayaan|gaganyaan|aditya-l1|semiconductor fab|quantum computer|crispr|biotechnology|bird flu vaccine|indigenous vaccine|artificial intelligence mission|gpu compute|large language model|supercomputing|defence tech|missile system|drone technology|gta vi|gaming engine|space mission)\b/i,
    contextKeywords: /\b(scientific|laboratory|indigenization|researchers|clinical trial|computing|algorithm|patent|hardware)\b/i,
    defaultTopic: 'Scientific Innovations, Indigenization of Technology and Applied Sciences',
    defaultSubtopic: 'Biomedical Innovations, Indigenous Vaccines, and Advanced Technology Platforms',
    syllabusCode: 'GS3-SCIENCE-TECH',
    officialPhrase: 'Science and Technology- developments and their applications and effects in everyday life; indigenization of technology.',
    staticPointers: ['Curriculum Modules on Science & Technology: Indigenization, Biotechnology & Emerging Technologies.']
  },

  // 5. Environment & Ecology
  {
    subject: 'Environment & Ecology',
    paper: 'GS III',
    primaryKeywords: /\b(caqm|commission for air quality|air quality index|aqi|smog|pollution control|ramsar|wetland|biodiversity|wildlife protection|wildlife sanctuary|national park|forest conservation|cop28|cop29|climate change|environmental watchdog|stubble burning|ganja cultivation|narcotics ecology)\b/i,
    contextKeywords: /\b(emissions|conservation|habitat|ecological|species|greenhouse|catchment|degradation|sustainable)\b/i,
    defaultTopic: 'Environmental Safeguards, Air Quality Management and Ecological Governance',
    defaultSubtopic: 'Pollution Abatement, Statutory Oversight Bodies, and Wetland Ecology',
    syllabusCode: 'GS3-ENV-ECOLOGY',
    officialPhrase: 'Conservation, environmental pollution and degradation, environmental impact assessment.',
    staticPointers: ['Standard Reference on Ecology & Environment: Pollution Mitigation, Environmental Acts & Conservation.']
  },

  // 6. Social Justice
  {
    subject: 'Social Justice',
    paper: 'GS II',
    primaryKeywords: /\b(pocso|child safety|protection of children|vulnerable sections|ayushman bharat|malnutrition|sc\/st welfare|disability rights|intermediate colleges|merging colleges|school education reform|poverty alleviation|teacher)\b/i,
    contextKeywords: /\b(welfare|children|students|school|pedagogy|health|hospital|empowerment|entitlement|safeguards)\b/i,
    defaultTopic: 'Welfare Architecture, Protection of Children and Educational Reforms',
    defaultSubtopic: 'POCSO Framework, Institutional Child Safety, and State Higher Education Restructuring',
    syllabusCode: 'GS2-SOC-JUSTICE',
    officialPhrase: 'Welfare schemes for vulnerable sections; Issues relating to development and management of Social Sector/Services relating to Health, Education, Human Resources.',
    staticPointers: ['Curriculum Reference on Social Justice: Vulnerable Sections, Child Rights & Human Development.']
  },

  // 7. Disaster Management
  {
    subject: 'Disaster Management',
    paper: 'GS III',
    primaryKeywords: /\b(cyclone|cyclonic circulation|bay of bengal depression|cyclone akvan|landslide|flood warning|ndrf|ndma|early warning system|storm surge)\b/i,
    contextKeywords: /\b(evacuation|meteorological|preparedness|relief|resilience|vulnerability|rescue)\b/i,
    defaultTopic: 'Disaster Risk Reduction and Cyclonic Mitigation Mechanisms',
    defaultSubtopic: 'Bay of Bengal Cyclonic Systems, Early Warning Dissemination, and NDRF Protocols',
    syllabusCode: 'GS3-DISASTER-MGMT',
    officialPhrase: 'Disaster and disaster management.',
    staticPointers: ['Standard Guide on Disaster Management: Early Warning Systems and National Disaster Architecture.']
  },

  // 8. History & Art & Culture
  {
    subject: 'History',
    paper: 'GS I',
    primaryKeywords: /\b(kargil war|freedom struggle|colonial era|post-independence|historic treaty|1950 treaty|integration of states|partition|modern history)\b/i,
    contextKeywords: /\b(historical|heritage|legacy|anniversary|struggle|movement)\b/i,
    defaultTopic: 'Post-Independence Consolidation and Strategic Historical Milestones',
    defaultSubtopic: 'Kargil Conflict, Evolution of Defense Capabilities, and Historical Diplomatic Treaties',
    syllabusCode: 'GS1-MODERN-HIST',
    officialPhrase: 'Modern Indian history from about the middle of the eighteenth century until the present- significant events, personalities, issues.',
    staticPointers: ['Standard Reference on Modern Indian History: Post-Independence Consolidation and Strategic Evolution.']
  },

  // 9. Geography
  {
    subject: 'Geography',
    paper: 'GS I',
    primaryKeywords: /\b(bay of bengal|cyclonic circulation|early fog|meteorological department|imd|ocean currents|monsoon trough|western disturbances)\b/i,
    contextKeywords: /\b(atmospheric|moisture|pressure system|climate pattern|inversion)\b/i,
    defaultTopic: 'Geophysical Phenomena, Atmospheric Inversion and Marine Meteorology',
    defaultSubtopic: 'Bay of Bengal Weather Systems, Anticyclonic Fog Formation, and Regional Microclimates',
    syllabusCode: 'GS1-GEO-PHYSICAL',
    officialPhrase: 'Important Geophysical phenomena such as earthquakes, Tsunami, Volcanic activity, cyclone etc., geographical features and their location.',
    staticPointers: ['Standard Physical Geography: Climatology, Atmospheric Pressure Belts and Tropical Weather Systems.']
  }
];

/**
 * Local Semantic Graph Engine: Detects ALL correlated subjects with concept density scoring
 */
function analyzeWithLocalSemanticGraph(
  title: string,
  excerpt: string,
  publisher: string
): MultiSubjectAnalysisResult {
  const combined = `${title} ${excerpt}`.toLowerCase();

  const matchedScores: Array<{ cluster: SubjectCluster; score: number }> = [];

  for (const cluster of SUBJECT_CLUSTERS) {
    let score = 0;

    // Check primary keywords
    const primaryMatches = combined.match(new RegExp(cluster.primaryKeywords.source, 'gi'));
    if (primaryMatches) {
      score += primaryMatches.length * 15;
    }

    // Check context keywords
    const contextMatches = combined.match(new RegExp(cluster.contextKeywords.source, 'gi'));
    if (contextMatches) {
      score += contextMatches.length * 5;
    }

    if (score >= 15) {
      matchedScores.push({ cluster, score });
    }
  }

  // Sort by score descending
  matchedScores.sort((a, b) => b.score - a.score);

  // If no cluster scored high, default to Polity & Governance
  if (matchedScores.length === 0) {
    matchedScores.push({ cluster: SUBJECT_CLUSTERS[0], score: 20 });
  }

  // Extract all correlated subjects that reached the threshold
  const correlatedSubjects: SubjectType[] = matchedScores.map(m => m.cluster.subject);
  // Deduplicate while preserving order
  const uniqueSubjects = Array.from(new Set(correlatedSubjects));

  const primaryCluster = matchedScores[0].cluster;
  const primarySubject = primaryCluster.subject;
  const secondarySubjects = uniqueSubjects.filter(s => s !== primarySubject);

  const papers: GSPaperType[] = Array.from(new Set(matchedScores.map(m => m.cluster.paper)));
  const primaryPaper = primaryCluster.paper;

  // Build topic correlations for each identified subject
  const topicCorrelations: SubjectCorrelation[] = matchedScores.map(({ cluster }) => ({
    subject: cluster.subject,
    paper: cluster.paper,
    topic: cluster.defaultTopic,
    subtopic: cluster.defaultSubtopic,
    syllabusCode: cluster.syllabusCode,
    syllabusPhrase: cluster.officialPhrase,
    whyRelated: `Directly engages concepts under ${cluster.paper} (${cluster.subject}) relating to ${cluster.defaultSubtopic}.`
  }));

  // Build multi-subject dimensions for Mains
  const dimensions = matchedScores.map(({ cluster }) => ({
    dimension: `${cluster.subject} (${cluster.paper}) Dimension`,
    points: [
      `Structural and institutional dynamics under ${cluster.defaultTopic}.`,
      `Policy execution, accountability standards, and operational guidelines under ${cluster.defaultSubtopic}.`
    ]
  }));

  // Build static concepts from each matched cluster
  const staticConcepts = matchedScores.flatMap(({ cluster }) => cluster.staticPointers);

  return {
    isUPSCRelevant: true,
    primarySubject,
    secondarySubjects,
    correlatedSubjects: uniqueSubjects,
    papers,
    topicCorrelations,
    topic: primaryCluster.defaultTopic,
    subtopic: primaryCluster.defaultSubtopic,
    stage: 'Prelims & Mains',
    paper: primaryPaper,
    syllabusCodes: matchedScores.map(m => m.cluster.syllabusCode),
    officialSyllabusPhrase: primaryCluster.officialPhrase,
    syllabusConnectionExplanation: `Multi-disciplinary issue correlating across ${uniqueSubjects.join(' and ')} (${papers.join(', ')}).`,
    importanceScore: uniqueSubjects.length > 1 ? 4 : 3,
    importanceReason: `High multi-subject intersection covering ${uniqueSubjects.join(' + ')}.`,
    tags: [...uniqueSubjects, ...papers, 'UPSC CSE', 'Current Affairs'],
    rationale: `Identified ${uniqueSubjects.length} correlated UPSC subjects via Semantic Concept Graph.`,
    quickBrief: {
      factualSummary: excerpt || title,
      whatHappened: title,
      whoAffected: 'Relevant administrative bodies, sector stakeholders, and citizen beneficiaries.',
      whereWhen: `Reported via ${publisher}.`,
      whyInEdition: `Cross-disciplinary development linking ${uniqueSubjects.join(' and ')}.`
    },
    whyItMatters: {
      underlyingIssue: `Structural development intersecting ${uniqueSubjects.join(' and ')}.`,
      currentSignificance: 'Provides contemporary empirical evidence for multi-dimensional Mains answers.',
      reportedFactVsAnalysis: `Factual reporting sourced from ${publisher}. Multi-subject mapping generated via Semantic Graph.`,
      uncertaintiesAndContext: 'Policy directives, institutional guidelines, or regulatory notifications may follow.'
    },
    prelimsNotes: {
      staticConcepts,
      keyFacts: [
        `Published by: ${publisher}.`,
        `Correlated UPSC Subjects: ${uniqueSubjects.join(', ')}.`,
        `Connected GS Papers: ${papers.join(', ')}.`
      ],
      institutionsOrLaws: [publisher, 'Relevant Regulatory / Nodal Authority'],
      commonConfusions: [
        'Nuance: Differentiate between statutory administrative rules and discretionary executive pronouncements.'
      ]
    },
    mainsReady: {
      gsPaper: primaryPaper,
      syllabusHeading: primaryCluster.officialPhrase,
      dimensions,
      answerFramework: {
        introduction: `Introduce the issue highlighting the interplay between ${uniqueSubjects.join(' and ')}.`,
        bodyPoints: [
          `Analyze the governance and institutional dimensions under ${primarySubject}.`,
          secondarySubjects.length > 0 ? `Evaluate cross-cutting dimensions under ${secondarySubjects.join(', ')}.` : 'Examine socio-economic implications.',
          'Identify implementation bottlenecks, legal ambiguities, and administrative hurdles.'
        ],
        practicalWayForward: 'Strengthen inter-departmental synergy, transparent digital monitoring, and capacity building.',
        conclusion: 'Conclude with a balanced perspective aligned with constitutional ethos and sustainable development.',
        suggestedWordLimit: '250 words',
        suggestedTime: '15 minutes'
      },
      stakeholderImpacts: ['Public Administration & Regulators', 'Citizens & Target Beneficiaries'],
      practicalWayForward: [
        'Streamline institutional coordination between relevant departments.',
        'Issue clear standard operating procedures for field-level officers.'
      ]
    },
    essayConnection: uniqueSubjects.length > 1 ? {
      broaderTheme: `${uniqueSubjects[0]} & ${uniqueSubjects[1]}: Complementary Pillars of Democratic Governance`,
      angles: [
        `The Convergence of ${uniqueSubjects[0]} and ${uniqueSubjects[1]} in Modern India`,
        'Balancing Structural Institutions with Emerging Societal Demands'
      ],
      thesisStatement: `Sustainable national progress depends on the harmonization of ${uniqueSubjects.join(' and ')}.`,
      dimensions: ['Institutional integrity', 'Social equity', 'Technological responsibility', 'Democratic accountability']
    } : undefined,
    quickRevision: {
      coreIssue: title,
      staticLink: staticConcepts[0] || 'Standard Reference Guide',
      prelimsTakeaway: `Key topic linking ${uniqueSubjects.join(' + ')}; review statutory and constitutional provisions.`,
      mainsAngle: `Use as a contemporary multi-disciplinary case study for ${papers.join(' & ')}.`,
      keyCaveat: 'Keep track of subsequent administrative notifications.'
    },
    classifierUsed: 'Advanced Multi-Subject Semantic Graph Engine'
  };
}

/**
 * Unified Multi-Subject Analyzer Dispatcher:
 * Uses Gemini AI if API key is provided; otherwise uses Advanced Local Semantic Graph.
 */
export async function analyzeArticleMultiSubject(
  title: string,
  excerpt: string,
  publisher: string
): Promise<MultiSubjectAnalysisResult> {
  const config = getClassifierConfig();

  if (config.geminiApiKey && config.geminiApiKey.trim().length > 0) {
    try {
      const geminiResult = await analyzeWithGeminiMultiSubject(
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
      console.warn('Gemini Multi-Subject call failed, using Semantic Graph fallback:', err);
    }
  }

  // Local Semantic Graph Fallback
  return analyzeWithLocalSemanticGraph(title, excerpt, publisher);
}
