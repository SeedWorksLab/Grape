import { SOURCES } from '../src/config/sources';
import { createCustomSource, validateFeedUrl } from '../src/services/source-validation';
import { parseFeed } from '../src/services/feed';
import { selectedSourceIds } from '../src/services/news';

test('catalog has distinct HTTPS feeds and registered article domains in all five countries', () => {
  expect(new Set(SOURCES.map((source) => source.id)).size).toBe(SOURCES.length);
  expect(new Set(SOURCES.map((source) => source.feedUrl)).size).toBe(SOURCES.length);
  expect(new Set(SOURCES.map((source) => source.country))).toEqual(
    new Set(['Austria', 'Germany', 'UK', 'US', 'Hungary', 'International'])
  );
  for (const source of SOURCES) {
    expect(validateFeedUrl(source.feedUrl)).toBe(source.feedUrl);
    expect(source.articleHosts.length).toBeGreaterThan(0);
  }
  expect(selectedSourceIds(SOURCES, {})).toEqual([]);
});

test('custom feed is selected only by user action and articles stay on its publisher domain', () => {
  const source = createCustomSource('Example News', ' https://feeds.example.com/rss ', '');
  expect(source.feedUrl).toBe('https://feeds.example.com/rss');
  expect(source.articleHosts).toEqual(['example.com']);
  expect(selectedSourceIds([source], {})).toEqual([]);
  expect(selectedSourceIds([source], { [source.id]: true })).toEqual([source.id]);
  const articles = parseFeed(`<rss><channel>
    <item><title>Accepted</title><link>https://www.example.com/story</link></item>
    <item><title>Rejected</title><link>https://example.com.evil.org/story</link></item>
    <item><title>HTTP</title><link>http://example.com/story</link></item>
  </channel></rss>`, source);
  expect(articles.map((article) => article.title)).toEqual(['Accepted']);
});

test.each([
  'http://example.com/feed', 'https://user:pass@example.com/rss',
  'https://localhost/feed', 'https://127.0.0.1/feed', 'https://example.local/feed',
  'https://example.com:8443/feed', 'https://example.com/feed#section',
  'javascript:alert(1)', 'https://example.com.evil/feed'.repeat(200),
])('rejects unsafe feed URL %s', (url) => {
  expect(() => validateFeedUrl(url)).toThrow();
});

test('publisher domain must be a domain, not a URL or local address', () => {
  expect(() => createCustomSource('News', 'https://example.com/rss', 'https://example.com')).toThrow();
  expect(() => createCustomSource('News', 'https://example.com/rss', 'localhost')).toThrow();
  expect(() => createCustomSource(' ', 'https://example.com/rss', '')).toThrow();
  expect(createCustomSource('News', 'https://feeds.example.co.uk/rss', 'example.co.uk').articleHosts)
    .toEqual(['example.co.uk']);
});
