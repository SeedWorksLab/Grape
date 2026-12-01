import React, { isValidElement, type ReactElement } from 'react';
import { ArticleContent } from '../src/components/article-content';
import type { Article } from '../src/models/news';
jest.mock('../src/localization/language-context', () => {
  const { translate } = jest.requireActual<typeof import('../src/localization/translations')>('../src/localization/translations');
  return { useLanguage: () => ({ language: 'en', t: (key: import('../src/localization/translations').TranslationKey, params?: Record<string, string | number>) => translate('en', key, params) }) };
});
type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
const article: Article = {
  id: 'one', sourceId: 'globalvoices', sourceName: 'Global Voices', title: 'Story',
  excerpt: 'Short excerpt', publishedAt: '2026-11-30T12:00:00Z',
  url: 'https://globalvoices.org/2026/11/30/story/',
  body: { author: 'Writer', paragraphs: ['Full text paragraph', 'Second paragraph'], links: [] },
};
test('full text credits author, links original and licence before selectable native paragraphs', () => {
  const openLink = jest.fn();
  const all = elements(ArticleContent({ article, mode: 'article', openLink }));
  expect(all.find((e) => Array.isArray(e.props.children) && e.props.children.join('') === 'Global Voices · By Writer')).toBeDefined();
  const original = all.find((e) => e.props.children === 'Original article ↗')!;
  (original.props.onPress as () => void)();
  expect(openLink).toHaveBeenLastCalledWith(article.url);
  const license = all.find((e) => e.props.children === 'CC BY 3.0 · licence ↗')!;
  (license.props.onPress as () => void)();
  expect(openLink).toHaveBeenLastCalledWith('https://creativecommons.org/licenses/by/3.0/');
  expect(all.find((e) => e.props.children === 'Full text paragraph')?.props.selectable).toBe(true);
  expect(all.indexOf(original)).toBeLessThan(all.findIndex((e) => e.props.children === 'Full text paragraph'));
});
test('excerpt mode never becomes a full article and unauthorized bodies use an explicit fallback', () => {
  const short = elements(ArticleContent({ article, mode: 'excerpt', openLink: jest.fn() }));
  expect(short.some((e) => e.props.children === 'Full text paragraph')).toBe(false);
  expect(short.some((e) => e.props.children === 'Publisher feed excerpt · not an AI summary')).toBe(true);
  const fallback = elements(ArticleContent({ article: { ...article, sourceId: 'telex' }, mode: 'article', openLink: jest.fn() }));
  expect(fallback.some((e) => e.props.children === 'Full text paragraph')).toBe(false);
  expect(fallback.some((e) => e.props.children === 'Full text isn’t available in Grape for this article.')).toBe(true);
});
