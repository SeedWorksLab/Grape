import { XMLParser } from 'fast-xml-parser';
import type { Article, NewsSource } from '../models/news';
import { validateFeedUrl } from './source-validation';
import { parseArticleBody } from './reader';

interface FeedItem {
  title?: unknown;
  link?: unknown;
  description?: unknown;
  pubDate?: unknown;
  guid?: unknown;
  'content:encoded'?: unknown;
  'dc:creator'?: unknown;
}

const MAX_FEED_BYTES = 1_000_000;
const parser = new XMLParser({ ignoreAttributes: true, processEntities: true, cdataPropName: '__cdata' });

function text(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (value && typeof value === 'object' && '__cdata' in value) return text(value.__cdata);
  return '';
}

function clean(value: unknown): string {
  return text(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
}

function safeArticleUrl(value: unknown, source: NewsSource): string | null {
  try {
    const url = new URL(text(value));
    if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 2048 ||
      !source.articleHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function parseFeed(xml: string, source: NewsSource): Article[] {
  if (xml.length > MAX_FEED_BYTES || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Unsupported feed document');
  const document = parser.parse(xml) as { rss?: { channel?: { item?: FeedItem | FeedItem[] } } };
  const items = document?.rss?.channel?.item;
  if (!items) throw new Error('Feed has no articles');
  const articles = Array.isArray(items) ? items : [items];
  const seen = new Set<string>();
  return articles.slice(0, 80).flatMap((item) => {
    const url = safeArticleUrl(item.link, source);
    const title = clean(item.title);
    if (!url || !title || seen.has(url)) return [];
    seen.add(url);
    const timestamp = Date.parse(text(item.pubDate));
    const body = parseArticleBody(text(item['content:encoded']), clean(item['dc:creator']), source, url);
    return [{
      id: `${source.id}:${url}`,
      sourceId: source.id,
      sourceName: source.name,
      title,
      excerpt: clean(item.description),
      url,
      publishedAt: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null,
      ...(body ? { body } : {}),
    }];
  });
}

export async function fetchFeed(source: NewsSource): Promise<Article[]> {
  validateFeedUrl(source.feedUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(source.feedUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
    });
    if (!response.ok) throw new Error(`${source.name}: HTTP ${response.status}`);
    if (response.url && new URL(response.url).hostname !== new URL(source.feedUrl).hostname) {
      throw new Error('Feed redirected to a different publisher');
    }
    if (Number(response.headers.get('content-length')) > MAX_FEED_BYTES) throw new Error('Feed too large');
    const xml = await response.text();
    return parseFeed(xml, source);
  } finally {
    clearTimeout(timer);
  }
}
