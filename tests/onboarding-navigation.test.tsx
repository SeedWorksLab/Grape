import React, { isValidElement, type ReactElement } from 'react';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import TabsLayout from '../src/app/(tabs)/_layout';
import { Page } from '../src/components/page';
import { useOnboarding } from '../src/data/onboarding-context';
import { type TranslationKey } from '../src/localization/translations';

jest.mock('expo-router', () => {
  const Tabs = Object.assign(() => null, { Screen: () => null });
  return { Tabs, Redirect: () => null };
});
jest.mock('../src/data/onboarding-context', () => ({ useOnboarding: jest.fn() }));
jest.mock('../src/theme', () => ({ useGrapeTheme: () => ({ colors: {
  background: '#fff', primary: '#630', surface: '#eee', onBackground: '#111', outline: '#999',
} }) }));
jest.mock('../src/localization/language-context', () => ({
  useLanguage: () => ({ t: (key: TranslationKey) => key }),
}));

type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
const reload = jest.fn();
beforeEach(() => {
  jest.mocked(useOnboarding).mockReturnValue({
    stage: 'done', error: false, reload, advance: jest.fn(),
  });
});

test.each(['welcome', 'tutorial'] as const)('incomplete onboarding routes to %s', (stage) => {
  jest.mocked(useOnboarding).mockReturnValue({ stage, error: false, reload, advance: jest.fn() });
  const tree = TabsLayout();
  expect(tree.type).toBe(Redirect);
  expect(tree.props.href).toBe(`/${stage}`);
});

test('completed onboarding leaves tabs inside the top safe area without doubling the bottom inset', () => {
  const tree = TabsLayout();
  expect(tree.type).toBe(SafeAreaView);
  expect(tree.props.edges).toEqual(['top', 'left', 'right']);
  expect(elements(tree).some((e) => e.type === Redirect)).toBe(false);
});

test('storage read failure offers retry instead of overwriting progress', () => {
  jest.mocked(useOnboarding).mockReturnValue({ stage: null, error: true, reload, advance: jest.fn() });
  const retry = elements(TabsLayout()).find((e) => e.type === Button)!;
  (retry.props.onPress as () => void)();
  expect(reload).toHaveBeenCalled();
});

test('shared pages retain a generous gap below the safe area or native header', () => {
  const tree = Page({ eyebrow: 'Today', title: 'Hello', children: null });
  expect(StyleSheet.flatten(tree.props.contentContainerStyle).paddingTop).toBe(36);
});
