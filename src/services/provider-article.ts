import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom/worker';

export type ReaderBlock = { kind: 'paragraph' | 'heading' | 'quote' | 'item'; text: string };
export const MAX_PROVIDER_HTML = 1_000_000;
const MAX_TEXT = 100_000;
const noArticle = () => new Error('No readable publisher article');

// Readability selects the story. This pass only translates its detached DOM
// into native text blocks; attributes, URLs and HTML never enter the renderer.
function toBlocks(root: Node): ReaderBlock[] {
  const blocks: ReaderBlock[] = [];
  let buffer = '';
  let marker = '';
  const ordinals = new Map<Element, number>();
  function flush(kind: ReaderBlock['kind']) {
    const text = buffer.replace(/\s+/g, ' ').trim();
    if (text) {
      blocks.push({ kind, text: marker + text });
      marker = '';
    }
    buffer = '';
  }
  function visit(node: Node, kind: ReaderBlock['kind']) {
    if (node.nodeType === 3) { buffer += node.nodeValue; return; }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.localName.toLowerCase();
    if (tag === 'br') { flush(kind); return; }
    const boundary = /^(p|div|section|article|main|blockquote|ul|ol|li|h[1-6])$/.test(tag);
    if (boundary) flush(kind);
    let childKind = kind;
    if (/^h[1-6]$/.test(tag)) childKind = 'heading';
    else if (tag === 'blockquote') childKind = 'quote';
    else if (tag === 'li') {
      childKind = 'item';
      const list = el.parentElement;
      if (list?.localName.toLowerCase() === 'ol') {
        const n = ordinals.get(list) ?? Number(list.getAttribute('start') ?? 1);
        const ordinal = Number.isSafeInteger(n) ? n : 1;
        marker = `${ordinal}. `;
        ordinals.set(list, ordinal + 1);
      } else marker = '• ';
    }
    for (const child of el.childNodes) visit(child, childKind);
    if (boundary) flush(childKind);
    if (tag === 'li') marker = '';
  }
  visit(root, 'paragraph');
  flush('paragraph');
  return blocks;
}

// Some publishers supply the story only as schema.org metadata. Use a single,
// explicitly typed article body, never concatenate stories or replace good DOM
// paragraphs with a longer, flattened metadata string.
function metadataBlocks(doc: Document): ReaderBlock[] {
  const bodies = new Set<string>();
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let data;
    try { data = JSON.parse(script.textContent ?? ''); } catch { continue; }
    const graph = data?.['@graph'];
    const entries = Array.isArray(data) ? data : [data, ...(Array.isArray(graph) ? graph : [])];
    for (const entry of entries) {
      if ([entry?.['@type']].flat().some(type => typeof type === 'string' && /^(NewsArticle|Article|BlogPosting)$/.test(type)) &&
          typeof entry.articleBody === 'string' && !/<[a-z][^>]*>/i.test(entry.articleBody)) bodies.add(entry.articleBody);
    }
  }
  return bodies.size === 1 ? [...bodies][0].split(/\n+/).map(s => s.trim()).filter(Boolean)
    .map(text => ({ kind: 'paragraph', text })) : [];
}

export function extractProviderArticle(html: string): ReaderBlock[] {
  if (!html || html.length > MAX_PROVIDER_HTML || /<!ENTITY|<!DOCTYPE[^>]*\[/i.test(html)) throw noArticle();
  const { document } = parseHTML(/<html[\s>]/i.test(html) ? html : `<html><body>${html}</body></html>`);
  const elements = document.querySelectorAll('*');
  if (elements.length > 12_000) throw noArticle();
  const fallback = metadataBlocks(document);
  for (const el of document.querySelectorAll('figure, figcaption, picture, img, video, audio, svg, iframe, canvas, object, embed, script, style, noscript, nav, aside, footer, form, [hidden], [aria-hidden="true"], [role="dialog"], [role="navigation"], [role="complementary"]')) el.remove();
  // Captions/credits and promos embedded *inside* the winning article are
  // sometimes plain paragraphs. Remove marked furniture before scoring.
  // google-box is Telex's inline "set preferred source" promotion on mobile.
  const furniture = /(?:^|[\s_-])(?:ad|ads|advert|advertisement|sponsored|caption|credit|credits|newsletter|paywall|subscription|related|recommendation|sidebar|promo|google-box|share|cookie)(?:$|[\s_-])/i;
  for (const el of document.querySelectorAll('[class], [id]')) {
    if (furniture.test(`${el.className} ${el.id}`)) el.remove();
  }
  const article = new Readability(document, { disableJSONLD: true, serializer: node => node }).parse();
  let blocks = article?.content ? toBlocks(article.content) : [];
  const proseLength = (items: ReaderBlock[]) => items.reduce((n, b) => n + (b.kind === 'heading' ? 0 : b.text.length), 0);
  if (proseLength(blocks) < 120) blocks = fallback;
  if (proseLength(blocks) < 120 || blocks.length > 500 || blocks.reduce((n, b) => n + b.text.length, 0) > MAX_TEXT) throw noArticle();
  return blocks;
}
