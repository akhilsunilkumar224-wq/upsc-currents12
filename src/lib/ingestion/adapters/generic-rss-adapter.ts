// Generic RSS/Atom Feed Source Adapter with Bounded Timeout, Entity Decoding, and Error Isolation
import { XMLParser } from 'fast-xml-parser';
import { SourceAdapter, SourceAdapterResult, RawIngestedItem, isStrictlyEnglishText, normalizeCanonicalUrl } from './source-adapter';
import { SourceType } from '../../types';

const MAX_EXCERPT_CHARS = 1200;

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 128 ? String.fromCharCode(n) : ' ';
    });
}

function stripBoilerplate(text: string): string {
  return decodeHtmlEntities(text.replace(/<[^>]*>?/gm, ' '))
    .replace(/\b(Read more|Click here to read more|Also read|Subscribe to .*?)\b\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export class GenericRssAdapter implements SourceAdapter {
  constructor(
    public sourceCode: string,
    public sourceName: string,
    public sourceType: SourceType,
    public feedUrl: string,
    private timeoutMs: number = 10000
  ) {}

  async fetchLatest(limit: number = 10): Promise<SourceAdapterResult> {
    const startTime = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      const response = await fetch(this.feedUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'UPSC-Currents-Study-Platform/2.0 (Educational RSS Reader)',
          'Accept': 'application/rss+xml, application/xml, text/xml, */*'
        }
      });

      clearTimeout(timer);

      if (!response.ok) {
        return {
          sourceCode: this.sourceCode,
          items: [],
          error: `HTTP ${response.status}: ${response.statusText}`,
          latencyMs: Date.now() - startTime
        };
      }

      const xmlText = await response.text();
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_'
      });
      const parsed = parser.parse(xmlText);

      let rawItems: any[] = [];
      if (parsed?.rss?.channel?.item) {
        rawItems = Array.isArray(parsed.rss.channel.item)
          ? parsed.rss.channel.item
          : [parsed.rss.channel.item];
      } else if (parsed?.feed?.entry) {
        rawItems = Array.isArray(parsed.feed.entry)
          ? parsed.feed.entry
          : [parsed.feed.entry];
      }

      const items: RawIngestedItem[] = [];

      for (const item of rawItems.slice(0, limit)) {
        const rawTitle = (item.title?.['#text'] || item.title || '').toString();
        const title = stripBoilerplate(rawTitle);
        let link = '';
        if (typeof item.link === 'string') {
          link = item.link;
        } else if (item.link?.['@_href']) {
          link = item.link['@_href'];
        } else if (item.link?.['#text']) {
          link = item.link['#text'];
        }

        if (!title || !link) continue;

        const pubDateStr = item.pubDate || item.published || item.updated || new Date().toISOString();
        let pubDate = new Date(pubDateStr);
        if (isNaN(pubDate.getTime())) {
          pubDate = new Date();
        }

        let desc = item.description || item.summary || item.content?.['#text'] || item.content || '';
        if (typeof desc !== 'string') desc = '';
        const cleanDesc = stripBoilerplate(desc).slice(0, MAX_EXCERPT_CHARS);

        // Strictly English-only ingestion: skip Hindi/Devanagari or other non-English items
        if (!isStrictlyEnglishText(title) || (cleanDesc && !isStrictlyEnglishText(cleanDesc))) {
          continue;
        }

        items.push({
          sourceId: `src-${this.sourceCode}`,
          sourceCode: this.sourceCode,
          sourceName: this.sourceName,
          sourceType: this.sourceType,
          title,
          canonicalUrl: normalizeCanonicalUrl(link),
          publishedAtUtc: pubDate.toISOString(),
          excerpt: cleanDesc
        });
      }

      return {
        sourceCode: this.sourceCode,
        items,
        latencyMs: Date.now() - startTime
      };
    } catch (err: any) {
      return {
        sourceCode: this.sourceCode,
        items: [],
        error: err?.name === 'AbortError' ? 'Feed request timed out' : (err?.message || 'Unknown network error'),
        latencyMs: Date.now() - startTime
      };
    }
  }
}
