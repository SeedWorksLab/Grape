import type { Article } from '../src/models/news';
import { createStory, matchStory, storyUpdates, suggestedHeadlines, words } from '../src/services/topics';

const article = (title: string, excerpt = '', extra: Partial<Article> = {}): Article => ({
  id: title, title, excerpt, sourceId: 'bbc', sourceName: 'BBC', url: 'https://bbc.com/news/1',
  publishedAt: '2026-11-30T08:00:00Z', ...extra,
});
const story = createStory('Rail strike', 'Vienna rail strike', 'ÖBB walkout, Austrian rail strike', 'football, model railway');
const match = (title: string, excerpt = '') => matchStory(story, article(title, excerpt), []);

test('normalizes accents, punctuation and case without substring matching', () => {
  expect(words('ÖBB: WIEN!')).toEqual(['obb', 'wien']);
  expect(match('Vienna railway station opens')).toBeNull();
  expect(match('Vienna rail talks resume')).not.toBeNull();
  expect(match('Rail strike suspended')).not.toBeNull();
});
test('matches exact aliases but not fragments or phrases across fields', () => {
  expect(match('ÖBB walkout ends')).not.toBeNull();
  expect(match('An ÖBB warning', 'walkout ahead')).toBeNull();
  expect(match('A walkout warning')).toBeNull();
});
test('requires meaningful overlap and headline context', () => {
  expect(match('Vienna welcomes visitors')).toBeNull();
  expect(match('Travel news', 'Vienna has a rail problem')).toBeNull();
  expect(match('Travel news', 'Vienna rail strike continues')).not.toBeNull();
});
test('exclusions override aliases and matching is word-boundary aware', () => {
  expect(match('ÖBB walkout affects football fans')).toBeNull();
  expect(match('ÖBB walkout affects footballers')).not.toBeNull();
  expect(match('Vienna rail strike at model railway')).toBeNull();
});
test('ranks headline overlap above excerpt overlap and gives rare words more weight', () => {
  const a = article('Vienna rail talks');
  const b = article('Vienna talks', 'rail updates');
  expect(matchStory(story, a, [a, b])!.score).toBeGreaterThan(matchStory(story, b, [a, b])!.score);
});
test('deduplicates within publishers, preserves attribution across publishers, orders latest first', () => {
  const old = article('Vienna rail strike', '', { id: 'old', publishedAt: '2026-11-29T00:00:00Z' });
  const fresh = article('Vienna rail strike', '', { id: 'fresh' });
  const other = article('Vienna rail strike', '', { id: 'other', sourceId: 'orf' });
  expect(storyUpdates(story, [old, fresh, other]).map((m) => m.article.id)).toEqual(['fresh', 'other']);
});
test('validates inputs, supports deliberate single-word topics, ignores stopwords', () => {
  expect(() => createStory('', 'strike', '', '')).toThrow();
  expect(() => createStory('News', 'the and news', '', '')).toThrow();
  expect(() => createStory('News', 'x'.repeat(201), '', '')).toThrow();
  expect(matchStory(createStory('NASA', 'NASA', '', ''), article('NASA launch'), [])).not.toBeNull();
  expect(matchStory(createStory('NASA', 'NASA', '', ''), article('Nasally spoken'), [])).toBeNull();
});
test('suggestions prefer recent unread articles, diversify publishers, do not boost future dates', () => {
  const articles = [
    article('old', '', { publishedAt: '2026-11-28T00:00:00Z' }),
    article('new'),
    article('second', '', { sourceId: 'orf', publishedAt: '2026-11-29T00:00:00Z' }),
    article('read', '', { sourceId: 'nyt' }),
    article('future', '', { publishedAt: '2099-01-01T00:00:00Z' }),
  ];
  expect(suggestedHeadlines(articles, new Set(['read']), Date.parse('2026-11-30T12:00:00Z')).map((a) => a.id))
    .toEqual(['new', 'second', 'old']);
});
