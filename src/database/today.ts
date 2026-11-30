import { getDatabase } from './database';
import type { FollowedStory } from '../models/today';

export async function getPreference(key: string): Promise<unknown> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_preferences WHERE key = ?', key);
  return row ? JSON.parse(row.value) : null;
}

export async function savePreference(key: string, value: unknown): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      'INSERT INTO app_preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key, JSON.stringify(value)
    );
  });
}

export async function getStories(): Promise<FollowedStory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ data: string }>('SELECT data FROM followed_stories ORDER BY rowid');
  return rows.map((row) => JSON.parse(row.data) as FollowedStory);
}

export async function saveStory(story: FollowedStory): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      'INSERT INTO followed_stories (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
      story.id, JSON.stringify(story)
    );
  });
}

export async function deleteStory(id: string): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync('DELETE FROM followed_stories WHERE id = ?', id);
  });
}
