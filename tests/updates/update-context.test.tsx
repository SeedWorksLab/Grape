import React from 'react';
import { Platform } from 'react-native';
import { UpdateProvider } from '../../src/data/update-context';

const mockGet = jest.fn();
const mockSave = jest.fn().mockResolvedValue(undefined);
const mockCheck = jest.fn();
const mockInstall = jest.fn().mockResolvedValue(undefined);
jest.mock('../../src/database/update-preferences', () => ({
  getUpdatePreferences: () => mockGet(), saveUpdatePreferences: (value: unknown) => mockSave(value),
}));
jest.mock('../../src/updates/check-for-update', () => ({
  checkForUpdate: (...args: unknown[]) => mockCheck(...args),
}));
jest.mock('../../src/updates/install-update', () => ({
  installUpdate: (value: unknown) => mockInstall(value),
}));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));

const update = {
  version: '1.2.0', url: 'https://github.com/SeedWorksLab/Grape/releases/tag/v1.2.0',
  apkUrl: 'https://github.com/SeedWorksLab/Grape/releases/download/v1.2.0/Grape.apk',
};
const platform = Object.getOwnPropertyDescriptor(Platform, 'OS')!;
let state: unknown[];
let refs: { current: unknown }[];
let index: number;
let refIndex: number;
let effect: React.EffectCallback | null;
let cleanup: ReturnType<React.EffectCallback>;
const render = () => {
  index = 0; refIndex = 0;
  return UpdateProvider({ children: null }).props.value;
};
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
async function start() {
  render();
  cleanup = effect?.();
  await flush();
  return render();
}

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  state = []; refs = []; effect = null; cleanup = undefined;
  mockGet.mockResolvedValue({ enabled: false, ignoredVersion: null });
  mockCheck.mockResolvedValue(update);
  mockSave.mockResolvedValue(undefined);
  mockInstall.mockResolvedValue(undefined);
  jest.spyOn(React, 'useState').mockImplementation(((initial: unknown) => {
    const i = index++;
    if (!(i in state)) state[i] = initial;
    return [state[i], (value: unknown) => {
      state[i] = typeof value === 'function' ? value(state[i]) : value;
    }];
  }) as typeof React.useState);
  jest.spyOn(React, 'useRef').mockImplementation(((initial: unknown) => {
    const i = refIndex++;
    return refs[i] ?? (refs[i] = { current: initial });
  }) as typeof React.useRef);
  jest.spyOn(React, 'useEffect').mockImplementation((callback) => { effect ??= callback; });
});
afterEach(() => {
  if (typeof cleanup === 'function') cleanup();
  jest.restoreAllMocks();
  Object.defineProperty(Platform, 'OS', platform);
});

test('no network check or APK download happens before opt-in or explicit action', async () => {
  const value = await start();
  expect(value.ready).toBe(true);
  expect(mockCheck).not.toHaveBeenCalled();
  expect(mockInstall).not.toHaveBeenCalled();
  await value.toggle(true);
  expect(mockSave).toHaveBeenCalledWith({ enabled: true, ignoredVersion: null });
  expect(mockCheck).toHaveBeenCalledWith('1.0.0', null, expect.anything());
  expect(render().update).toEqual(update);
  expect(mockInstall).not.toHaveBeenCalled();
});
test('startup respects ignored versions; explicit checks include them', async () => {
  mockGet.mockResolvedValue({ enabled: true, ignoredVersion: '1.2.0' });
  mockCheck.mockResolvedValueOnce(null).mockResolvedValueOnce(update);
  const value = await start();
  expect(mockCheck).toHaveBeenCalledWith('1.0.0', '1.2.0', expect.anything());
  await value.check();
  await render().ignore();
  expect(mockSave).toHaveBeenCalledWith({ enabled: true, ignoredVersion: '1.2.0' });
  expect(render().update).toBeNull();
});
test('disabling checks aborts pending work and suppresses a late prompt', async () => {
  let resolve!: (value: typeof update) => void;
  mockGet.mockResolvedValue({ enabled: true, ignoredVersion: null });
  mockCheck.mockReturnValue(new Promise((done) => { resolve = done; }));
  const value = await start();
  const signal = mockCheck.mock.calls[0][2] as AbortSignal;
  await value.toggle(false);
  expect(signal.aborted).toBe(true);
  resolve(update);
  await flush();
  expect(render().update).toBeNull();
  expect(render().enabled).toBe(false);
});
test('installation is explicit, blocks double taps, and reports handoff rather than completion', async () => {
  let finish!: () => void;
  mockInstall.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
  const value = await start();
  await value.check();
  const prompt = render();
  const pending = prompt.install();
  await prompt.install();
  expect(mockInstall).toHaveBeenCalledTimes(1);
  finish();
  await pending;
  expect(render().message).toBe('updateInstallerOpened');
  expect(render().update).toBeNull();
});
test('installation failure keeps the offer available for retry', async () => {
  const value = await start();
  await value.check();
  mockInstall.mockRejectedValueOnce(new Error('E_INSTALL_PERMISSION: permission needed'));
  await render().install();
  expect(render().message).toBe('updatePermission');
  expect(render().update).toEqual(update);
});
test('check failures remain distinguishable from no update', async () => {
  const value = await start();
  mockCheck.mockRejectedValueOnce(new Error('offline'));
  await value.check();
  expect(render().message).toBe('updateFailed');
  mockCheck.mockResolvedValueOnce(null);
  await render().check();
  expect(render().message).toBe('updateCurrent');
});
