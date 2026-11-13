import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { MIGRATIONS } from './migrations';

let pending: Promise<SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLiteDatabase> {
  if (!pending) {
    pending = (async () => {
      const db = await openDatabaseAsync('grape.db');
      try {
        await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
        const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
        for (const migration of MIGRATIONS.filter((entry) => entry.id > (version?.user_version ?? 0))) {
          await db.withExclusiveTransactionAsync(async (transaction) => {
            await transaction.execAsync(migration.sql);
            await transaction.execAsync(`PRAGMA user_version = ${migration.id}`);
          });
        }
        return db;
      } catch (error) {
        await db.closeAsync();
        throw error;
      }
    })().catch((error: unknown) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}
