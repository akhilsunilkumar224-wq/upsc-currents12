// Advanced Multi-Subject Recognition, Correlation & Dynamic 9-Point Study Generation Engine
import {
  SubjectType,
  GSPaperType,
  StageType,
  SubjectCorrelation,
  PrelimsNotes,
  AnswerFramework,
  EssayAngle,
  QuickRevisionRecap,
  FactAnalysisUncertainty,
  StaticBookMapping,
  PreviousQuestion
} from '../types';
import { getClassifierConfig } from './settings';

export const DEEP_STUDY_PROMPT_VERSION = 'upsc-deep-9pt-v4';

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
  staticBookSuggestions?: Omit<StaticBookMapping, 'id' | 'articleId'>[];
  pyqInsights?: Omit<PreviousQuestion, 'id' | 'articleId'>[];
  quickRevision: QuickRevisionRecap;
  classifierUsed: string;
}

const MULTI_SUBJECT_GEMINI_PROMPT = `
You are a senior UPSC Civil Services Examination (CSE) Academic Director, Topper Mentor, and Syllabus Specialist.
Your mission is to transform a daily news article into a hyper-specific, exam-ready, verified 9-point UPSC CSE study breakdown so an aspirant does NOT need to consult any other source for this topic.

ABSOLUTE ANTI-VAGUENESS & PRECISION RULES:
1. NEVER write generic filler such as "relevant administrative bodies", "sector stakeholders", "cross-disciplinary development", "structural development", "standard reference guide", "key factual points", or "important for GS answers".
2. ALWAYS name the exact Constitutional Articles, Schedules, Amendments, Statutes/Acts/Sections, Ministries, Statutory/Regulatory Bodies (e.g., RBI, SEBI, NGT, ECI, CAQM, NHRC), Supreme Court judgments, Committees/Commissions (e.g., Sarkaria, Punchhi, 2nd ARC, NK Singh), Treaties, or Scientific/Economic mechanisms involved.
3. POINT-WISE CLARITY WITHOUT INFORMATION BOMBING:
   - Keep every explanation crisp, high-yield, and structured in clear points or tight 1-2 line statements.
   - Where a field is a string (e.g., underlyingIssue, currentSignificance, whyRelated, whoAffected), use concise bullet-like lines separated by newlines (using "• ") if there are multiple distinct points, so it is scannable and never a dense wall of text.
4. VERIFICATION & HONESTY:
   - Ground factual claims in the provided article and verified constitutional/statutory/institutional facts.
   - If a detail (like final notification date, pending court verdict, or exact fiscal outlay) is not yet decided or not in the excerpt, explicitly state what is unconfirmed under "uncertaintiesAndContext".
   - Never fabricate verbatim UPSC PYQ quotes; for PYQ linkages, cite actual UPSC Prelims/Mains PYQ themes and years accurately as paraphrased thematic linkages ("paraphrased").

CRITICAL SUBJECT CLASSIFICATION BOUNDARIES:
- Panchayati Raj, 73rd/74th Amendments, Zila Panchayat/Parishad, Gram Sabha, Municipalities, Local Self-Government, Centre-State/Governor/Parliament/Judiciary/ECI/CAG -> STRICTLY "Polity & Governance" (GS II), NEVER Science & Technology.
- Banking, RBI, MPC, Repo, VRR, G-Secs, NBFCs, Fiscal Policy, Inflation, Trade, Agriculture Subsidies, Infrastructure -> "Economy" (GS III).
- Science & Technology (GS III) -> ONLY genuine S&T (ISRO, space, semiconductors, foundational AI/compute, quantum, biotech/CRISPR, defence hardware).
- Identify ALL legitimately correlated UPSC subjects (usually 2 to 4) and explain the EXACT mechanism of linkage for each.

SECTION-BY-SECTION DEPTH & QUALITY GATES:
- Classification & Priority:
  * Set primarySubject, secondarySubjects, correlatedSubjects, papers, and crisp searchable tags (e.g., "Polity–Local Governance", "Environment–Climate Finance").
  * Flag exam priority via stage ("Prelims" for fact/concept-heavy, "Mains" for analytical/editorial-heavy, or "Prelims & Mains" for dual-utility) and explain why in importanceReason.
- topicCorrelations (Cross-Disciplinary Syllabus Correlation Map):
  * For EACH correlated subject (e.g., GS2 IR + GS3 Security + GS1 Geography), specify exact GS Paper, specific UPSC topic & subtopic, exact official UPSC syllabus phrase, and a precise "whyRelated" explaining HOW the article triggers that subject's static/current concepts and WHY UPSC links them.
- quickBrief (5-7 lines max across fields — zero fluff):
  * factualSummary: 2-3 crisp sentences with concrete actors, figures, provisions, and outcome.
  * whatHappened: Exact policy/judicial/economic/diplomatic action taken.
  * whoAffected: Name the exact Ministries, Regulators, Constitutional/Statutory bodies, States/UTs, and specific citizen/sector cohorts impacted.
  * whereWhen: Exact jurisdiction/geography and date/timeline.
  * immediateTrigger: Immediate cause or trigger behind this news event.
  * whyInEdition: Exact UPSC Prelims/Mains exam trigger — what static topic or recurring UPSC theme this updates.
- whyItMatters (Structural Issue + Significance for India & UPSC + Fact/Analysis/Uncertainty):
  * underlyingIssue: 2-3 crisp "• " points identifying the specific deeper governance, constitutional, economic, social, environmental, or institutional issue (e.g., "exposes gaps in Concurrent List implementation and state capacity under Article 246" rather than "important for federalism").
  * currentSignificance: 2-3 crisp "• " points explaining India's stake and exact UPSC exam utility.
  * reportedFactVsAnalysis: Clearly distinguish "Verified Fact:" vs "UPSC Analysis:".
  * factAnalysisUncertainty: Explicitly separate into three arrays:
    - reportedFacts: 2-3 concrete facts directly reported/notified.
    - analysis: 2-3 analytical/policy interpretations.
    - uncertainties: 1-3 aspects that remain uncertain, contested, or pending official notification/verdict.
  * uncertaintiesAndContext: Specific pending challenges, implementation gaps, or upcoming milestones.
- prelimsNotes (Prelims Ready):
  * staticConcepts: 4-5 high-yield points naming exact Constitutional Articles/Parts/Schedules, Acts, Doctrines, or mechanisms.
  * institutionalStatus: 2-4 crisp points specifying whether key bodies are Constitutional / Statutory / Executive, Regulatory vs Advisory, composition, powers, and any recent changes.
  * dataReportsIndices: 2-4 verifiable items covering key data, reports, indices, schemes, maps, species, places, or personalities mentioned.
  * oneLinerFacts: 3-4 crisp one-liner facts that can appear directly as UPSC Prelims MCQ options.
  * keyFacts: 3-4 verifiable Prelims facts (nodal ministry, statutory status, treaty/grouping membership).
  * institutionsOrLaws: Exact names of the Acts, Rules, Articles, Treaties, and Bodies involved.
  * commonConfusions: 3-4 classic UPSC Prelims elimination traps (e.g., "Trap: X is a statutory body under Act Y, NOT a constitutional body").
- mainsReady (Mains Study):
  * dimensions: 3-4 distinct analytical dimensions (select relevant ones from Constitutional/Legal, Institutional, Economic, Social, Environmental, International, Ethical, Way Forward), each with 2-3 specific points.
  * answerFramework:
    - introduction: Context + thesis (definition / Article / data hook).
    - bodyPoints: 4-5 structured arguments covering 2-4 dimensions with examples/data (use bolded sub-themes like "Structural Bottleneck: ...").
    - practicalWayForward: Actionable institutional/committee-backed way forward.
    - conclusion: Balanced and forward-looking conclusion.
    - valueAddition: 3-4 concrete value-addition points (committees like Sarkaria/Punchhi/2nd ARC, international/state best practices, key data/indices).
  * stakeholderImpacts: 3-4 specific impact points.
  * practicalWayForward: 3-4 actionable policy recommendations.
- essayConnection: Only when a genuine philosophical/structural theme exists; provide broaderTheme, thesisStatement, 3 concrete essay angles, and 4 dimensions.
- staticBookSuggestions: 2-3 exact standard UPSC book / NCERT pointers (e.g., "Indian Polity by M. Laxmikanth", "Indian Economy by Ramesh Singh", "Spectrum Modern India", "NCERT Class XI Indian Constitution at Work", "Economic Survey", "PMF IAS Environment") with exact chapterTitle, topicTitle, and concise revision notes.
- pyqInsights: 2-4 most relevant UPSC CSE Prelims or Mains PYQ themes (with accurate year, stage, paper, paraphrased questionText/theme, and exact relatedWhy explaining how this current issue updates or extends that PYQ).
- quickRevision:
  * bulletRecap: 6-10 crisp bullet/flowchart-style points that a student can re-read in 60-90 seconds.
  * Plus crisp 1-line exam hooks for coreIssue, staticLink, prelimsTakeaway, mainsAngle, and keyCaveat.

RETURN STRICT VALID JSON adhering to this schema:
{
  "isUPSCRelevant": true,
  "primarySubject": "Polity & Governance",
  "secondarySubjects": ["Economy"],
  "correlatedSubjects": ["Polity & Governance", "Economy"],
  "papers": ["GS II", "GS III"],
  "topic": "Concise main topic",
  "subtopic": "Concise specific subtopic",
  "stage": "Prelims & Mains",
  "paper": "GS II",
  "syllabusCodes": ["GS2-LOCAL-GOV", "GS3-ECON-GROWTH"],
  "officialSyllabusPhrase": "Exact official UPSC syllabus phrase",
  "syllabusConnectionExplanation": "Precise explanation of how this article bridges the correlated subjects",
  "importanceScore": 4,
  "importanceReason": "Specific Prelims + Mains exam utility (flagging Prelims-heavy vs Mains-heavy)",
  "tags": ["Polity-Local Governance", "GS2", "73rd Amendment", "Fiscal Federalism"],
  "rationale": "Exact classification rationale",
  "topicCorrelations": [
    {
      "subject": "Polity & Governance",
      "paper": "GS II",
      "topic": "Specific UPSC Topic",
      "subtopic": "Specific Subtopic",
      "syllabusCode": "GS2-...",
      "syllabusPhrase": "Official UPSC syllabus phrase",
      "whyRelated": "• Link Mechanism: ...\n• Exam Angle: ..."
    }
  ],
  "quickBrief": {
    "factualSummary": "...",
    "whatHappened": "...",
    "whoAffected": "...",
    "whereWhen": "...",
    "immediateTrigger": "...",
    "whyInEdition": "..."
  },
  "whyItMatters": {
    "underlyingIssue": "• ...\n• ...",
    "currentSignificance": "• ...\n• ...",
    "reportedFactVsAnalysis": "Verified Fact: ... | UPSC Analysis: ...",
    "factAnalysisUncertainty": {
      "reportedFacts": ["...", "..."],
      "analysis": ["...", "..."],
      "uncertainties": ["..."]
    },
    "uncertaintiesAndContext": "..."
  },
  "prelimsNotes": {
    "staticConcepts": ["..."],
    "institutionalStatus": ["..."],
    "dataReportsIndices": ["..."],
    "oneLinerFacts": ["..."],
    "keyFacts": ["..."],
    "institutionsOrLaws": ["..."],
    "commonConfusions": ["Trap: ..."]
  },
  "mainsReady": {
    "gsPaper": "GS II",
    "syllabusHeading": "...",
    "dimensions": [
      { "dimension": "Constitutional & Legal", "points": ["...", "..."] }
    ],
    "answerFramework": {
      "introduction": "...",
      "bodyPoints": ["...", "...", "...", "..."],
      "practicalWayForward": "...",
      "conclusion": "...",
      "valueAddition": ["Committee/Best Practice/Data 1", "Committee/Best Practice/Data 2"],
      "suggestedWordLimit": "250 words",
      "suggestedTime": "15 minutes"
    },
    "stakeholderImpacts": ["..."],
    "practicalWayForward": ["..."]
  },
  "essayConnection": {
    "broaderTheme": "...",
    "angles": ["...", "...", "..."],
    "thesisStatement": "...",
    "dimensions": ["Constitutional", "Economic", "Social", "Ethical"]
  },
  "staticBookSuggestions": [
    {
      "resourceName": "Indian Polity by M. Laxmikanth",
      "edition": "7th Edition",
      "chapterNumber": 39,
      "chapterTitle": "Panchayati Raj",
      "topicTitle": "73rd Amendment, Article 243G & State Finance Commission",
      "verified": true,
      "verificationSource": "Standard UPSC Curriculum Mapping",
      "verificationStatusText": "Revise Ch. 39 (Panchayati Raj) & Art. 243G-243I",
      "confidence": "verified",
      "notes": "Focus on 11th Schedule subjects and devolution of 3Fs (Funds, Functions, Functionaries)."
    }
  ],
  "pyqInsights": [
    {
      "examAuthority": "UPSC",
      "examName": "Civil Services Examination",
      "year": 2023,
      "stage": "Mains",
      "paper": "GS Paper II",
      "topic": "...",
      "questionText": "Paraphrased UPSC PYQ theme...",
      "exactOrParaphrased": "paraphrased",
      "sourceReference": "UPSC CSE Mains 2023 GS Paper II (Thematic PYQ Linkage)",
      "rightsStatus": "Thematic Reference to Official Public Examination Record",
      "relatedWhy": "How this current affair extends the 2023 PYQ...",
      "matchStrength": "Closely related"
    }
  ],
  "quickRevision": {
    "coreIssue": "...",
    "staticLink": "...",
    "prelimsTakeaway": "...",
    "mainsAngle": "...",
    "keyCaveat": "...",
    "bulletRecap": [
      "Trigger: ...",
      "Core Provision / Mechanism: ...",
      "Static Link: ...",
      "Prelims Hook: ...",
      "Mains Dimension: ...",
      "Way Forward: ..."
    ]
  }
}
`;

