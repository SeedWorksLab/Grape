import { getDatabase } from './database';
import { isAppLanguage, type AppLanguage } from '../localization/translations';

export async function getAppLanguage(): Promise<AppLanguage> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_preferences WHERE key = ?', 'language'
  );
  return isAppLanguage(row?.value) ? row.value : 'en';
}

export async function setAppLanguage(language: AppLanguage): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO app_preferences (key, value) VALUES ('language', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`, language
    );
  });
}
