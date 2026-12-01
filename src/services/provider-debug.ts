import { Parser } from 'htmlparser2';
import { PROVIDER_DEBUG } from '../config/provider-debug';
import { validateFeedUrl } from './source-validation';

const MAX_HTML = 1_000_000;
const MAX_TEXT = 100_000;
const excluded = new Set(['script', 'style', 'noscript', 'iframe', 'object', 'embed',
  'nav', 'header', 'footer', 'aside', 'form', 'svg', 'video', 'audio']);
const blocks = new Set(['p', 'div', 'br', 'li', 'h1', 'h2', 'h3', 'blockquote', 'section']);

// Text only: no page scripts, subresources, cookies or remote reader services.
// Removing overlays can expose supplied text, not server-withheld content.
export function extractProviderText(html: string): string[] {
  if (!html || html.length > MAX_HTML || /<!ENTITY|<!DOCTYPE[^>]*\[/i.test(html)) {
    throw new Error('Unsupported or oversized publisher document');
  }
  const paragraphs: string[] = [];
  const structured: string[] = [];
  const stack: { selected: boolean; blocked: boolean; json: boolean }[] = [];
  let selected = 0;
  let blocked = 0;
  let paragraph = '';
  let json = '';
  const flush = () => {
    const text = paragraph.replace(/\s+/g, ' ').trim();
    if (text) paragraphs.push(text);
    paragraph = '';
  };
  const readStructured = (value: unknown, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 12) return;
    if (Array.isArray(value)) {
      value.forEach((v) => readStructured(v, depth + 1));
      return;
    }
    const record = value as Record<string, unknown>;
    if (typeof record.articleBody === 'string') {
      structured.push(...record.articleBody.split(/\n+/).map((v) => v.trim()).filter(Boolean));
    }
    if (record['@graph']) readStructured(record['@graph'], depth + 1);
    if (record.mainEntity) readStructured(record.mainEntity, depth + 1);
  };
  const parser = new Parser({
    onopentag(tag, attrs) {
      const entry = {
        selected: tag === 'article' || tag === 'main' || attrs.itemprop === 'articleBody',
        blocked: excluded.has(tag) || /(?:^|[\s_-])(ad|ads|advert|advertisement|sponsored|share|cookie|paywall|subscription)(?:$|[\s_-])/i
          .test(`${attrs.class ?? ''} ${attrs.id ?? ''}`),
        json: tag === 'script' && attrs.type?.toLowerCase() === 'application/ld+json',
      };
      if (blocks.has(tag)) flush();
      stack.push(entry);
      if (entry.selected) selected++;
      if (entry.blocked) blocked++;
      if (entry.json) json = '';
    },
    ontext(text) {
      if (stack[stack.length - 1]?.json) json += text;
      else if (selected && !blocked) paragraph += text;
    },
    onclosetag(tag) {
      const entry = stack.pop();
      if (entry?.json) {
        try { readStructured(JSON.parse(json)); } catch { /* Optional metadata. */ }
        json = '';
      }
      if (blocks.has(tag)) flush();
      if (entry?.selected) selected--;
      if (entry?.blocked) blocked--;
    },
  }, { decodeEntities: true });
  parser.end(html);
  flush();
  const result = structured.join('').length > paragraphs.join('').length ? structured : paragraphs;
  if (!result.length || result.length > 500 || result.join('').length > MAX_TEXT) {
    throw new Error('No usable article text found; the publisher may require access or a different adapter');
  }
  return result;
}

export async function fetchProviderText(input: string, signal?: AbortSignal): Promise<string[]> {
  if (!PROVIDER_DEBUG) throw new Error('Provider debug compilation flag is disabled');
  const url = validateFeedUrl(input);
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(abort, 10000);
  try {
    const response = await fetch(url, {
      signal: controller.signal, redirect: 'error', credentials: 'omit',
      headers: { Accept: 'text/html, application/xhtml+xml' },
    });
    if (!response.ok || (response.url && response.url !== url)) throw new Error('Publisher request failed or redirected');
    if (!/^(text\/html|application\/xhtml\+xml)\b/i.test(response.headers.get('content-type') ?? '')) {
      throw new Error('Publisher did not return HTML');
    }
    if (Number(response.headers.get('content-length')) > MAX_HTML) throw new Error('Publisher document too large');
    return extractProviderText(await response.text());
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
