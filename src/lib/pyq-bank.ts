// Curated Question Bank for UPSC CSE and State PSCs
// AUDIT NOTICE: Entries in a local file must NOT be treated as verified merely by naming.
// Only records checked against official examination PDFs/keys may hold verificationStatus: 'verified'.
// Unchecked legacy entries are downgraded to 'needs_review' and excluded from default verified results.

import { PYQRecord } from './types';

export const PYQ_BANK_VERSION = 'pyq-bank-v1.0.0-audited';

export const QUESTION_BANK_RECORDS: PYQRecord[] = [
  // --- Legacy UPSC CSE Prelims records (pending PDF verification) ---
  {
    id: 'pyq-upsc-pre-2023-q47',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2023,
    stage: 'Prelims',
    paper: 'General Studies Paper I',
    questionNumber: 47,
    topic: 'Finance Commission and Fiscal Devolution',
    questionText: 'Statements regarding the Finance Commission of India: constitutional/quasi-judicial status under Article 280 and advisory nature of its recommendations.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Prelims 2023 GS Paper 1, Q47 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Addresses constitutional status (Article 280) and advisory nature of the Finance Commission.',
    matchStrength: 'Direct',
    syllabusCode: 'GS2-CONST-BODIES',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Migrated from legacy hardcoded bank. Verify question number, exact wording, and answer key against official UPSC 2023 Prelims GS-I PDF before marking verified.'
  },
  {
    id: 'pyq-upsc-pre-2022-q15',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2022,
    stage: 'Prelims',
    paper: 'General Studies Paper I',
    questionNumber: 15,
    topic: 'Monetary Policy Committee (MPC)',
    questionText: 'Statements regarding Monetary Policy Committee (MPC): mandate to decide benchmark interest rates, composition/reconstitution, and chairmanship.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Prelims 2022 GS Paper 1, Q15 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Addresses structural composition and chairmanship of the Monetary Policy Committee under the RBI Act.',
    matchStrength: 'Direct',
    syllabusCode: 'GS3-ECON-GROWTH',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Migrated from legacy hardcoded bank. Verify question number and exact statements against official UPSC 2022 Prelims GS-I PDF before marking verified.'
  },
  {
    id: 'pyq-upsc-pre-2021-q29',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2021,
    stage: 'Prelims',
    paper: 'General Studies Paper I',
    questionNumber: 29,
    topic: 'Right to Equality / Untouchability (LEGACY MISMATCH)',
    questionText: 'Which category of Fundamental Rights incorporates protection against untouchability as a form of discrimination?',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record had ambiguous year "2020/2021" — requires verification',
    rightsStatus: 'Disputed Metadata — Held in Review Queue',
    relatedWhy: 'Tests Right to Equality (Articles 14–18).',
    matchStrength: 'Closely related',
    syllabusCode: 'GS2-CONST-FRAMEWORK',
    verificationStatus: 'needs_review',
    provenanceNotes: 'AUDIT DEFECT: Legacy entry had topic "Right to Privacy and Article 21" while question text asked about untouchability, and sourceReference stated "2020/2021". Held for manual check against official UPSC paper PDF.'
  },
  {
    id: 'pyq-upsc-pre-2023-q88',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2023,
    stage: 'Prelims',
    paper: 'General Studies Paper I',
    questionNumber: 88,
    topic: 'Biodiversity & Wildlife Protection Act',
    questionText: 'Schedule of the Wildlife (Protection) Act, 1972 regarding vermin animals after amendments.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Prelims 2023 GS Paper 1 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Covers legislative rationalization of wildlife conservation schedules under the WPA Amendment.',
    matchStrength: 'Direct',
    syllabusCode: 'GS3-ENV-ECOLOGY',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Migrated from legacy hardcoded bank. Verify year (WPA amendment was asked in 2020 as well) and question number against official PDF.'
  },
  {
    id: 'pyq-upsc-pre-2022-q54',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2022,
    stage: 'Prelims',
    paper: 'General Studies Paper I',
    questionNumber: 54,
    topic: 'Green Hydrogen and Renewable Transition',
    questionText: 'Statements regarding applications of green hydrogen: direct fuel in internal combustion, blending with natural gas, and use in fuel cells.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Prelims 2022 GS Paper 1, Q54 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Examines technological applications of green hydrogen as an energy carrier.',
    matchStrength: 'Direct',
    syllabusCode: 'GS3-SCIENCE-TECH',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Migrated from legacy hardcoded bank. Verify year (green hydrogen question also appeared in 2023) and question number against official PDF.'
  },

  // --- Legacy UPSC CSE Mains records (pending PDF verification) ---
  {
    id: 'pyq-upsc-main-2023-gs2-q3',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2023,
    stage: 'Mains',
    paper: 'GS Paper II',
    questionNumber: 3,
    topic: 'Governor\'s Role and Federal Tensions',
    questionText: 'Constitutional role and discretionary powers of the Governor in the context of friction with elected state executives.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Mains 2023 GS Paper 2, Q3 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Addresses the constitutional balance between gubernatorial discretion and elected legislative accountability.',
    matchStrength: 'Direct',
    syllabusCode: 'GS2-FEDERAL-RELATIONS',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Verify exact paper year and question number against official UPSC Mains PDF.'
  },
  {
    id: 'pyq-upsc-main-2023-gs3-q8',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2023,
    stage: 'Mains',
    paper: 'GS Paper III',
    questionNumber: 8,
    topic: 'Artificial Intelligence and Governance',
    questionText: 'Socio-economic implications of rapid adoption of generative artificial intelligence in India and key regulatory challenges.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Mains 2023 GS Paper 3, Q8 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Explores AI policy, data protection, labour displacement, and governance challenges.',
    matchStrength: 'Direct',
    syllabusCode: 'GS3-SCIENCE-TECH',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Verify whether this exact theme appeared in UPSC Mains 2023 GS-III Q8 using the official UPSC question paper PDF.'
  },
  {
    id: 'pyq-upsc-main-2022-gs2-q14',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2022,
    stage: 'Mains',
    paper: 'GS Paper II',
    questionNumber: 14,
    topic: 'Judicial Accountability and Collegium',
    questionText: 'Procedures involved in judicial appointments in India and reforms balancing judicial independence with democratic accountability.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Mains 2022 GS Paper 2, Q14 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Relates to judicial appointment processes and transparency in constitutional courts.',
    matchStrength: 'Direct',
    syllabusCode: 'GS2-JUDICIARY',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Verify exact paper year and question number against official UPSC Mains PDF.'
  },
  {
    id: 'pyq-upsc-main-2022-gs3-q17',
    examAuthority: 'UPSC',
    examName: 'Civil Services Examination',
    year: 2022,
    stage: 'Mains',
    paper: 'GS Paper III',
    questionNumber: 17,
    topic: 'Climate Finance and COP Commitments',
    questionText: 'India\'s achievements and challenges in meeting Nationally Determined Contributions (NDCs) under the Paris Climate Agreement.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPSC CSE Mains 2022 GS Paper 3, Q17 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official Source Verification',
    relatedWhy: 'Focuses on India\'s climate transition, renewable energy targets, and climate finance.',
    matchStrength: 'Closely related',
    syllabusCode: 'GS3-ENV-ECOLOGY',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Verify exact paper year and question number against official UPSC Mains PDF.'
  },

  // --- Legacy State PSC records (strictly labelled separately; pending PDF verification) ---
  {
    id: 'pyq-state-uppsc-pre-2023-q12',
    examAuthority: 'State PSC',
    stateOrCommission: 'UPPSC (Uttar Pradesh Public Service Commission)',
    examName: 'Combined State / Upper Subordinate Services Examination',
    year: 2023,
    stage: 'Prelims',
    paper: 'General Studies Paper I',
    questionNumber: 12,
    topic: 'Inter-State Council',
    questionText: 'Article of the Constitution of India under which the Inter-State Council is established by the President.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing UPPSC Prelims 2023 GS Paper 1 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official State PSC Source Verification',
    relatedWhy: 'Tests knowledge of Article 263 regarding inter-state coordination.',
    matchStrength: 'Direct',
    syllabusCode: 'GS2-FEDERAL-RELATIONS',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Verify exact year and question number against official UPPSC Prelims paper.'
  },
  {
    id: 'pyq-state-bpsc-main-68th-gs2',
    examAuthority: 'State PSC',
    stateOrCommission: 'BPSC (Bihar Public Service Commission)',
    examName: '68th Combined Competitive Examination (Mains)',
    year: 2023,
    stage: 'Mains',
    paper: 'General Studies Paper II',
    questionNumber: undefined,
    topic: 'Welfare Schemes & Direct Benefit Transfer',
    questionText: 'Impact of digital governance initiatives and Direct Benefit Transfer (DBT) on reducing leakages in poverty alleviation programs.',
    exactOrParaphrased: 'paraphrased',
    sourceReference: 'Legacy record citing BPSC 68th Mains GS Paper 2 (PDF check pending)',
    rightsStatus: 'Paraphrased — Pending Official State PSC Source Verification',
    relatedWhy: 'Examines social welfare architecture and public service delivery mechanisms.',
    matchStrength: 'Closely related',
    syllabusCode: 'GS2-GOV-SCHEMES',
    verificationStatus: 'needs_review',
    provenanceNotes: 'Verify exact question wording and section against official BPSC 68th Mains paper.'
  }
];

