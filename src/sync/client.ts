import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { secureSessionStorage } from './secure-storage';
import { validateCloudConfig, type CloudConfig } from './config';
import type { SyncTransport } from './engine';

export type CloudClient = ReturnType<typeof makeCloudClient>;
export async function boundedCloudFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  init?.signal?.addEventListener('abort', cancel);
  if (init?.signal?.aborted) controller.abort();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { cancel(); reject(new Error('Cloud request timed out')); }, 15_000);
  });
  try {
    if (controller.signal.aborted) throw new Error('Cloud request cancelled');
    return await Promise.race([deadline, (async () => {
      const response = await fetch(input, {
        ...init, signal: controller.signal, credentials: 'omit', redirect: 'error',
      });
      if (Number(response.headers.get('content-length')) > 4_000_000) throw new Error('Cloud response too large');
      const body = await response.text();
      if (body.length > 4_000_000) throw new Error('Cloud response too large');
      return new Response(response.status === 204 ? null : body, {
        status: response.status, statusText: response.statusText, headers: response.headers,
      });
    })()]);
  } finally {
    cancel();
    clearTimeout(timer);
    init?.signal?.removeEventListener('abort', cancel);
  }
}
export function makeCloudClient(input: CloudConfig) {
  const config = validateCloudConfig(input);
  return createClient(config.url, config.key, {
    db: { schema: 'grape' },
    auth: {
      storage: Platform.OS === 'web' ? undefined : secureSessionStorage(),
      storageKey: 'grape-session',
      persistSession: Platform.OS !== 'web',
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: boundedCloudFetch },
  });
}
export function syncTransport(client: CloudClient): SyncTransport {
  return {
    async rpc(name, args, signal) {
      const { data, error } = await client.rpc(name, args).abortSignal(signal);
      if (error) throw new Error('Cloud sync request failed');
      return data;
    },
  };
}
export interface SeedProfile { username: string | null; picture: string | null }
export async function readSeedProfile(client: CloudClient, signal?: AbortSignal): Promise<SeedProfile> {
  const query = client.rpc('grape_profile');
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error || !data || typeof data !== 'object') throw new Error('Cloud profile unavailable');
  const value = data as Record<string, unknown>;
  if (!(value.username === null || typeof value.username === 'string' && value.username.length <= 160) ||
      !(value.picture === null || typeof value.picture === 'string' &&
        value.picture.length <= 350_000 && /^data:image\/png;base64,[A-Za-z0-9+/=\r\n]+$/.test(value.picture))) {
    throw new Error('Invalid account profile');
  }
  return { username: value.username as string | null, picture: value.picture as string | null };
}
