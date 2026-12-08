import { Platform } from 'react-native';
import { getPreference } from '../src/database/today';
import { readProviderDebug } from '../src/database/provider-debug';
jest.mock('../src/database/today', () => ({ getPreference: jest.fn() }));

test.each([
  ['android', null, false], ['android', 'true', false], ['android', false, false],
  ['android', true, true], ['web', true, false], ['ios', true, false],
] as const)('platform %s / stored consent %p enables extraction: %s', async (os, stored, expected) => {
  const platform = jest.replaceProperty(Platform, 'OS', os);
  try {
    jest.mocked(getPreference).mockResolvedValue(stored);
    expect(await readProviderDebug()).toBe(expected);
  } finally { platform.restore(); }
});
