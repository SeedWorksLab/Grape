import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { readProviderDebug, saveProviderDebug, supportsProviderDebug } from '../database/provider-debug';

const Context = createContext<{
  enabled: boolean; busy: boolean; error: boolean; change: (next: boolean) => Promise<void>;
} | null>(null);

export function ProviderDebugPreference({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const writing = useRef(false);
  useEffect(() => {
    let active = true;
    readProviderDebug().then(value => { if (active) setEnabled(value); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function change(next: boolean) {
    if (!supportsProviderDebug() || busy || writing.current) return;
    writing.current = true;
    setBusy(true);
    setError(false);
    try {
      await saveProviderDebug(next);
      setEnabled(next);
    } catch { setError(true); }
    finally { writing.current = false; setBusy(false); }
  }
  return <Context.Provider value={{ enabled, busy, error, change }}>{children}</Context.Provider>;
}

export function useProviderDebug() {
  const value = useContext(Context);
  if (!value) throw new Error('ProviderDebugPreference is missing');
  return value;
}
