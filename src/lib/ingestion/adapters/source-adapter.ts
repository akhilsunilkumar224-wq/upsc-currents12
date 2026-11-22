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
