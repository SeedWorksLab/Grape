import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getUpdatePreferences, saveUpdatePreferences, type UpdatePreferences } from '../database/update-preferences';
import { checkForUpdate } from '../updates/check-for-update';
import { installUpdate } from '../updates/install-update';
import type { AppUpdate } from '../updates/update-policy';
import type { TranslationKey } from '../localization/translations';

interface UpdateState {
  ready: boolean;
  enabled: boolean;
  update: AppUpdate | null;
  checking: boolean;
  installing: boolean;
  saving: boolean;
  message: TranslationKey | null;
  toggle: (enabled: boolean) => Promise<void>;
  check: () => Promise<void>;
  dismiss: () => void;
  ignore: () => Promise<void>;
  install: () => Promise<void>;
  clearMessage: () => void;
}
const UpdateContext = createContext<UpdateState | null>(null);
const VERSION = Constants.expoConfig?.version ?? '';

export function UpdateProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<UpdatePreferences>({ enabled: false, ignoredVersion: null });
  const [ready, setReady] = useState(false);
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<TranslationKey | null>(null);
  const request = useRef<AbortController | null>(null);
  const lock = useRef(false);
  const installLock = useRef(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    request.current = controller;
    getUpdatePreferences().then(async (saved) => {
      if (!active) return;
      setPrefs(saved);
      setReady(true);
      if (!saved.enabled || Platform.OS !== 'android') return;
      setChecking(true);
      try {
        const next = await checkForUpdate(VERSION, saved.ignoredVersion, controller.signal);
        if (active && !controller.signal.aborted) setUpdate(next);
      } catch { /* Startup checks are quiet; manual checks expose failures. */ }
      finally { if (active && request.current === controller) setChecking(false); }
    }).catch(() => { if (active) setMessage('updateSaveFailed'); });
    return () => { active = false; controller.abort(); request.current?.abort(); };
  }, []);

  async function check() {
    if (installLock.current || lock.current) return;
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setChecking(true);
    setMessage(null);
    try {
      // Explicit checks include a version previously ignored by the user.
      const next = await checkForUpdate(VERSION, null, controller.signal);
      if (controller.signal.aborted) return;
      setUpdate(next);
      if (!next) setMessage('updateCurrent');
    } catch { if (!controller.signal.aborted) setMessage('updateFailed'); }
    finally { if (request.current === controller) setChecking(false); }
  }
  async function toggle(enabled: boolean) {
    if (!ready || lock.current) return;
    lock.current = true;
    setSaving(true);
    request.current?.abort();
    setChecking(false);
    const next = { ...prefs, enabled };
    if (!enabled) { setPrefs(next); setUpdate(null); }
    try {
      await saveUpdatePreferences(next);
      setPrefs(next);
      setMessage(null);
    } catch { setMessage('updateSaveFailed'); }
    finally { lock.current = false; setSaving(false); }
    if (enabled) await check();
  }
  async function ignore() {
    if (!update || lock.current || installLock.current) return;
    lock.current = true;
    setSaving(true);
    try {
      const next = { ...prefs, ignoredVersion: update.version };
      await saveUpdatePreferences(next);
      setPrefs(next);
      setUpdate(null);
    } catch { setMessage('updateSaveFailed'); }
    finally { lock.current = false; setSaving(false); }
  }
  async function install() {
    if (!update || installLock.current) return;
    if (Platform.OS !== 'android') { setMessage('updateUnsupported'); return; }
    installLock.current = true;
    setInstalling(true);
    setMessage(null);
    try {
      await installUpdate(update);
      setUpdate(null);
      setMessage('updateInstallerOpened');
    } catch (error) {
      setMessage(error instanceof Error && error.message.includes('E_INSTALL_PERMISSION') ? 'updatePermission' : 'updateInstallFailed');
    } finally { installLock.current = false; setInstalling(false); }
  }
  return <UpdateContext.Provider value={{
    ready, enabled: prefs.enabled, update, checking, installing, saving, message,
    toggle, check, ignore, install, clearMessage: () => setMessage(null),
    dismiss: () => { if (!installLock.current) setUpdate(null); },
  }}>{children}</UpdateContext.Provider>;
}

export function useUpdates(): UpdateState {
  const state = useContext(UpdateContext);
  if (!state) throw new Error('UpdateProvider is missing');
  return state;
}
