import { secureSessionStorage } from '../../src/sync/secure-storage';
jest.mock('expo-secure-store', () => ({}));

test('chunked native sessions commit atomically and keys remain independent', async () => {
  const values = new Map<string, string>();
  let fail = false;
  const storage = secureSessionStorage({
    getItemAsync: async (key) => values.get(key) ?? null,
    setItemAsync: async (key, value) => {
      if (fail && !key.endsWith('session')) throw new Error('Keychain full');
      expect(value.length).toBeLessThanOrEqual(1500);
      values.set(key, value);
    },
    deleteItemAsync: async (key) => { values.delete(key); },
  });
  const session = 'x'.repeat(8000);
  await storage.setItem('session', session);
  await storage.setItem('verifier', 'pkce');
  expect(await storage.getItem('session')).toBe(session);
  expect(await storage.getItem('verifier')).toBe('pkce');
  fail = true;
  await expect(storage.setItem('session', 'new session')).rejects.toThrow('Keychain full');
  expect(await storage.getItem('session')).toBe(session);
  await storage.removeItem('verifier');
  expect(await storage.getItem('verifier')).toBeNull();
  expect(await storage.getItem('session')).toBe(session);
});

test('non-ASCII session metadata respects byte limits without splitting emoji', async () => {
  const values = new Map<string, string>();
  const storage = secureSessionStorage({
    getItemAsync: async (key) => values.get(key) ?? null,
    setItemAsync: async (key, value) => {
      expect(new TextEncoder().encode(value).length).toBeLessThanOrEqual(1500);
      values.set(key, value);
    },
    deleteItemAsync: async (key) => { values.delete(key); },
  });
  const session = '🍇日'.repeat(1000);
  await storage.setItem('session', session);
  expect(await storage.getItem('session')).toBe(session);
});
