import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { getPreference, savePreference } from '../database/today';
import { bindCloudOwner, getCloudConflicts, getCloudOwner, resolveCloudConflict, type CloudConflict } from '../database/cloud';
import { makeCloudClient, readSeedProfile, syncTransport, type CloudClient, type SeedProfile } from '../sync/client';
import { ownerKey, seedCloudConfig, validateCloudConfig, type CloudConfig } from '../sync/config';
import { secureSessionStorage } from '../sync/secure-storage';
import { synchronize } from '../sync/engine';
import type { SyncKind } from '../sync/contract';
import { notifyLocalReload } from './local-events';

interface CloudState {
  ready: boolean; busy: boolean; syncing: boolean; enabled: boolean; custom: boolean;
  config: CloudConfig; user: User | null; profile: SeedProfile | null;
  error: string | null; lastSync: string | null; conflicts: CloudConflict[];
  configure: (custom: boolean, config: CloudConfig) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  enable: (value: boolean) => Promise<void>;
  sync: () => Promise<void>;
  resolve: (kind: SyncKind, id: string, choice: 'local' | 'remote') => Promise<void>;
}
const CloudContext = createContext<CloudState | null>(null);
interface SavedCloud { config: CloudConfig; custom: boolean; enabled: boolean }

export function CloudProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [saved, setSaved] = useState<SavedCloud>({ config: seedCloudConfig(), custom: false, enabled: false });
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SeedProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<CloudConflict[]>([]);
  const client = useRef<CloudClient | null>(null);
  const active = useRef(true);
  const savedRef = useRef(saved);
  const userRef = useRef<User | null>(null);
  const lock = useRef(false);
  const running = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const profileFetched = useRef(0);
  const invalidate = useCallback(() => {
    generation.current++;
    controller.current?.abort();
  }, []);
  const getClient = useCallback(() => {
    if (!client.current) client.current = makeCloudClient(savedRef.current.config);
    return client.current;
  }, []);
  const commitSaved = useCallback((next: SavedCloud) => {
    savedRef.current = next;
    setSaved(next);
  }, []);
  const sync = useCallback(async () => {
    if (!savedRef.current.enabled || !userRef.current || running.current || lock.current) return;
    running.current = true;
    setSyncing(true);
    const epoch = generation.current;
    const request = new AbortController();
    controller.current = request;
    try {
      const identity = ownerKey(savedRef.current.config.url, userRef.current.id);
      // Binding is performed only by the explicit enable action, never silently
      // by restored credentials or an account changed underneath an active run.
      if (await getCloudOwner() !== identity) throw new Error('cloudOwnerMismatch');
      await synchronize(identity, syncTransport(getClient()), request.signal);
      if (!active.current || request.signal.aborted || epoch !== generation.current) return;
      setConflicts(await getCloudConflicts());
      notifyLocalReload();
      setLastSync(new Date().toISOString());
      setError(null);
      if (Date.now() - profileFetched.current > 5 * 60_000) {
        try {
          const next = await readSeedProfile(getClient(), request.signal);
          if (active.current && epoch === generation.current && !request.signal.aborted) {
            setProfile(next); profileFetched.current = Date.now();
          }
        } catch { /* A profile outage must not block an otherwise successful sync. */ }
      }
    } catch (caught) {
      if (active.current && !request.signal.aborted && epoch === generation.current) {
        setError(caught instanceof Error && caught.message === 'cloudOwnerMismatch' ? 'cloudOwnerMismatch' : 'cloudSyncFailed');
        setConflicts(await getCloudConflicts().catch(() => []));
        // Earlier complete pages may have merged even if a later request failed.
        notifyLocalReload();
      }
    } finally {
      running.current = false;
      if (active.current) setSyncing(false);
    }
  }, [getClient]);

  useEffect(() => {
    active.current = true;
    const epoch = generation.current;
    (async () => {
      try {
        const value = await getPreference('cloud-config') as SavedCloud | null;
        if (!active.current || generation.current !== epoch) return;
        if (value) {
          const next = { custom: value.custom === true, enabled: value.enabled === true,
            config: value.custom ? validateCloudConfig(value.config) : seedCloudConfig() };
          commitSaved(next);
          if (next.enabled) {
            const { data, error } = await getClient().auth.getSession();
            if (error) throw error;
            if (!active.current || generation.current !== epoch) return;
            if (data.session) {
              userRef.current = data.session.user; setUser(data.session.user);
              await sync();
            } else {
              commitSaved({ ...next, enabled: false });
              await savePreference('cloud-config', { ...next, enabled: false });
            }
          } else if (Platform.OS !== 'web') {
            // Restore the local account header without a refresh/profile request
            // while cloud sync is disabled. The SDK authenticates again on enable.
            const stored = await secureSessionStorage().getItem('grape-session');
            const session = stored ? JSON.parse(stored) as { user?: User } : null;
            if (active.current && epoch === generation.current && session?.user &&
                /^[0-9a-f-]{36}$/i.test(session.user.id)) {
              userRef.current = session.user; setUser(session.user);
            }
          }
        }
      } catch { if (active.current) setError('cloudLoadFailed'); }
      finally { if (active.current) setReady(true); }
    })();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync();
      else controller.current?.abort();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void sync();
    }, 30_000);
    return () => {
      active.current = false; invalidate();
      client.current?.auth.stopAutoRefresh();
      subscription.remove(); clearInterval(timer);
    };
  }, [commitSaved, getClient, invalidate, sync]);

  async function configure(custom: boolean, config: CloudConfig) {
    if (lock.current || running.current || userRef.current) throw new Error('cloudSignOutFirst');
    lock.current = true; setBusy(true);
    try {
      const next = { custom, config: validateCloudConfig(custom ? config : seedCloudConfig()), enabled: false };
      await clearSession();
      await savePreference('cloud-config', next);
      commitSaved(next);
      client.current = null; setProfile(null); setError(null);
    } finally { lock.current = false; setBusy(false); }
  }
  async function clearSession() {
    if (Platform.OS !== 'web') {
      const storage = secureSessionStorage();
      for (const key of ['grape-session', 'grape-session-user', 'grape-session-code-verifier']) await storage.removeItem(key);
    }
  }
  async function login(email: string, password: string) {
    if (lock.current || running.current) return;
    lock.current = true; setBusy(true); setError(null);
    const epoch = ++generation.current;
    try {
      const { data, error } = await getClient().auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) throw new Error('cloudLoginFailed');
      if (!active.current || epoch !== generation.current) return;
      userRef.current = data.user; setUser(data.user); setProfile(null);
      try {
        const next = await readSeedProfile(getClient());
        if (active.current && epoch === generation.current) {
          setProfile(next); profileFetched.current = Date.now();
        }
      } catch { setError('cloudProfileFailed'); }
    } finally { lock.current = false; setBusy(false); }
  }
  async function enable(value: boolean) {
    if (lock.current) return;
    // Revocation is synchronous and cancels network work even if saving fails.
    if (!value) {
      generation.current++; controller.current?.abort();
      commitSaved({ ...savedRef.current, enabled: false });
    }
    lock.current = true; setBusy(true); setError(null);
    try {
      if (value) {
        if (!userRef.current) throw new Error('cloudLoginRequired');
        await bindCloudOwner(ownerKey(savedRef.current.config.url, userRef.current.id));
      }
      const next = { ...savedRef.current, enabled: value };
      await savePreference('cloud-config', next);
      commitSaved(next);
    } finally { lock.current = false; setBusy(false); }
    if (value) await sync();
  }
  async function logout() {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    generation.current++; controller.current?.abort();
    commitSaved({ ...savedRef.current, enabled: false });
    userRef.current = null; setUser(null); setProfile(null); setConflicts([]);
    try {
      try { await savePreference('cloud-config', { ...savedRef.current, enabled: false }); }
      catch { setError('cloudOperationFailed'); }
      const old = client.current; client.current = null;
      try { await old?.auth.signOut({ scope: 'local' }); }
      finally { await clearSession(); }
    } finally { lock.current = false; setBusy(false); }
  }
  async function resolve(kind: SyncKind, id: string, choice: 'local' | 'remote') {
    if (lock.current || running.current || !userRef.current) return;
    lock.current = true; setBusy(true);
    try {
      await resolveCloudConflict(ownerKey(savedRef.current.config.url, userRef.current.id), kind, id, choice);
      setConflicts(await getCloudConflicts()); notifyLocalReload();
    } finally { lock.current = false; setBusy(false); }
    await sync();
  }
  return <CloudContext.Provider value={{
    ready, busy, syncing, enabled: saved.enabled, custom: saved.custom, config: saved.config,
    user, profile, error, lastSync, conflicts, configure, login, logout, enable, sync, resolve,
  }}>{children}</CloudContext.Provider>;
}

export function useCloud(): CloudState {
  const value = useContext(CloudContext);
  if (!value) throw new Error('CloudProvider is missing');
  return value;
}
