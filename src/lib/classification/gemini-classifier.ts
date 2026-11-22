// Gemini AI Integration for UPSC CSE Subject & Syllabus Classification
import { SubjectType, GSPaperType, StageType } from '../types';

export interface AIClassificationResult {
  isUPSCRelevant: boolean;
  primarySubject: SubjectType;
  secondarySubjects: SubjectType[];
  paper: GSPaperType;
  stage: StageType;
  topic: string;
  subtopic: string;
  syllabusCode: string;
  officialSyllabusPhrase: string;
  syllabusConnectionExplanation: string;
  importanceScore: number;
  importanceReason: string;
  tags: string[];
  rationale: string;
  prelimsFacts: string[];
  mainsDimensions: { dimension: string; points: string[] }[];
  classifierUsed: string;
}

const UPSC_SYSTEM_PROMPT = `
You are an expert UPSC Civil Services Examination (CSE) academic director and syllabus classifier.
Your job is to classify daily news articles with extreme precision according to the official UPSC CSE syllabus.

CRITICAL DISCIPLINE & CLASSIFICATION RULES:
1. POLITY & GOVERNANCE (GS II):
   - Any concept relating to Panchayati Raj, 73rd and 74th Constitutional Amendment Acts, Zila Panchayat (ZP), Zila Parishad, Gram Panchayat, Gram Sabha, Municipalities, Urban Local Bodies, Local Self-Government, District Administration, Devolution of Powers and Finances (Article 243) is PURELY POLITY & GOVERNANCE.
   - It is NEVER Science and Technology. Even if a local council or department uses an IT portal, computers, or mobile app, the subject is strictly Polity & Governance.
   - Also includes: Parliament, State Legislatures, Governor, Supreme Court, High Courts, Tribunals, Constitutional Bodies (ECI, CAG, Finance Commission, UPSC), Statutory/Quasi-judicial Bodies (NHRC, NGT, CBI, ED), Central & State Acts, Government Policies, and Administrative Grievances.

2. ECONOMY (GS III):
   - All banking, Reserve Bank of India (RBI), Monetary Policy Committee (MPC), Repo rate, Variable Rate Repo (VRR) auctions, Treasury Bills, G-Secs, State Government Securities, NBFC regulation, inflation, fiscal deficit, trade, agriculture subsidies, infrastructure projects, and capital markets.

3. INTERNATIONAL RELATIONS (GS II):
   - Foreign visits, bilateral summits, diplomatic agreements, regional groupings (QUAD, BRICS, G20, ASEAN, SAARC, SCO), bilateral relations with neighbors (Nepal, Bangladesh, Sri Lanka, Pakistan, China, etc.), United Nations, and global geopolitical developments.

4. ENVIRONMENT & ECOLOGY (GS III):
   - Air Quality Commission (CAQM), pollution, smog, climate change, COP treaties, wetlands (Ramsar), National Parks, Wildlife Protection Act, biodiversity, environmental clearances, and forest conservation.

5. DISASTER MANAGEMENT (GS III) / GEOGRAPHY (GS I):
   - Cyclones (e.g. Bay of Bengal / Arabian Sea depressions), earthquakes, floods, landslides, early warning systems, NDMA, NDRF, and meteorological phenomena.

6. SOCIAL JUSTICE (GS II):
   - Welfare schemes for vulnerable sections (SC/ST/OBC/Women/Children/Transgender), POCSO cases, child safety, health (Ayushman Bharat), education policies, malnutrition, and human capital development.

7. SCIENCE & TECHNOLOGY (GS III):
   - RESERVED STRICTLY for genuine scientific discoveries and technological developments: ISRO missions (Chandrayaan, Gaganyaan, Aditya-L1), space exploration, semiconductor chip design/fabs, artificial intelligence foundational research, quantum computing, biotechnology (CRISPR, gene editing), nanotechnology, nuclear physics, and indigenous defense hardware.
   - NEVER classify an administrative policy, police case, political speech, agriculture scheme, or local government affair as Science & Technology!

8. RELEVANCE FILTER:
   - If an article is purely local petty crime (without constitutional/social policy angles), celebrity gossip, box office, entertainment, or partisan political horse-racing without policy substance, mark isUPSCRelevant: false.

RETURN STRICT VALID JSON ONLY adhering to this schema:
{
  "isUPSCRelevant": true or false,
  "primarySubject": "Polity & Governance" | "History" | "Geography" | "Economy" | "Environment & Ecology" | "Science & Technology" | "International Relations" | "Internal Security" | "Social Justice" | "Society" | "Art & Culture" | "Ethics" | "Disaster Management",
  "secondarySubjects": ["Subject1", "Subject2"],
  "paper": "GS I" | "GS II" | "GS III" | "GS IV" | "Essay",
  "stage": "Prelims" | "Mains" | "Prelims & Mains",
  "topic": "Concise standard topic name",
  "subtopic": "Concise specific subtopic",
  "syllabusCode": "e.g. GS2-LOCAL-GOV or GS2-CONST-FRAMEWORK or GS3-ECON-GROWTH",
  "officialSyllabusPhrase": "Official UPSC syllabus phrase matching this topic",
  "syllabusConnectionExplanation": "1-2 sentences explaining why this topic connects to the UPSC syllabus",
  "importanceScore": 1 to 5 (integer),
  "importanceReason": "Brief human-readable reason why this is important for UPSC CSE",
  "tags": ["Tag1", "Tag2", "Tag3"],
  "rationale": "Why this specific subject and paper were chosen",
  "prelimsFacts": ["Examinable fact 1", "Constitutional Article or Law 2", "Key distinction 3"],
  "mainsDimensions": [
    { "dimension": "Constitutional & Institutional", "points": ["Point A", "Point B"] },
    { "dimension": "Socio-Economic & Administrative", "points": ["Point C", "Point D"] }
  ]
}
`;

