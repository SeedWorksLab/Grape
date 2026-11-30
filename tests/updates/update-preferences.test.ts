import { getUpdatePreferences, saveUpdatePreferences } from '../../src/database/update-preferences';

const mockGetPreference = jest.fn();
const mockSavePreference = jest.fn();
jest.mock('../../src/database/today', () => ({
  getPreference: (key: string) => mockGetPreference(key),
  savePreference: (key: string, value: unknown) => mockSavePreference(key, value),
}));
test('startup checks are off until opted in; invalid ignored versions are discarded', async () => {
  mockGetPreference.mockResolvedValueOnce(null).mockResolvedValueOnce({ enabled: 'yes', ignoredVersion: 'bad' })
    .mockResolvedValueOnce({ enabled: true, ignoredVersion: '1.2.0' });
  expect(await getUpdatePreferences()).toEqual({ enabled: false, ignoredVersion: null });
  expect(await getUpdatePreferences()).toEqual({ enabled: false, ignoredVersion: null });
  expect(await getUpdatePreferences()).toEqual({ enabled: true, ignoredVersion: '1.2.0' });
});
test('stores settings only in a transactional app preference, not queue tables', async () => {
  await saveUpdatePreferences({ enabled: true, ignoredVersion: null });
  expect(mockSavePreference).toHaveBeenCalledWith('updates', { enabled: true, ignoredVersion: null });
});
