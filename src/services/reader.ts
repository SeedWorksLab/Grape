import { Parser } from 'htmlparser2';
import type { Article, ArticleBody, NewsSource } from '../models/news';
import { validateFeedUrl } from './source-validation';

// Reviewed permission, not a capability granted by RSS availability or a custom feed.
export const READER_SOURCE = {
  id: 'globalvoices',
  feedUrl: 'https://globalvoices.org/feed/',
  host: 'globalvoices.org',
  license: 'CC BY 3.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  permissionUrl: 'https://globalvoices.org/about/global-voices-attribution-policy/',
} as const;

const MAX_BODY = 100_000;
const blocked = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'form', 'svg', 'video', 'audio']);
const boundary = new Set(['p', 'div', 'br', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'figcaption', 'tr']);

function sourceUrl(url: string): boolean {
  try {
    const checked = new URL(validateFeedUrl(url));
    return checked.hostname === READER_SOURCE.host && /^\/\d{4}\/\d{2}\/\d{2}\/[^/]+\/?$/.test(checked.pathname);
  } catch { return false; }
}

export function parseArticleBody(html: string, author: string, source: NewsSource, url: string): ArticleBody | undefined {
  if (source.id !== READER_SOURCE.id || source.feedUrl !== READER_SOURCE.feedUrl || !sourceUrl(url) ||
      !author.trim() || author.length > 300 || !html || html.length > MAX_BODY) return;
  // Partner republications and explicit rights exceptions need their own permission review.
  if (/republish|content partnership|all rights reserved|copyright|©|originally (?:published|appeared) (?:by|in)\b/i.test(html)) return;
  const paragraphs: string[] = [];
  const links: ArticleBody['links'] = [];
  let paragraph = '';
  let depth = 0;
  const stack: { tag: string; suppressed: boolean }[] = [];
  let anchor: { url: string; text: string } | null = null;
  const flush = () => {
    const value = paragraph.replace(/\s+/g, ' ').trim();
    if (value) paragraphs.push(value);
    paragraph = '';
  };
  const parser = new Parser({
    onopentag(tag, attrs) {
      // Media is not covered by the text permission. Do not fetch it or its tracking pixels.
      const suppressed = blocked.has(tag) || attrs.class?.split(/\s+/).some((v) =>
        ['advertisement', 'advert', 'ad', 'sponsored', 'share-buttons'].includes(v)) === true;
      stack.push({ tag, suppressed });
      if (suppressed) depth++;
      if (depth) return;
      if (boundary.has(tag)) flush();
      if (tag === 'a') {
        try { anchor = { url: validateFeedUrl(new URL(attrs.href, url).href), text: '' }; }
        catch { anchor = null; }
      }
    },
    ontext(value) {
      if (depth) return;
      paragraph += value;
      if (anchor) anchor.text += value;
    },
    onclosetag(tag) {
      const entry = stack.pop();
      if (entry?.suppressed) depth--;
      if (depth || entry?.suppressed) return;
      if (tag === 'a' && anchor) {
        const label = anchor.text.replace(/\s+/g, ' ').trim();
        if (label && !links.some((v) => v.url === anchor!.url)) links.push({ label, url: anchor.url });
        anchor = null;
      }
      if (boundary.has(tag)) flush();
    },
  }, { decodeEntities: true });
  parser.write(html);
  parser.end();
  flush();
  if (!paragraphs.length || paragraphs.length > 500 || links.length > 200) return;
  return { author: author.trim(), paragraphs, links };
}

// Stored/cache data is untrusted too. Never promote arbitrary synced/custom content to full text.
export function authorizedBody(article: Article): ArticleBody | null {
  const body = article.body;
  if (article.sourceId !== READER_SOURCE.id || !sourceUrl(article.url) || !body ||
      typeof body.author !== 'string' || !body.author.trim() || body.author.length > 300 ||
      !Array.isArray(body.paragraphs) || body.paragraphs.length < 1 || body.paragraphs.length > 500 ||
      !body.paragraphs.every((p) => typeof p === 'string' && p.length <= MAX_BODY) ||
      body.paragraphs.join('').length > MAX_BODY || !Array.isArray(body.links) || body.links.length > 200) return null;
  try {
    if (!body.links.every((link) => link && typeof link.label === 'string' && link.label.length <= MAX_BODY &&
      typeof link.url === 'string' && validateFeedUrl(link.url) === link.url)) return null;
  } catch { return null; }
  return body;
}
