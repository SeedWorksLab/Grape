import React, { isValidElement, type ReactElement } from 'react';
import { Button, Switch } from 'react-native-paper';
import Welcome from '../src/app/welcome';
import Tutorial from '../src/app/tutorial';
import { NewsCard } from '../src/components/news-card';
import { translate, type TranslationKey } from '../src/localization/translations';

const mockAdvance = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockChangeLanguage = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockReplace }) }));
jest.mock('../src/data/onboarding-context', () => ({
  useOnboarding: () => ({ advance: mockAdvance }),
}));
jest.mock('../src/data/cloud-context', () => ({ useCloud: () => ({ user: null }) }));
jest.mock('../src/localization/language-context', () => {
  const { translate } = jest.requireActual<typeof import('../src/localization/translations')>('../src/localization/translations');
  return { useLanguage: () => ({
    language: 'en', changeLanguage: mockChangeLanguage,
    t: (key: TranslationKey) => translate('en', key),
  }) };
});

type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
function button(tree: React.ReactNode, key: TranslationKey) {
  return elements(tree).find((e) => e.type === Button && e.props.children === translate('en', key))!;
}
function state<T>(value: T) {
  const setter = jest.fn();
  jest.spyOn(React, 'useState').mockReturnValueOnce([value, setter]);
  return setter;
}
function tutorial(index: number, decision: string | null = null) {
  state(index); const select = state(false); const choose = state(decision);
  state(false); const error = state(false);
  return { tree: Tutorial(), select, choose, error };
}
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(React, 'useRef').mockReturnValue({ current: false });
  mockAdvance.mockResolvedValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

test('welcome offers optional login without advancing, and persists before opening the tour', async () => {
  state(false); state(false);
  const tree = Welcome();
  (button(tree, 'welcomeAccount').props.onPress as () => void)();
  expect(mockPush).toHaveBeenCalledWith('/settings/account');
  expect(mockAdvance).not.toHaveBeenCalled();
  (button(tree, 'welcomeContinue').props.onPress as () => void)();
  await Promise.resolve(); await Promise.resolve();
  expect(mockAdvance).toHaveBeenCalledWith('tutorial');
  expect(mockReplace).toHaveBeenCalledWith('/tutorial');
});

test('source practice changes only component state', () => {
  const { tree, select } = tutorial(0);
  const row = elements(tree).find((e) => typeof e.props.right === 'function')!;
  const toggle = (row.props.right as () => Element)();
  expect(toggle.type).toBe(Switch);
  (toggle.props.onValueChange as (value: boolean) => void)(true);
  expect(select).toHaveBeenCalledWith(true);
  expect(mockAdvance).not.toHaveBeenCalled();
});

test('Discover practice uses real card controls but only a local decision callback', () => {
  const { tree, choose } = tutorial(1);
  const card = elements(tree).find((e) => e.type === NewsCard)!;
  expect(card.props.practice).toBe(true);
  (card.props.onChoose as (decision: string) => void)('excerpt');
  expect(choose).toHaveBeenCalledWith('excerpt');
  expect(mockAdvance).not.toHaveBeenCalled();
});

test('practice queue reflects a saved excerpt', () => {
  const { tree } = tutorial(2, 'excerpt');
  expect(elements(tree).some((e) => e.props.children === translate('en', 'tourDemoExcerpt'))).toBe(true);
});

test('skipping saves completion; failures leave the tour open for retry', async () => {
  mockAdvance.mockRejectedValueOnce(new Error('disk full'));
  const { tree, error } = tutorial(0);
  (button(tree, 'tourSkip').props.onPress as () => void)();
  await Promise.resolve(); await Promise.resolve();
  expect(mockAdvance).toHaveBeenCalledWith('done');
  expect(error).toHaveBeenLastCalledWith(true);
  expect(mockReplace).not.toHaveBeenCalled();
});

test('finishing returns to Today after saving completion', async () => {
  const { tree } = tutorial(3);
  (button(tree, 'tourDone').props.onPress as () => void)();
  await Promise.resolve(); await Promise.resolve();
  expect(mockAdvance).toHaveBeenCalledWith('done');
  expect(mockReplace).toHaveBeenCalledWith('/');
});