/**
 * Only records explicitly marked `verified` belong in VERIFIED_QUESTION_BANK.
 * Currently empty until entries are audited against official UPSC/State PSC PDFs.
 */
export const VERIFIED_QUESTION_BANK: PYQRecord[] = QUESTION_BANK_RECORDS.filter(
  q => q.verificationStatus === 'verified'
);

export function getPyqReviewQueue(): PYQRecord[] {
  return QUESTION_BANK_RECORDS.filter(q => q.verificationStatus !== 'verified');
}

export function getPyqById(id: string): PYQRecord | undefined {
  return QUESTION_BANK_RECORDS.find(q => q.id === id);
}

function tokenizeQuery(values: string[]): string[] {
  const stopWords = new Set(['and', 'the', 'for', 'with', 'from', 'into', 'that', 'this', 'india', 'indian', 'policy', 'governance', 'general', 'studies', 'paper', 'upsc', 'cse', 'current', 'affairs']);
  const tokens = new Set<string>();
  for (const v of values) {
    if (!v) continue;
    for (const part of v.toLowerCase().split(/[^a-z0-9-]+/)) {
      if (part.length >= 4 && !stopWords.has(part)) {
        tokens.add(part);
      }
    }
  }
  return Array.from(tokens);
}

/**
 * Retrieves matching PYQs strictly from VERIFIED_QUESTION_BANK by default.
 * Matches by syllabus code first, then token overlap on topic/questionText.
 * Returns an empty array when no verified match exists — NEVER fabricates PYQs.
 */
export function findMatchingPYQs(
  syllabusCodes: string[],
  topic: string,
  keywords: string[] = [],
  options?: { includeNeedsReview?: boolean; maxResults?: number }
): PYQRecord[] {
  const pool = options?.includeNeedsReview ? QUESTION_BANK_RECORDS : VERIFIED_QUESTION_BANK;
  if (pool.length === 0) return [];

  const maxResults = options?.maxResults ?? 4;
  const codeSet = new Set(syllabusCodes);
  const queryTokens = tokenizeQuery([topic, ...keywords]);

  const scored: Array<{ q: PYQRecord; score: number }> = [];

  for (const q of pool) {
    let score = 0;
    if (q.syllabusCode && codeSet.has(q.syllabusCode)) {
      score += 5;
    }

    const qText = `${q.topic} ${q.questionText} ${q.relatedWhy}`.toLowerCase();
    for (const tok of queryTokens) {
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(qText)) {
        score += 2;
      }
    }

    if (score >= 4) {
      scored.push({ q, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map(entry => ({
      ...entry.q,
      matchStrength: entry.score >= 7 ? 'Direct' : entry.score >= 5 ? 'Closely related' : 'Background concept'
    }));
}