/**
 * Classifies an article using Google's Gemini API
 */
export async function classifyWithGemini(
  title: string,
  excerpt: string,
  publisher: string,
  apiKey: string,
  modelName: string = 'gemini-1.5-flash'
): Promise<AIClassificationResult | null> {
  if (!apiKey || apiKey.trim().length === 0) {
    return null;
  }

  const userPrompt = `
Article Title: ${title}
Source/Publisher: ${publisher}
Excerpt / Content:
${excerpt}

Please classify this article according to the official UPSC CSE syllabus rules provided in your system instructions. Return ONLY valid JSON.
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000); // 18s timeout

    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }]
          }
        ],
        systemInstruction: {
          parts: [{ text: UPSC_SYSTEM_PROMPT }]
        },
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Gemini API error (HTTP ${response.status}):`, errText);
      return null;
    }

    const data = await response.json();
    const textOutput = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textOutput) return null;

    // Parse JSON
    const parsed = JSON.parse(textOutput);

    return {
      isUPSCRelevant: Boolean(parsed.isUPSCRelevant ?? true),
      primarySubject: parsed.primarySubject || 'Polity & Governance',
      secondarySubjects: Array.isArray(parsed.secondarySubjects) ? parsed.secondarySubjects : [],
      paper: parsed.paper || 'GS II',
      stage: parsed.stage || 'Prelims & Mains',
      topic: parsed.topic || 'National Policy and Governance',
      subtopic: parsed.subtopic || 'General Studies Area',
      syllabusCode: parsed.syllabusCode || 'GS2-GOV-SCHEMES',
      officialSyllabusPhrase: parsed.officialSyllabusPhrase || 'Government policies and interventions for development',
      syllabusConnectionExplanation: parsed.syllabusConnectionExplanation || 'Connects to core governance syllabus areas.',
      importanceScore: Math.min(5, Math.max(1, Number(parsed.importanceScore) || 3)),
      importanceReason: parsed.importanceReason || 'Relevant development for UPSC General Studies.',
      tags: Array.isArray(parsed.tags) ? parsed.tags : ['UPSC', 'Current Affairs'],
      rationale: parsed.rationale || 'Classified via Gemini AI based on constitutional and administrative scope.',
      prelimsFacts: Array.isArray(parsed.prelimsFacts) ? parsed.prelimsFacts : [],
      mainsDimensions: Array.isArray(parsed.mainsDimensions) ? parsed.mainsDimensions : [],
      classifierUsed: `Gemini AI (${modelName})`
    };
  } catch (error: any) {
    console.error('Gemini classification failed:', error.message || error);
    return null;
  }
}

/**
 * Validates whether a Gemini API key works by making a tiny test prompt
 */
export async function testGeminiApiKey(apiKey: string, modelName: string = 'gemini-1.5-flash'): Promise<{ valid: boolean; message: string }> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Test connection. Respond with word OK.' }] }]
      })
    });

    if (res.ok) {
      return { valid: true, message: `Successfully connected to ${modelName} via Gemini API!` };
    } else {
      const err = await res.json().catch(() => ({}));
      return { valid: false, message: err?.error?.message || `HTTP ${res.status}: Authentication failed.` };
    }
  } catch (err: any) {
    return { valid: false, message: err.message || 'Network error reaching Gemini API endpoint.' };
  }
}
