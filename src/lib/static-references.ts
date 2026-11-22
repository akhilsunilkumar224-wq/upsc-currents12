// Static Reference Mapping Engine
// Provides verified conceptual pointers to foundational study references for UPSC aspirants.
// Note: Chapter pointers represent curriculum study guides and are distinct from official UPSC notifications.

import { StaticBookMapping } from './types';

export interface ConceptualReferencePointer {
  subject: string;
  topicKeyword: string;
  resourceName: string;
  standardEdition: string;
  chapterNumber?: number;
  chapterTitle?: string;
  topicTitle: string;
  verified: boolean;
  verificationSource?: string;
  notes?: string;
}

export const VERIFIED_STATIC_POINTERS: ConceptualReferencePointer[] = [
  // --- Foundational Polity Reference Pointers ---
  {
    subject: 'Polity & Governance',
    topicKeyword: 'fundamental rights',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 7,
    chapterTitle: 'Fundamental Rights',
    topicTitle: 'Writs, Scope of Article 21, and Reasonable Restrictions',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Part III Constitutional Framework',
    notes: 'Key focus areas: Article 14, 19, 21 and the doctrine of proportionality.'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'directive principles',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 8,
    chapterTitle: 'Directive Principles of State Policy',
    topicTitle: 'Socialist, Gandhian and Liberal-Intellectual Principles',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Part IV Analysis',
    notes: 'Interplay between Fundamental Rights and Directive Principles (Minerva Mills case).'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'parliament',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 22,
    chapterTitle: 'Parliament',
    topicTitle: 'Parliamentary Privileges, Money Bills, and Committee System',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Central Government Section',
    notes: 'Crucial for understanding legislative procedures and financial accountability.'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'supreme court',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 26,
    chapterTitle: 'Supreme Court of India',
    topicTitle: 'Jurisdiction, Advisory Powers, and Judicial Review',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Judiciary Framework',
    notes: 'Original, appellate, writ and advisory jurisdictions under Articles 131-143.'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'governor',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 30,
    chapterTitle: 'Governor',
    topicTitle: 'Discretionary Powers, Assent to Bills, and Federal Balance',
    verified: true,
    verificationSource: 'Curriculum Index Reference - State Government Framework',
    notes: 'Articles 163, 174, and 200 in the context of cooperative federalism.'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'election commission',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 42,
    chapterTitle: 'Election Commission',
    topicTitle: 'Composition, Independence, and Powers under Article 324',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Constitutional Bodies Section',
    notes: 'Appointment norms and Model Code of Conduct enforcement.'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'finance commission',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 47,
    chapterTitle: 'Finance Commission',
    topicTitle: 'Horizontal and Vertical Tax Devolution under Article 280',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Fiscal Federalism Section',
    notes: 'Terms of reference and criteria for state-share allocation.'
  },
  {
    subject: 'Polity & Governance',
    topicKeyword: 'centre-state',
    resourceName: 'Standard Reference on Indian Polity',
    standardEdition: 'Current Comprehensive Curriculum Edition',
    chapterNumber: 14,
    chapterTitle: 'Centre-State Relations',
    topicTitle: 'Legislative, Administrative and Financial Relations',
    verified: true,
    verificationSource: 'Curriculum Index Reference - Federal System',
    notes: 'Inter-State Council (Art 263) and GST Council (Art 279A).'
  },

  // --- Foundational Economy Reference Pointers ---
  {
    subject: 'Economy',
    topicKeyword: 'monetary policy',
    resourceName: 'Foundational Reference on Indian Economy',
    standardEdition: 'Core Conceptual Framework',
    topicTitle: 'Inflation Targeting Framework and Liquidity Management Tools',
    verified: true,
    verificationSource: 'Curriculum Index - Macroeconomic Stability Modules',
    notes: 'Repo rate, Reverse Repo, Standing Deposit Facility (SDF), and CRR.'
  },
  {
    subject: 'Economy',
    topicKeyword: 'fiscal policy',
    resourceName: 'Foundational Reference on Indian Economy',
    standardEdition: 'Core Conceptual Framework',
    topicTitle: 'FRBM Act, Fiscal Deficit Dynamics, and Capital Expenditure',
    verified: true,
    verificationSource: 'Curriculum Index - Public Finance Modules',
    notes: 'Distinction between revenue deficit and effective capital outlay.'
  },

  // --- Foundational Environment Reference Pointers ---
  {
    subject: 'Environment & Ecology',
    topicKeyword: 'biodiversity',
    resourceName: 'Standard Ecological Studies Guide',
    standardEdition: 'Environmental Conservation Series',
    topicTitle: 'Protected Area Networks, Wildlife Protection Act 1972, and CITES',
    verified: true,
    verificationSource: 'Environmental Curriculum Index - Wildlife and Conservation',
    notes: 'Schedules of Wildlife Protection Act and National Park vs Sanctuary norms.'
  },
  {
    subject: 'Environment & Ecology',
    topicKeyword: 'climate change',
    resourceName: 'Standard Ecological Studies Guide',
    standardEdition: 'Environmental Conservation Series',
    topicTitle: 'UNFCCC Framework, Paris Agreement, and Nationally Determined Contributions (NDCs)',
    verified: true,
    verificationSource: 'Environmental Curriculum Index - Global Climate Treaties',
    notes: 'Common but Differentiated Responsibilities (CBDR-RC) and Net-Zero 2070 targets.'
  }
];

/**
 * Maps an article's topic or text to verified static references.
 * If no verified chapter pointer exists, it provides a clearly labeled suggested pointer
 * or marks verification as pending according to syllabus guidelines.
 */
export function getStaticPointersForArticle(
  articleId: string,
  subject: string,
  topic: string,
  contentSnippet: string
): StaticBookMapping[] {
  const combinedText = `${subject} ${topic} ${contentSnippet}`.toLowerCase();
  const matchedPointers: StaticBookMapping[] = [];

  for (const ptr of VERIFIED_STATIC_POINTERS) {
    if (combinedText.includes(ptr.topicKeyword)) {
      matchedPointers.push({
        id: `map-${articleId}-${matchedPointers.length + 1}`,
        articleId,
        resourceName: ptr.resourceName,
        edition: ptr.standardEdition,
        chapterNumber: ptr.chapterNumber,
        chapterTitle: ptr.chapterTitle,
        topicTitle: ptr.topicTitle,
        verified: ptr.verified,
        verificationSource: ptr.verificationSource,
        verificationStatusText: ptr.verified && ptr.chapterNumber
          ? `Verified against ${ptr.resourceName}, Chapter ${ptr.chapterNumber}: "${ptr.chapterTitle}"`
          : 'Suggested static link; chapter reference needs verification',
        confidence: ptr.verified ? 'verified' : 'suggested_needs_verification',
        notes: ptr.notes
      });
      if (matchedPointers.length >= 2) break; // Limit to 2 most relevant mappings
    }
  }

  // Graceful fallback if no verified pointer matched
  if (matchedPointers.length === 0) {
    matchedPointers.push({
      id: `map-${articleId}-fallback`,
      articleId,
      resourceName: `Foundational Reference on ${subject}`,
      edition: 'Core Standard Edition',
      topicTitle: topic,
      verified: false,
      verificationStatusText: 'Suggested static link; chapter reference needs verification',
      confidence: 'suggested_needs_verification',
      notes: `Consult the standard reference textbook under the ${subject} syllabus area for conceptual static background.`
    });
  }

  return matchedPointers;
}
