import React, { isValidElement, type ReactElement } from 'react';
import Settings from '../src/app/(tabs)/settings';
import TodaySettings from '../src/app/settings/today';
import SourcesSettings from '../src/app/settings/sources';
import LanguageSettings from '../src/app/settings/language';
import AboutSettings from '../src/app/settings/about';
import { WeatherSettingsPanel } from '../src/components/weather';
import { SettingsSources } from '../src/components/settings-sources';
import { LANGUAGES, translate, type AppLanguage, type TranslationKey } from '../src/localization/translations';

const mockPush = jest.fn();
const mockChangeLanguage = jest.fn();
let mockLanguage: AppLanguage = 'en';
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../src/localization/language-context', () => {
  const { translate } = jest.requireActual<typeof import('../src/localization/translations')>('../src/localization/translations');
  return {
    useLanguage: () => ({
      language: mockLanguage,
      changeLanguage: mockChangeLanguage,
      t: (key: TranslationKey) => translate(mockLanguage, key),
    }),
  };
});

// Inspect the screen's element tree without mounting providers or starting network effects.
type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
function byTestId(tree: React.ReactNode, id: string): Element {
  const found = elements(tree).find((element) => element.props.testID === id);
  if (!found) throw new Error(`Missing ${id}`);
  return found;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLanguage = 'en';
  mockChangeLanguage.mockResolvedValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

test.each(LANGUAGES)('settings is a localized stacked menu with independent destinations (%s)', (language) => {
  mockLanguage = language;
  const tree = Settings();
  const routes: [string, TranslationKey, string][] = [
    ['today', 'sectionToday', '/settings/today'],
    ['following', 'following', '/settings/following'],
    ['sources', 'sectionSources', '/settings/sources'],
    ['language', 'sectionLanguage', '/settings/language'],
    ['updates', 'aboutUpdates', '/updates'],
    ['about', 'sectionAbout', '/settings/about'],
    ['tutorial', 'tutorial', '/tutorial'],
  ];
  expect(elements(tree).filter((element) => typeof element.props.onPress === 'function')).toHaveLength(7);
  for (const [id, key, route] of routes) {
    const row = byTestId(tree, `settings-${id}`);
    expect(row.props.title).toBe(translate(language, key));
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityLabel).toBe(translate(language, key));
    expect(row.props.description).toBeUndefined();
    expect(row.props.left).toBeInstanceOf(Function);
    expect(row.props.right).toBeInstanceOf(Function);
    (row.props.onPress as () => void)();
    expect(mockPush).toHaveBeenLastCalledWith(route);
  }
  const preferences = byTestId(tree, 'settings-preferences-group');
  expect(elements(preferences).filter((element) => element.props.onPress)).toHaveLength(4);
  const information = byTestId(tree, 'settings-information-group');
  expect(elements(information).filter((element) => element.props.onPress)).toHaveLength(3);
  expect(elements(tree).some((element) => element.type === WeatherSettingsPanel || element.type === SettingsSources)).toBe(false);
});

test('sources and Today preserve their working controls on separate pages', () => {
  const today = TodaySettings();
  const sources = SourcesSettings();
  expect(today.props.title).toBe('Today');
  expect(sources.props.title).toBe('Sources');
  expect(elements(today).some((element) => element.type === WeatherSettingsPanel)).toBe(true);
  expect(elements(sources).some((element) => element.type === SettingsSources)).toBe(true);
});

test('language controls still persist changes on their dedicated page', async () => {
  const setSaving = jest.fn();
  const setError = jest.fn();
  jest.spyOn(React, 'useState').mockReturnValueOnce([false, setSaving]).mockReturnValueOnce([false, setError]);
  jest.spyOn(React, 'useRef').mockReturnValue({ current: false });
  const tree = LanguageSettings();
  const group = elements(tree).find((element) => typeof element.props.onValueChange === 'function')!;
  expect(group.props.value).toBe('en');
  expect(elements(tree).filter((element) => element.props.value && element.props.label)).toHaveLength(3);
  (group.props.onValueChange as (value: string) => void)('de');
  await Promise.resolve();
  expect(mockChangeLanguage).toHaveBeenCalledWith('de');
  expect(setSaving).toHaveBeenLastCalledWith(false);
});

test('language failures remain visible instead of pretending the preference was saved', async () => {
  const setError = jest.fn();
  jest.spyOn(React, 'useState').mockReturnValueOnce([false, jest.fn()]).mockReturnValueOnce([false, setError]);
  jest.spyOn(React, 'useRef').mockReturnValue({ current: false });
  mockChangeLanguage.mockRejectedValueOnce(new Error('disk full'));
  const group = elements(LanguageSettings()).find((element) => typeof element.props.onValueChange === 'function')!;
  (group.props.onValueChange as (value: string) => void)('hu');
  await Promise.resolve();
  expect(setError).toHaveBeenLastCalledWith(true);
});

test('About retains build details and the official release entry point', () => {
  const tree = AboutSettings();
  const all = elements(tree);
  for (const key of ['aboutVersion', 'aboutBuildNumber', 'aboutPlatform', 'aboutIdentifier'] as const) {
    expect(all.some((element) => element.props.title === translate('en', key))).toBe(true);
  }
  const updates = all.find((element) => typeof element.props.onPress === 'function')!;
  (updates.props.onPress as () => void)();
  expect(mockPush).toHaveBeenCalledWith('/updates');
  for (const language of LANGUAGES) {
    expect(translate(language, 'aboutIntro').length).toBeLessThan(70);
    expect(translate(language, 'updatesEyebrow')).toBe('Grape · SeedWorks Lab');
    expect(translate(language, 'aboutPrivacy')).toBeTruthy();
  }
});