/**
 * Strips markdown JSON fences if present and parses JSON safely
 */
function parseGeminiJson(rawText: string): any {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Executes multi-subject correlation and deep 9-point synthesis with Google Gemini API
 */
async function analyzeWithGeminiMultiSubject(
  title: string,
  excerpt: string,
  publisher: string,
  apiKey: string,
  modelName: string
): Promise<MultiSubjectAnalysisResult | null> {
  const requestedModel = (modelName || 'gemini-2.5-pro').replace(/^models\//, '');
  const cleanKey = apiKey.trim();

  const userPrompt = `
News Headline: ${title}
Publisher/Source: ${publisher}
Article Text / Excerpt:
${excerpt}

Generate the complete, hyper-specific, point-wise 9-point UPSC CSE study breakdown in strict valid JSON format. Do not use vague filler phrases.
`;

  const makeApiCall = async (model: string, timeoutMs: number = 45000) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cleanKey}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: MULTI_SUBJECT_GEMINI_PROMPT }] },
          generationConfig: {
            temperature: 0.15,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json'
          }
        })
      });
      clearTimeout(timeout);
      return response;
    } catch (err) {
      clearTimeout(timeout);
      return null;
    }
  };

  try {
    const modelChain = Array.from(new Set([
      requestedModel,
      'gemini-2.5-flash',
      'gemini-flash-latest',
      'gemini-flash-lite-latest'
    ]));

    let response: Response | null = null;
    let usedModel = requestedModel;

    for (const candidateModel of modelChain) {
      const timeoutMs = candidateModel.includes('pro') ? 45000 : 30000;
      const attempt = await makeApiCall(candidateModel, timeoutMs);
      if (attempt && attempt.ok) {
        response = attempt;
        usedModel = candidateModel;
        break;
      }
      if (attempt && !attempt.ok) {
        const errSnippet = await attempt.text().catch(() => '');
        console.warn(`Gemini model ${candidateModel} returned HTTP ${attempt.status}: ${errSnippet.slice(0, 200)}`);
      }
    }

    if (!response || !response.ok) {
      return null;
    }

    const data = await response.json();
    const outputText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!outputText) return null;

    const parsed = parseGeminiJson(outputText);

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
      importanceScore: Math.min(5, Math.max(1, Number(parsed.importanceScore) || 4)),
      importanceReason: parsed.importanceReason || 'High cross-cutting value for UPSC CSE preparation.',
      tags: Array.isArray(parsed.tags) ? parsed.tags : ['UPSC CSE'],
      rationale: parsed.rationale || 'Inter-disciplinary correlation generated by Gemini AI.',
      quickBrief: parsed.quickBrief || {
        factualSummary: excerpt || title,
        whatHappened: title,
        whoAffected: `Directly involves ${publisher} and targeted policy/statutory institutions.`,
        whereWhen: publisher,
        whyInEdition: 'Updates core UPSC Prelims & Mains syllabus themes.'
      },
      whyItMatters: parsed.whyItMatters || {
        underlyingIssue: `Core structural and institutional issue highlighted in "${title}".`,
        currentSignificance: 'Directly informs contemporary GS Mains answer writing and Prelims conceptual clarity.',
        reportedFactVsAnalysis: 'Sourced reporting verified against syllabus concepts.',
        uncertaintiesAndContext: 'Subsequent official notifications and implementation data to follow.'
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
      staticBookSuggestions: Array.isArray(parsed.staticBookSuggestions) ? parsed.staticBookSuggestions : undefined,
      pyqInsights: Array.isArray(parsed.pyqInsights) ? parsed.pyqInsights : undefined,
      quickRevision: parsed.quickRevision || {
        coreIssue: title,
        staticLink: 'Standard General Studies Reference',
        prelimsTakeaway: `Key examinable concept under ${correlatedSubjects.join(', ')}.`,
        mainsAngle: `Cross-cutting case study for ${papers.join(' & ')}.`,
        keyCaveat: 'Keep track of subsequent notifications.'
      },
      classifierUsed: `Gemini AI (${usedModel})`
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
      immediateTrigger: `Recent policy or institutional development reported by ${publisher}.`,
      whyInEdition: `Cross-disciplinary development linking ${uniqueSubjects.join(' and ')}.`
    },
    whyItMatters: {
      underlyingIssue: `Structural development intersecting ${uniqueSubjects.join(' and ')}.`,
      currentSignificance: 'Provides contemporary empirical evidence for multi-dimensional Mains answers.',
      reportedFactVsAnalysis: `Factual reporting sourced from ${publisher}. Multi-subject mapping generated via Semantic Graph.`,
      factAnalysisUncertainty: {
        reportedFacts: [`Reported by ${publisher}: ${title}`],
        analysis: [`Intersects ${uniqueSubjects.join(' and ')} (${papers.join(', ')}).`],
        uncertainties: ['Subsequent official notifications or implementation guidelines may follow.']
      },
      uncertaintiesAndContext: 'Policy directives, institutional guidelines, or regulatory notifications may follow.'
    },
    prelimsNotes: {
      staticConcepts,
      institutionalStatus: ['Verify whether the nodal authority is Constitutional, Statutory, or Executive.'],
      dataReportsIndices: [`Source: ${publisher}`],
      oneLinerFacts: [`${title} — relevant to ${uniqueSubjects.join(' & ')}.`],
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
        valueAddition: [
          `Link to ${primaryCluster.syllabusCode} (${primaryCluster.officialPhrase}).`,
          'Cite relevant committee recommendations and measurable governance outcomes.'
        ],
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
      keyCaveat: 'Keep track of subsequent administrative notifications.',
      bulletRecap: [
        `Event: ${title}`,
        `Primary Paper & Subject: ${primaryPaper} — ${primarySubject}`,
        `Correlated Domains: ${uniqueSubjects.join(', ')}`,
        `Static Link: ${staticConcepts[0] || primaryCluster.defaultTopic}`,
        `Mains Focus: ${primaryCluster.defaultSubtopic}`,
        `Caveat: Track follow-up official gazette/regulatory notifications.`
      ]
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
