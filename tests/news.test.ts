import { morningGreeting, nextArticle, selectedSourceIds } from '../src/services/news';
import type { Article } from '../src/models/news';
import { SOURCES } from '../src/config/sources';

const article = { id: 'one' } as Article;
test('greets by local time', () => {
  expect(morningGreeting(7)).toBe('Good morning');
  expect(morningGreeting(12)).toBe('Good afternoon');
  expect(morningGreeting(18)).toBe('Good evening');
});
test('skips already decided stories', () => {
  expect(nextArticle([article], new Set(['one']))).toBeNull();
  expect(nextArticle([article], new Set())).toBe(article);
});
test('never contacts a publisher until explicitly selected', () => {
  expect(selectedSourceIds(SOURCES, {})).toEqual([]);
  expect(selectedSourceIds(SOURCES, { bbc: true, nyt: false })).toEqual(['bbc']);
});
