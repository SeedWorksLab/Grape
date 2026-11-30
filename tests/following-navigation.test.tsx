import React, { isValidElement, type ReactElement } from 'react';
import { FollowingSection, FollowArticleButton, FollowStoryForm } from '../src/components/following';
import { FollowedTopicsSettings } from '../src/components/settings-following';
import FollowingSettings from '../src/app/settings/following';
import { createStory } from '../src/services/topics';
import type { Article } from '../src/models/news';
import { translate, type TranslationKey } from '../src/localization/translations';

const mockPush = jest.fn();
const mockRemove = jest.fn().mockResolvedValue(undefined);
const mockParams = { title: 'Vienna rail strike' };
const mockStory = createStory('Rail strike', 'Vienna rail strike', 'ÖBB walkout', 'football');
const mockArticle: Article = {
  id: 'one', title: 'Vienna rail strike ends', excerpt: '', sourceId: 'orf', sourceName: 'ORF',
  url: 'https://orf.at/stories/1', publishedAt: '2026-11-30T08:00:00Z',
};
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }), useLocalSearchParams: () => mockParams,
}));
jest.mock('../src/data/today-context', () => ({
  useToday: () => ({ stories: [mockStory], ready: true, storageError: false, removeStory: mockRemove }),
}));
jest.mock('../src/data/news-context', () => ({
  useNews: () => ({ articles: [mockArticle] }),
}));
jest.mock('../src/localization/language-context', () => {
  const { translate } = jest.requireActual<typeof import('../src/localization/translations')>('../src/localization/translations');
  return { useLanguage: () => ({
    t: (key: TranslationKey, values?: Record<string, string | number>) => translate('en', key, values),
  }) };
});
type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(React, 'useMemo').mockImplementation((callback) => callback());
});
afterEach(() => jest.restoreAllMocks());

test('home Following heading links to Settings; matched articles have no management controls', () => {
  const tree = elements(FollowingSection());
  const title = tree.find((element) => element.props.testID === 'following-settings-link')!;
  expect(title.props.accessibilityRole).toBe('link');
  (title.props.onPress as () => void)();
  expect(mockPush).toHaveBeenCalledWith('/settings/following');
  expect(tree.some((element) => element.props.article === mockArticle)).toBe(true);
  expect(tree.some((element) => element.type === FollowStoryForm)).toBe(false);
  expect(tree.filter((element) => typeof element.props.onPress === 'function')).toHaveLength(1);
  expect(mockRemove).not.toHaveBeenCalled();
});
test('following a Discover headline opens settings rather than a home dialog', () => {
  const button = FollowArticleButton({ title: 'Vienna rail strike' });
  button.props.onPress();
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/settings/following', params: { title: 'Vienna rail strike' },
  });
});
test('the dedicated route passes a bounded headline seed to management', () => {
  const tree = elements(FollowingSettings());
  expect(tree.some((element) => element.type === FollowedTopicsSettings &&
    element.props.initialTitle === 'Vienna rail strike')).toBe(true);
});
test('settings lists topics and allows unfollowing without any queue operation', async () => {
  jest.spyOn(React, 'useState')
    .mockReturnValueOnce([false, jest.fn()]).mockReturnValueOnce([null, jest.fn()])
    .mockReturnValueOnce([null, jest.fn()]).mockReturnValueOnce([false, jest.fn()])
    .mockReturnValueOnce(['', jest.fn()]);
  const tree = elements(FollowedTopicsSettings({}));
  const remove = tree.find((element) => element.props.children === translate('en', 'followRemove', { name: mockStory.name }))!;
  (remove.props.onPress as () => void)();
  await Promise.resolve();
  expect(mockRemove).toHaveBeenCalledWith(mockStory.id);
  expect(tree.some((element) => element.props.children === mockStory.name)).toBe(true);
});
test('editing a topic keeps its existing rules in the settings form', () => {
  jest.spyOn(React, 'useState')
    .mockReturnValueOnce([false, jest.fn()]).mockReturnValueOnce([null, jest.fn()])
    .mockReturnValueOnce([mockStory.id, jest.fn()]).mockReturnValueOnce([false, jest.fn()])
    .mockReturnValueOnce(['', jest.fn()]);
  const tree = elements(FollowedTopicsSettings({}));
  expect(tree.some((element) => element.type === FollowStoryForm && element.props.existing === mockStory)).toBe(true);
});
