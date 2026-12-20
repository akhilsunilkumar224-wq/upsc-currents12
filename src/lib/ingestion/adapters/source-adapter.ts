// Source Adapter Interface and Raw Ingestion Types
import { SourceType } from '../../types';

export interface RawIngestedItem {
  sourceId: string;
  sourceCode: string;
  sourceName: string;
  sourceType: SourceType;
  title: string;
  canonicalUrl: string;
  publishedAtUtc: string;
  excerpt: string;
  authorOrMinistry?: string;
  rawCategories?: string[];
}

export interface SourceAdapterResult {
  sourceCode: string;
  items: RawIngestedItem[];
  error?: string;
  latencyMs: number;
}

export interface SourceAdapter {
  sourceCode: string;
  sourceName: string;
  fetchLatest(limit?: number): Promise<SourceAdapterResult>;
}

/**
 * Normalizes URLs for robust deduplication (removes tracking params, utm, trailing slash)
 */
export function normalizeCanonicalUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // Strip tracking parameters
    parsed.searchParams.delete('utm_source');
    parsed.searchParams.delete('utm_medium');
    parsed.searchParams.delete('utm_campaign');
    parsed.searchParams.delete('utm_term');
    parsed.searchParams.delete('utm_content');
    parsed.searchParams.delete('fbclid');
    parsed.searchParams.delete('gclid');
    parsed.hash = '';

    let clean = parsed.toString();
    if (clean.endsWith('/') && parsed.pathname !== '/') {
      clean = clean.slice(0, -1);
    }
    return clean;
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Strictly checks whether text is in English (Latin script only; rejects Hindi/Devanagari
 * and other non-Latin scripts such as Indic, Arabic, CJK, and Cyrillic).
 */
const NON_ENGLISH_SCRIPT_REGEX = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u0D7F\u0E00-\u0EFF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

export function containsNonEnglishScript(text: string): boolean {
  return NON_ENGLISH_SCRIPT_REGEX.test(text);
}

export function isStrictlyEnglishText(text: string): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed) return false;
  if (NON_ENGLISH_SCRIPT_REGEX.test(trimmed)) return false;
  return /[a-zA-Z]{2,}/.test(trimmed);
}
