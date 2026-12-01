import { parseFeed } from '../src/services/feed';
import { authorizedBody, parseArticleBody, READER_SOURCE } from '../src/services/reader';
import { SOURCES } from '../src/config/sources';
import type { Article } from '../src/models/news';

const source = SOURCES.find((s) => s.id === 'globalvoices')!;
const url = 'https://globalvoices.org/2026/11/30/story/';
const html = '<p>First &amp; foremost.</p><h2>Context</h2><p>Read <a href="https://example.org/reference">the reference</a>.</p>';
const article: Article = {
  id: `globalvoices:${url}`, sourceId: source.id, sourceName: source.name, title: 'Story',
  excerpt: 'Excerpt', publishedAt: null, url,
};

test('only the reviewed source and endpoint may provide full text, not lookalikes or custom feeds', () => {
  expect(parseArticleBody(html, 'Author', source, url)).toBeDefined();
  for (const unapproved of [{ ...source, id: 'custom:one' }, { ...source, feedUrl: 'https://other.example/feed/' }]) {
    expect(parseArticleBody(html, 'Author', unapproved, url)).toBeUndefined();
  }
  for (const unsafe of ['http://globalvoices.org/2026/11/30/story/', 'https://globalvoices.org.evil.test/2026/11/30/story/', 'https://user:pass@globalvoices.org/2026/11/30/story/']) {
    expect(parseArticleBody(html, 'Author', source, unsafe)).toBeUndefined();
  }
});

test('converts content to paragraphs and safe citation links without scripts, ads or embedded media', () => {
  const body = parseArticleBody(html + '<script>track()</script><style>css</style><iframe src="https://tracker.example">embed</iframe><div class="advertisement">advert</div><img src="https://tracker.example/pixel"><p>End.</p>', 'Author', source, url)!;
  expect(body.paragraphs).toEqual(['First & foremost.', 'Context', 'Read the reference.', 'End.']);
  expect(body.links).toEqual([{ label: 'the reference', url: 'https://example.org/reference' }]);
  expect(body.author).toBe('Author');
});

test('retains native text but never exposes unsafe links or loads media', () => {
  const body = parseArticleBody('<p><a href="javascript:alert(1)">Unsafe</a> <a href="https://localhost/x">Local</a></p><svg><text>Hidden</text></svg>', 'Author', source, url)!;
  expect(body.links).toEqual([]);
  expect(body.paragraphs).toEqual(['Unsafe Local']);
});

test('requires attribution, bounded content and no explicit third-party republication or rights exception', () => {
  for (const body of ['', 'x'.repeat(100_001), '<p>Republished under a content partnership agreement.</p>', '<p>All rights reserved.</p>']) {
    expect(parseArticleBody(body, 'Author', source, url)).toBeUndefined();
  }
  expect(parseArticleBody(html, '', source, url)).toBeUndefined();
});

test('RSS descriptions stay excerpts while authorized content:encoded becomes full text', () => {
  const xml = `<rss><channel><item><title>Story</title><link>${url}</link>
    <dc:creator><![CDATA[Author]]></dc:creator><description>Short</description>
    <content:encoded><![CDATA[${html}]]></content:encoded></item></channel></rss>`;
  const result = parseFeed(xml, source)[0];
  expect(result.excerpt).toBe('Short');
  expect(result.body?.paragraphs).toHaveLength(3);
  expect(parseFeed(xml, { ...source, id: 'custom:one' })[0].body).toBeUndefined();
  expect(READER_SOURCE.permissionUrl).toContain('global-voices-attribution-policy');
});

test('revalidates local cache and never upgrades arbitrary metadata into licensed content', () => {
  const body = parseArticleBody(html, 'Author', source, url)!;
  expect(authorizedBody({ ...article, body })).toEqual(body);
  expect(authorizedBody({ ...article, sourceId: 'bbc', body })).toBeNull();
  for (const invalid of [null, {}, { ...body, author: '' }, { ...body, paragraphs: [42] }, { ...body, links: [{ label: 'Bad', url: 'javascript:bad' }] }]) {
    expect(authorizedBody({ ...article, body: invalid as Article['body'] })).toBeNull();
  }
});
