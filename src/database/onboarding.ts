import { getDatabase } from './database';

export type OnboardingStage = 'welcome' | 'tutorial' | 'done';

export async function getOnboardingStage(): Promise<OnboardingStage> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_preferences WHERE key = ?', 'onboarding'
  );
  return row?.value === 'done' || row?.value === 'tutorial' ? row.value : 'welcome';
}

export async function setOnboardingStage(stage: OnboardingStage): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO app_preferences (key, value) VALUES ('onboarding', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`, stage
    );
  });
}
