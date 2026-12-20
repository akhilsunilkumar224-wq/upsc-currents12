// Static Reference Mapping Catalogue
// Provides conceptual pointers to foundational study areas for UPSC aspirants.
// IMPORTANT: Entries are marked `verified: true` ONLY after checking exact book identity,
// edition, and chapter number against a reviewed publisher/table-of-contents source.
// Generic curriculum placeholders MUST remain `verified: false` / `suggested_needs_verification`.

import { StaticReferenceRecord, SubjectType } from './types';

export const REFERENCE_BANK_VERSION = 'static-ref-v1.0.0';

export interface ConceptualReferencePointer {
  id: string;
  subject: SubjectType;
  topicKeywords: string[];
  resourceName: string;
  standardEdition: string;
  chapterNumber?: number;
  chapterTitle?: string;
  topicTitle: string;
  verified: boolean;
  verificationSource?: string;
  notes?: string;
}

/**
 * Audited catalogue of conceptual static pointers.
 * NOTE: Previous chapter numbers were removed from verified status because
 * generic resource names ("Standard Reference on Indian Polity") lack a checked
 * publisher edition / Table of Contents reference (chapter numbering differs by edition).
 */
export const VERIFIED_STATIC_POINTERS: ConceptualReferencePointer[] = [
  {
    id: 'ref-polity-fr',
    subject: 'Polity & Governance',
    topicKeywords: ['fundamental rights', 'article 14', 'article 19', 'article 21', 'writs'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Part III)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Fundamental Rights: Writs, Scope of Article 21, and Reasonable Restrictions',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-dpsp',
    subject: 'Polity & Governance',
    topicKeywords: ['directive principles', 'dpsp'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Part IV)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Directive Principles of State Policy and Interplay with Fundamental Rights',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-parliament',
    subject: 'Polity & Governance',
    topicKeywords: ['parliament', 'lok sabha', 'rajya sabha', 'money bill', 'ordinance'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Union Legislature)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Parliamentary Procedures, Privileges, Money Bills, and Committee System',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-sc',
    subject: 'Polity & Governance',
    topicKeywords: ['supreme court', 'collegium', 'article 136', 'judicial review'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Judiciary)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Supreme Court Jurisdiction, Advisory Powers, and Judicial Review',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-governor',
    subject: 'Polity & Governance',
    topicKeywords: ['governor', 'assent to bills', 'article 200', 'article 163'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — State Executive)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Governor: Discretionary Powers, Assent to Bills, and Federal Balance',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-local',
    subject: 'Polity & Governance',
    topicKeywords: ['panchayat', 'panchayati raj', 'zila panchayat', 'zila parishad', 'gram sabha', '73rd amendment', '74th amendment', 'municipality', 'article 243'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Local Governments)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Panchayati Raj, Municipalities, and Devolution under Parts IX & IX-A',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-eci',
    subject: 'Polity & Governance',
    topicKeywords: ['election commission', 'article 324', 'representation of the people act'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Constitutional Bodies)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Election Commission: Composition, Independence, and Powers',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-fc',
    subject: 'Polity & Governance',
    topicKeywords: ['finance commission', 'article 280', 'tax devolution'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Constitutional Bodies)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Finance Commission: Horizontal and Vertical Tax Devolution',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-polity-federal',
    subject: 'Polity & Governance',
    topicKeywords: ['centre-state', 'center-state', 'federalism', 'inter-state council', 'article 262', 'article 263', 'water dispute'],
    resourceName: 'Indian Polity (Standard Conceptual Guide — Federal System)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Centre-State Legislative, Administrative, and Financial Relations',
    verified: false,
    notes: 'Conceptual revision pointer only; verify exact chapter number against your specific textbook edition.'
  },
  {
    id: 'ref-econ-monetary',
    subject: 'Economy',
    topicKeywords: ['monetary policy', 'repo rate', 'rbi', 'mpc', 'liquidity', 'vrr', 'sdf', 'crr'],
    resourceName: 'Indian Economy (Standard Conceptual Guide — Monetary Policy)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Inflation Targeting Framework and RBI Liquidity Management Tools',
    verified: false,
    notes: 'Conceptual revision pointer only; check official RBI monetary policy primer for current rates and instruments.'
  },
  {
    id: 'ref-econ-fiscal',
    subject: 'Economy',
    topicKeywords: ['fiscal policy', 'fiscal deficit', 'frbm', 'union budget', 'revenue deficit'],
    resourceName: 'Indian Economy (Standard Conceptual Guide — Public Finance)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Public Finance, Fiscal Deficit Dynamics, and Capital Expenditure',
    verified: false,
    notes: 'Conceptual revision pointer only; consult Union Budget documents for current-year figures.'
  },
  {
    id: 'ref-env-biodiversity',
    subject: 'Environment & Ecology',
    topicKeywords: ['biodiversity', 'wildlife protection act', 'national park', 'wildlife sanctuary', 'ramsar', 'wetland', 'cites'],
    resourceName: 'Environment & Ecology (Standard Conceptual Guide — Conservation)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'Protected Area Networks, Wildlife Laws, and Wetland Conservation',
    verified: false,
    notes: 'Conceptual revision pointer only; verify amended statutory schedules against official notifications.'
  },
  {
    id: 'ref-env-climate',
    subject: 'Environment & Ecology',
    topicKeywords: ['climate change', 'unfccc', 'paris agreement', 'cop28', 'cop29', 'cop30', 'ndc'],
    resourceName: 'Environment & Ecology (Standard Conceptual Guide — Climate Conventions)',
    standardEdition: 'Verify chapter against your edition',
    topicTitle: 'UNFCCC Framework, Paris Agreement, and Nationally Determined Contributions',
    verified: false,
    notes: 'Conceptual revision pointer only; check official MoEFCC/UNFCCC publications for latest NDC targets.'
  }
];

