import React from 'react';
import { CloudProvider } from '../../src/data/cloud-context';
import { SEED_CLOUD_URL } from '../../src/sync/config';

const mockGetPreference = jest.fn();
const mockSavePreference = jest.fn();
const mockBind = jest.fn();
const mockOwner = jest.fn();
const mockSync = jest.fn();
const mockProfile = jest.fn();
const mockSignIn = jest.fn();
const mockSignOut = jest.fn();
const mockGetSession = jest.fn();
const mockMakeClient = jest.fn();
const mockRemoveToken = jest.fn();
jest.mock('../../src/database/today', () => ({
  getPreference: (...args: unknown[]) => mockGetPreference(...args),
  savePreference: (...args: unknown[]) => mockSavePreference(...args),
}));
jest.mock('../../src/database/cloud', () => ({
  bindCloudOwner: (...args: unknown[]) => mockBind(...args),
  getCloudOwner: () => mockOwner(),
  getCloudConflicts: async () => [],
  resolveCloudConflict: jest.fn(),
}));
jest.mock('../../src/sync/client', () => ({
  makeCloudClient: (...args: unknown[]) => mockMakeClient(...args),
  readSeedProfile: (...args: unknown[]) => mockProfile(...args),
  syncTransport: () => ({}),
}));
jest.mock('../../src/sync/engine', () => ({ synchronize: (...args: unknown[]) => mockSync(...args) }));
jest.mock('../../src/sync/secure-storage', () => ({
  secureSessionStorage: () => ({ getItem: async () => null, removeItem: (...args: unknown[]) => mockRemoveToken(...args) }),
}));
const user = { id: '11111111-1111-4111-8111-111111111111', email: 'reader@example.invalid' };
const owner = `${SEED_CLOUD_URL}|${user.id}`;
let state: unknown[];
let refs: { current: unknown }[];
let index: number;
let refIndex: number;
let effect: React.EffectCallback | null;
let cleanup: ReturnType<React.EffectCallback>;
function render() {
  index = 0; refIndex = 0;
  return CloudProvider({ children: null }).props.value;
}
const flush = async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); };
async function start() {
  render(); cleanup = effect?.(); await flush(); return render();
}
beforeEach(() => {
  jest.clearAllMocks(); jest.useFakeTimers();
  state = []; refs = []; effect = null; cleanup = undefined;
  mockGetPreference.mockResolvedValue(null);
  mockSavePreference.mockResolvedValue(undefined);
  mockBind.mockResolvedValue(undefined);
  mockOwner.mockResolvedValue(owner);
  mockSync.mockResolvedValue(undefined);
  mockProfile.mockResolvedValue({ username: 'Reader', picture: null });
  mockSignIn.mockResolvedValue({ data: { user }, error: null });
  mockSignOut.mockResolvedValue({ error: null });
  mockGetSession.mockResolvedValue({ data: { session: { user } }, error: null });
  mockMakeClient.mockReturnValue({
    auth: { signInWithPassword: mockSignIn, signOut: mockSignOut,
      getSession: mockGetSession, stopAutoRefresh: jest.fn() },
  });
  mockRemoveToken.mockResolvedValue(undefined);
  jest.spyOn(React, 'useState').mockImplementation(((initial: unknown) => {
    const i = index++; if (!(i in state)) state[i] = initial;
    return [state[i], (value: unknown) => { state[i] = typeof value === 'function' ? value(state[i]) : value; }];
  }) as typeof React.useState);
  jest.spyOn(React, 'useRef').mockImplementation(((initial: unknown) => {
    const i = refIndex++; return refs[i] ?? (refs[i] = { current: initial });
  }) as typeof React.useRef);
  jest.spyOn(React, 'useCallback').mockImplementation((callback) => callback);
  jest.spyOn(React, 'useEffect').mockImplementation((callback) => { effect ??= callback; });
});
afterEach(() => {
  if (typeof cleanup === 'function') cleanup();
  jest.restoreAllMocks(); jest.useRealTimers();
});

test('fresh installation never creates a remote client or contacts auth/cloud', async () => {
  const value = await start();
  expect(value.enabled).toBe(false);
  expect(mockMakeClient).not.toHaveBeenCalled();
  expect(mockSync).not.toHaveBeenCalled();
});
test('login uses password authentication only and does not enable uploads', async () => {
  const value = await start();
  await value.login(' reader@example.invalid ', 'password');
  expect(mockSignIn).toHaveBeenCalledWith({ email: user.email, password: 'password' });
  expect(render().user).toEqual(user);
  expect(render().profile?.username).toBe('Reader');
  expect(render().enabled).toBe(false);
  expect(mockSync).not.toHaveBeenCalled();
  expect(mockSavePreference).not.toHaveBeenCalled();
});
test('explicit consent binds the library before enabling sync', async () => {
  const value = await start(); await value.login(user.email, 'password');
  await render().enable(true);
  expect(mockBind).toHaveBeenCalledWith(owner);
  expect(mockSync).toHaveBeenCalledWith(owner, {}, expect.anything());
  expect(render().enabled).toBe(true);
});
test('wrong-account binding prevents uploading another account’s local library', async () => {
  const value = await start(); await value.login(user.email, 'password');
  mockBind.mockRejectedValueOnce(new Error('cloudOwnerMismatch'));
  await expect(render().enable(true)).rejects.toThrow('cloudOwnerMismatch');
  expect(render().enabled).toBe(false);
  expect(mockSync).not.toHaveBeenCalled();
});
test('revoking consent aborts a pending sync even if saving the setting fails', async () => {
  let complete!: () => void;
  const value = await start(); await value.login(user.email, 'password');
  mockSync.mockImplementationOnce(() => new Promise<void>((resolve) => { complete = resolve; }));
  const enabling = render().enable(true);
  await flush();
  const signal = mockSync.mock.calls[0][2] as AbortSignal;
  mockSavePreference.mockRejectedValueOnce(new Error('disk full'));
  await expect(render().enable(false)).rejects.toThrow('disk full');
  expect(signal.aborted).toBe(true);
  expect(render().enabled).toBe(false);
  complete(); await enabling;
  expect(render().lastSync).toBeNull();
});
test('sign-out clears encrypted session keys and profile even if preferences cannot be saved', async () => {
  const value = await start(); await value.login(user.email, 'password');
  mockSavePreference.mockRejectedValueOnce(new Error('disk full'));
  await render().logout();
  expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  expect(mockRemoveToken).toHaveBeenCalledWith('grape-session');
  expect(render().user).toBeNull();
  expect(render().profile).toBeNull();
});
test('project switching is rejected while signed in', async () => {
  const value = await start(); await value.login(user.email, 'password');
  await expect(render().configure(true, {
    url: 'https://other.supabase.co', key: 'sb_publishable_example12345678',
  })).rejects.toThrow('cloudSignOutFirst');
});
