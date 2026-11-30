import * as SecureStore from 'expo-secure-store';

// Commit a generation's manifest last, so an interrupted token write never
// replaces a complete session with a partial one. Avoid SecureStore size limits.
export interface SecretStore {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}
export function secureSessionStorage(store: SecretStore = SecureStore) {
  const prefix = (key: string) => {
    if (!/^[a-zA-Z0-9._-]{1,200}$/.test(key)) throw new Error('Invalid session key');
    return `grape_auth_${key}`;
  };
  async function manifest(key: string): Promise<{ generation: string; count: number } | null> {
    const value = await store.getItemAsync(prefix(key));
    if (!value) return null;
    const parsed = JSON.parse(value) as { generation: string; count: number };
    if (!/^[a-z0-9_-]+$/.test(parsed.generation) || !Number.isInteger(parsed.count) ||
        parsed.count < 1 || parsed.count > 100) throw new Error('Invalid session storage');
    return parsed;
  }
  const chunkKey = (key: string, generation: string, i: number) => `${prefix(key)}_${generation}_${i}`;
  return {
    async getItem(key: string): Promise<string | null> {
      const current = await manifest(key);
      if (!current) return null;
      const chunks = await Promise.all(Array.from({ length: current.count }, (_, i) =>
        store.getItemAsync(chunkKey(key, current.generation, i))));
      if (chunks.some((chunk) => chunk === null)) throw new Error('Incomplete session storage');
      return chunks.join('');
    },
    async setItem(key: string, value: string): Promise<void> {
      if (value.length > 100_000) throw new Error('Session too large');
      const old = await manifest(key);
      const generation = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const chunks: string[] = [];
      let chunk = ''; let bytes = 0;
      for (const character of value) {
        const point = character.codePointAt(0)!;
        const size = point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
        if (bytes + size > 1500) { chunks.push(chunk); chunk = ''; bytes = 0; }
        chunk += character; bytes += size;
      }
      chunks.push(chunk);
      const count = chunks.length;
      if (count > 100) throw new Error('Session too large');
      try {
        for (let i = 0; i < count; i++) {
          await store.setItemAsync(chunkKey(key, generation, i), chunks[i]);
        }
        await store.setItemAsync(prefix(key), JSON.stringify({ generation, count }));
      } catch (error) {
        await Promise.all(Array.from({ length: count }, (_, i) =>
          store.deleteItemAsync(chunkKey(key, generation, i)).catch(() => {})));
        throw error;
      }
      if (old) await Promise.all(Array.from({ length: old.count }, (_, i) =>
        store.deleteItemAsync(chunkKey(key, old.generation, i)).catch(() => {})));
    },
    async removeItem(key: string): Promise<void> {
      let old: Awaited<ReturnType<typeof manifest>> = null;
      try { old = await manifest(key); }
      catch {
        // Logout/configuration must still be able to discard a damaged session
        // manifest; never fall back to plaintext or reset the app database.
        await store.deleteItemAsync(prefix(key));
        return;
      }
      await store.deleteItemAsync(prefix(key));
      if (old) await Promise.all(Array.from({ length: old.count }, (_, i) =>
        store.deleteItemAsync(chunkKey(key, old.generation, i)).catch(() => {})));
    },
  };
}
