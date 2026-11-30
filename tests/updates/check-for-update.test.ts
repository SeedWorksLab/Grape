import { checkForUpdate } from '../../src/updates/check-for-update';

const originalFetch = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ assets: [] }) });
});
afterEach(() => { globalThis.fetch = originalFetch; jest.useRealTimers(); });

test('checks only official latest release and omits credentials', async () => {
  expect(await checkForUpdate('0.1.0', null)).toBeNull();
  expect(globalThis.fetch).toHaveBeenCalledWith(
    'https://api.github.com/repos/SeedWorksLab/Grape/releases/latest',
    expect.objectContaining({ credentials: 'omit', signal: expect.anything() }),
  );
});
test('distinguishes no published release from network failures', async () => {
  (globalThis.fetch as jest.Mock).mockResolvedValueOnce({ status: 404, ok: false });
  await expect(checkForUpdate('0.1.0', null)).resolves.toBeNull();
  (globalThis.fetch as jest.Mock).mockResolvedValueOnce({ status: 403, ok: false });
  await expect(checkForUpdate('0.1.0', null)).rejects.toThrow();
  (globalThis.fetch as jest.Mock).mockRejectedValueOnce(new Error('offline'));
  await expect(checkForUpdate('0.1.0', null)).rejects.toThrow('offline');
});
test('times out even if fetch or JSON decoding ignores the abort signal', async () => {
  jest.useFakeTimers();
  (globalThis.fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: () => new Promise(() => {}) });
  const pending = checkForUpdate('0.1.0', null);
  const rejected = expect(pending).rejects.toThrow('timed out');
  await Promise.resolve();
  jest.advanceTimersByTime(15_000);
  await rejected;
  expect(jest.getTimerCount()).toBe(0);
});
test('does not fetch when already cancelled', async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(checkForUpdate('0.1.0', null, controller.signal)).rejects.toThrow('cancelled');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