const POINTER_BY_ID = new Map(VERIFIED_STATIC_POINTERS.map(p => [p.id, p]));

export function getStaticReferenceById(id: string): ConceptualReferencePointer | undefined {
  return POINTER_BY_ID.get(id);
}

function tokenMatches(normalizedText: string, kw: string): boolean {
  const escaped = kw.toLowerCase().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return false;
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(normalizedText);
}

/**
 * Retrieves static reference pointers from the reviewed local catalogue.
 * Never fabricates chapter numbers or claims `verified: true` without catalogue verification.
 * Returns an empty array when no trustworthy match exists.
 */
export function getStaticPointersForArticle(
  articleId: string,
  subject: string,
  topic: string,
  contentSnippet: string,
  maxResults: number = 3
): StaticReferenceRecord[] {
  const combinedText = `${topic} ${contentSnippet}`.toLowerCase();
  const matched: StaticReferenceRecord[] = [];

  for (const ptr of VERIFIED_STATIC_POINTERS) {
    if (ptr.subject !== subject) continue;
    const hit = ptr.topicKeywords.some(kw => tokenMatches(combinedText, kw));
    if (!hit) continue;

    matched.push({
      id: `map-${articleId}-${ptr.id}`,
      articleId,
      resourceName: ptr.resourceName,
      edition: ptr.standardEdition,
      chapterNumber: ptr.verified ? ptr.chapterNumber : undefined,
      chapterTitle: ptr.verified ? ptr.chapterTitle : undefined,
      topicTitle: ptr.topicTitle,
      verified: Boolean(ptr.verified && ptr.verificationSource && ptr.chapterNumber),
      verificationSource: ptr.verified ? ptr.verificationSource : undefined,
      verificationStatusText:
        ptr.verified && ptr.chapterNumber && ptr.chapterTitle
          ? `Verified against ${ptr.resourceName} (${ptr.standardEdition}), Chapter ${ptr.chapterNumber}: "${ptr.chapterTitle}"`
          : 'Suggested conceptual link; exact edition/chapter reference needs verification',
      confidence:
        ptr.verified && ptr.verificationSource && ptr.chapterNumber
          ? 'verified'
          : 'suggested_needs_verification',
      notes: ptr.notes
    });

    if (matched.length >= maxResults) break;
  }

  return matched;
}
