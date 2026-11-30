import { boundedCloudFetch, readSeedProfile } from '../../src/sync/client';
import type { CloudClient } from '../../src/sync/client';
jest.mock('expo-secure-store', () => ({}));
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; jest.useRealTimers(); });

test('cloud requests omit ambient credentials and reject redirects', async () => {
  globalThis.fetch = jest.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
  const response = await boundedCloudFetch('https://project.supabase.co/rest/v1/rpc/grape_profile');
  expect(await response.json()).toEqual({ ok: true });
  expect(globalThis.fetch).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    credentials: 'omit', redirect: 'error',
  }));
});
test('the deadline covers stalled response-body decoding, not just headers', async () => {
  jest.useFakeTimers();
  globalThis.fetch = jest.fn().mockResolvedValue({
    headers: new Headers(), text: () => new Promise(() => {}), status: 200,
  });
  const pending = boundedCloudFetch('https://project.supabase.co/rest/v1/rpc/grape_profile');
  const rejected = expect(pending).rejects.toThrow('timed out');
  await Promise.resolve(); jest.advanceTimersByTime(15_000); await rejected;
  expect(jest.getTimerCount()).toBe(0);
});
test('account pictures must be processed PNG data, never third-party URLs', async () => {
  const client = { rpc: jest.fn().mockResolvedValue({
    data: { username: 'Reader', picture: 'https://tracking.example/avatar.png' }, error: null,
  }) } as unknown as CloudClient;
  await expect(readSeedProfile(client)).rejects.toThrow('Invalid account profile');
});
