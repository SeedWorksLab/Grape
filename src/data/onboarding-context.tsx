import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getOnboardingStage, setOnboardingStage, type OnboardingStage } from '../database/onboarding';

interface OnboardingState {
  stage: OnboardingStage | null;
  error: boolean;
  reload: () => void;
  advance: (stage: OnboardingStage) => Promise<void>;
}
const Context = createContext<OnboardingState | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<OnboardingStage | null>(null);
  const [error, setError] = useState(false);
  const reload = useCallback(() => {
    setError(false);
    void getOnboardingStage().then(setStage).catch(() => setError(true));
  }, []);
  useEffect(() => {
    let active = true;
    void getOnboardingStage().then((saved) => {
      if (active) setStage(saved);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  const advance = useCallback(async (next: OnboardingStage) => {
    await setOnboardingStage(next);
    setStage(next);
  }, []);
  return <Context.Provider value={{ stage, error, reload, advance }}>{children}</Context.Provider>;
}

export function useOnboarding() {
  const state = useContext(Context);
  if (!state) throw new Error('OnboardingProvider is missing');
  return state;
}
