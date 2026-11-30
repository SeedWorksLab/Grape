import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getAppLanguage, setAppLanguage } from '../database/preferences';
import { translate, type AppLanguage, type TranslationKey } from './translations';
import { subscribeLocalReload } from '../data/local-events';

interface LanguageState {
  language: AppLanguage;
  changeLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: TranslationKey, values?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>('en');
  useEffect(() => subscribeLocalReload(() => {
    void getAppLanguage().then(setLanguage).catch(() => {});
  }), []);
  useEffect(() => {
    let active = true;
    getAppLanguage().then((saved) => {
      if (active) setLanguage(saved);
    }).catch(() => { /* English remains available if local storage is unavailable. */ });
    return () => { active = false; };
  }, []);
  const changeLanguage = useCallback(async (next: AppLanguage) => {
    await setAppLanguage(next);
    setLanguage(next);
  }, []);
  const t = useCallback((key: TranslationKey, values?: Record<string, string | number>) =>
    translate(language, key, values), [language]);
  return <LanguageContext.Provider value={{ language, changeLanguage, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageState {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('LanguageProvider is missing');
  return context;
}
