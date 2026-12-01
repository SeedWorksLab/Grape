import { getOnboardingStage, setOnboardingStage } from '../src/database/onboarding';
import { LANGUAGES, translate } from '../src/localization/translations';
import { onboardingEn } from '../src/localization/onboarding';

const mockFirst = jest.fn();
const mockRun = jest.fn().mockResolvedValue(undefined);
const mockTransaction = jest.fn(async (action: (tx: { runAsync: typeof mockRun }) => Promise<void>) =>
  action({ runAsync: mockRun }));
jest.mock('../src/database/database', () => ({
  getDatabase: jest.fn(async () => ({ getFirstAsync: mockFirst, withExclusiveTransactionAsync: mockTransaction })),
}));
beforeEach(() => jest.clearAllMocks());

test('new installs start at welcome; interrupted tours resume; completion persists', async () => {
  for (const [value, expected] of [[undefined, 'welcome'], ['invalid', 'welcome'],
    ['tutorial', 'tutorial'], ['done', 'done']] as const) {
    mockFirst.mockResolvedValueOnce(value ? { value } : null);
    expect(await getOnboardingStage()).toBe(expected);
  }
});

test.each(['tutorial', 'done'] as const)('writes %s transactionally without touching other preferences or news', async (stage) => {
  await setOnboardingStage(stage);
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(mockRun).toHaveBeenCalledTimes(1);
  expect(mockRun.mock.calls[0]).toEqual([expect.stringContaining("VALUES ('onboarding', ?)"), stage]);
  expect(mockRun.mock.calls[0][0]).not.toMatch(/DELETE|DROP|queue|source|language/i);
});

test('storage failures propagate instead of claiming onboarding is complete', async () => {
  mockRun.mockRejectedValueOnce(new Error('disk full'));
  await expect(setOnboardingStage('done')).rejects.toThrow('disk full');
});

test.each(LANGUAGES)('welcome and tour copy is available in %s', (language) => {
  for (const key of Object.keys(onboardingEn) as (keyof typeof onboardingEn)[]) {
    expect(translate(language, key)).toBeTruthy();
    expect(translate(language, key)).not.toBe(key);
  }
});
