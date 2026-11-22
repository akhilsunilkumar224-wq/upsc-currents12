// Generic RSS/Atom Feed Source Adapter with Bounded Timeout and Error Isolation
import { XMLParser } from 'fast-xml-parser';
import { SourceAdapter, SourceAdapterResult, RawIngestedItem, normalizeCanonicalUrl } from './source-adapter';
import { SourceType } from '../../types';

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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) UPSC-Affairs-Study-Platform/1.0',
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

      // Support RSS 2.0 and Atom feeds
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
        const title = (item.title?.['#text'] || item.title || '').toString().trim();
        let link = '';
        if (typeof item.link === 'string') {
          link = item.link;
        } else if (item.link?.['@_href']) {
          link = item.link['@_href'];
        } else if (item.link?.['#text']) {
          link = item.link['#text'];
        }

        if (!title || !link) continue;

        // Extract pubDate
        let pubDateStr = item.pubDate || item.published || item.updated || new Date().toISOString();
        let pubDate = new Date(pubDateStr);
        if (isNaN(pubDate.getTime())) {
          pubDate = new Date();
        }

        // Clean description/excerpt (strip HTML tags)
        let desc = item.description || item.summary || item.content?.['#text'] || '';
        if (typeof desc !== 'string') desc = '';
        const cleanDesc = desc.replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();

        items.push({
          sourceId: `src-${this.sourceCode}`,
          sourceCode: this.sourceCode,
          sourceName: this.sourceName,
          sourceType: this.sourceType,
          title,
          canonicalUrl: normalizeCanonicalUrl(link),
          publishedAtUtc: pubDate.toISOString(),
          excerpt: cleanDesc.slice(0, 300)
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
        error: err.name === 'AbortError' ? 'Feed request timed out' : err.message || 'Unknown network error',
        latencyMs: Date.now() - startTime
      };
    }
  }
}
