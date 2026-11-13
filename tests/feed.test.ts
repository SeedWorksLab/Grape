import { parseFeed } from '../src/services/feed';
import { SOURCES } from '../src/config/sources';

const sample = `<rss><channel><item><title>First story</title><link>https://www.bbc.com/one</link>
<description>News &amp; analysis</description><pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate></item>
<item><title>Duplicate</title><link>https://www.bbc.com/one</link></item>
<item><title>Bad link</title><link>javascript:alert(1)</link></item>
<item><title>Wrong publisher</title><link>https://bbc.com.evil.test/one</link></item></channel></rss>`;

test('parses credited feed items, deduplicates links, and rejects unsafe links', () => {
  expect(parseFeed(sample, SOURCES.find((source) => source.id === 'bbc')!)).toEqual([{
    id: 'bbc:https://www.bbc.com/one', sourceId: 'bbc', sourceName: 'BBC News',
    title: 'First story', excerpt: 'News & analysis', url: 'https://www.bbc.com/one',
    publishedAt: '2024-01-01T10:00:00.000Z',
  }]);
});

test('refuses document type declarations', () => {
  expect(() => parseFeed('<!DOCTYPE rss [<!ENTITY x "oops">]>' + sample, SOURCES[0]))
    .toThrow('Unsupported feed document');
});

test('rejects an oversized feed before parsing', () => {
  expect(() => parseFeed(' '.repeat(1_000_001), SOURCES[0]))
    .toThrow('Unsupported feed document');
});

test('keeps a Standard excerpt as text rather than rendering markup', () => {
  const xml = `<rss><channel><item>
    <title>Österreich im Überblick</title>
    <link>https://www.derstandard.at/story/123?ref=rss</link>
    <description>&lt;img src="https://other.test/pixel"&gt;Die Nachrichten heute</description>
  </item></channel></rss>`;
  const result = parseFeed(xml, SOURCES.find((source) => source.id === 'standard')!);
  expect(result[0].excerpt).toBe('Die Nachrichten heute');
  expect(result[0].publishedAt).toBeNull();
});
