import { getAppLanguage, setAppLanguage } from '../src/database/preferences';
import { MIGRATIONS } from '../src/database/migrations';
import { LANGUAGES, LOCALES, isAppLanguage, translate } from '../src/localization/translations';

const mockFirst = jest.fn();
const mockRun = jest.fn().mockResolvedValue(undefined);
const mockTransaction = jest.fn(async (callback: (tx: { runAsync: typeof mockRun }) => Promise<void>) =>
  callback({ runAsync: mockRun })
);
jest.mock('../src/database/database', () => ({
  getDatabase: jest.fn(async () => ({ getFirstAsync: mockFirst, withExclusiveTransactionAsync: mockTransaction })),
}));

beforeEach(() => {
  mockFirst.mockReset();
  mockRun.mockClear();
  mockTransaction.mockClear();
});

test('supports English, German and Hungarian with localized interface copy and dates', () => {
  expect(LANGUAGES).toEqual(['en', 'de', 'hu']);
  expect(LOCALES).toEqual({ en: 'en-GB', de: 'de-DE', hu: 'hu-HU' });
  expect(translate('de', 'tabSettings')).toBe('Einstellungen');
  expect(translate('hu', 'tabSettings')).toBe('Beállítások');
  expect(translate('en', 'tabSettings')).toBe('Settings');
  for (const language of LANGUAGES) {
    expect(translate(language, 'languageIntro')).toMatch(/(original|Originalsprache|eredeti nyelv)/);
    expect(translate(language, 'todayOverview', { headlines: 4, saved: 2 })).toContain('4');
    expect(translate(language, 'todayOverview', { headlines: 4, saved: 2 })).toContain('2');
    expect(translate(language, 'readA11y', { title: 'Külföldi hírek' })).toContain('Külföldi hírek');
  }
});

test('uses English for missing or invalid stored preferences', async () => {
  mockFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ value: 'fr' })
    .mockResolvedValueOnce({ value: 'hu' });
  expect(await getAppLanguage()).toBe('en');
  expect(await getAppLanguage()).toBe('en');
  expect(await getAppLanguage()).toBe('hu');
  expect(isAppLanguage('fr')).toBe(false);
});

test('updates only language preference in an additive transaction, never the queue or sources', async () => {
  await setAppLanguage('de');
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(mockRun).toHaveBeenCalledTimes(1);
  expect(mockRun.mock.calls[0][0]).toContain('INSERT INTO app_preferences');
  expect(mockRun.mock.calls[0][1]).toBe('de');
  expect(MIGRATIONS.map((migration) => migration.id)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(MIGRATIONS[2].sql).toContain('CREATE TABLE IF NOT EXISTS app_preferences');
  expect(MIGRATIONS[2].sql).not.toMatch(/DROP|DELETE/i);
});
