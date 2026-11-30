import type { SQLiteDatabase } from 'expo-sqlite';
import { getDatabase } from './database';
import { canonical, mergeAction, recordKey, same, validateRemote, validateValue,
  type PendingRecord, type RemoteRecord, type SyncKind, type SyncValue } from '../sync/contract';
import { parseWeatherSettings } from '../services/weather';
import type { Article } from '../models/news';

type BaseRow = { kind: SyncKind; id: string; payload: string; revision: number };
export type CloudConflict = {
  kind: SyncKind; id: string; local_payload: string; remote_payload: string; remote_revision: number;
};

async function assertOwner(db: SQLiteDatabase, owner: string) {
  const state = await db.getFirstAsync<{ owner: string }>('SELECT owner FROM cloud_state WHERE singleton = 1');
  if (!state || state.owner !== owner) throw new Error('cloudOwnerMismatch');
}
export async function bindCloudOwner(owner: string): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync('INSERT OR IGNORE INTO cloud_state (singleton, owner) VALUES (1, ?)', owner);
    await assertOwner(tx, owner);
  });
}
export async function getCloudOwner(): Promise<string | null> {
  const db = await getDatabase();
  return (await db.getFirstAsync<{ owner: string }>('SELECT owner FROM cloud_state WHERE singleton = 1'))?.owner ?? null;
}

// Read live rows in a transaction, rather than requiring every current/future UI
// writer to remember a second outbox write. Diffs against durable baselines survive
// restarts, offline edits and changes made while a network request is in flight.
export async function collectLocal(db: SQLiteDatabase): Promise<Map<string, SyncValue>> {
  const values: SyncValue[] = [];
  const prefs = await db.getAllAsync<{ key: string; value: string }>(
    "SELECT key, value FROM app_preferences WHERE key IN ('language', 'weather')"
  );
  for (const row of prefs) {
    if (row.key === 'language') values.push({ kind: 'preference', id: 'language', data: row.value });
    else values.push({ kind: 'preference', id: 'weather-city', data: parseWeatherSettings(JSON.parse(row.value)).city });
  }
  for (const row of await db.getAllAsync<{ source_id: string; enabled: number }>('SELECT * FROM source_preferences')) {
    values.push({ kind: 'source', id: row.source_id, data: row.enabled === 1 });
  }
  for (const row of await db.getAllAsync<{ id: string; name: string; feed_url: string; article_host: string }>('SELECT * FROM custom_sources')) {
    values.push({ kind: 'publisher', id: row.id, data: { name: row.name, feedUrl: row.feed_url, articleHost: row.article_host } });
  }
  for (const row of await db.getAllAsync<{ id: string; data: string }>('SELECT * FROM followed_stories')) {
    values.push({ kind: 'topic', id: row.id, data: JSON.parse(row.data) });
  }
  const decisions = await db.getAllAsync<{
    id: string; source_id: string; source_name: string; title: string; excerpt: string;
    url: string; published_at: string | null; decision: string; decided_at: string;
  }>('SELECT a.*, d.decision, d.decided_at FROM decisions d JOIN articles a ON a.id = d.article_id');
  for (const row of decisions) {
    values.push({ kind: 'decision', id: row.id, data: {
      decision: row.decision, decidedAt: row.decided_at,
      article: { id: row.id, sourceId: row.source_id, sourceName: row.source_name, title: row.title,
        excerpt: row.excerpt, url: row.url, publishedAt: row.published_at },
    } });
  }
  return new Map(values.map((value) => [recordKey(value), validateValue(value)]));
}

export async function pendingCloudRecords(owner: string): Promise<PendingRecord[]> {
  const db = await getDatabase();
  let result: PendingRecord[] = [];
  await db.withExclusiveTransactionAsync(async (tx) => {
    await assertOwner(tx, owner);
    const current = await collectLocal(tx);
    const bases = await tx.getAllAsync<BaseRow>('SELECT * FROM cloud_records');
    const conflicted = new Set((await tx.getAllAsync<CloudConflict>('SELECT * FROM cloud_conflicts')).map(recordKey));
    const pending = new Map<string, PendingRecord>();
    for (const base of bases) {
      const key = recordKey(base);
      const local = current.get(key) ?? { kind: base.kind, id: base.id, data: null };
      if (!same(local.data, JSON.parse(base.payload))) pending.set(key, { ...local, expected_revision: base.revision });
      current.delete(key);
    }
    for (const [key, value] of current) {
      if (value.data !== null) pending.set(key, { ...value, expected_revision: 0 });
    }
    result = [...pending].filter(([key]) => !conflicted.has(key)).map(([, value]) => value).slice(0, 32);
  });
  return result;
}

async function saveBase(db: SQLiteDatabase, record: RemoteRecord) {
  await db.runAsync(
    `INSERT INTO cloud_records (kind, id, payload, revision) VALUES (?, ?, ?, ?)
     ON CONFLICT(kind, id) DO UPDATE SET payload=excluded.payload, revision=excluded.revision`,
    record.kind, record.id, canonical(record.data), record.revision
  );
}
async function publisherCollision(db: SQLiteDatabase, record: SyncValue) {
  if (record.kind !== 'publisher' || record.data === null) return null;
  return db.getFirstAsync<{ id: string; name: string; feed_url: string; article_host: string }>(
    'SELECT * FROM custom_sources WHERE feed_url = ? AND id <> ?',
    (record.data as { feedUrl: string }).feedUrl, record.id
  );
}
const collisionSnapshot = (row: { id: string; name: string; feed_url: string; article_host: string }) => ({
  kind: 'publisher', id: row.id, data: { name: row.name, feedUrl: row.feed_url, articleHost: row.article_host },
});

async function applyValue(db: SQLiteDatabase, value: SyncValue) {
  const { kind, id, data } = validateValue(value);
  if (kind === 'preference') {
    if (id === 'weather-city') {
      const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM app_preferences WHERE key = 'weather'");
      const previous = parseWeatherSettings(row ? JSON.parse(row.value) : null);
      // A remote city can never grant permission to contact the weather provider.
      await db.runAsync(
        `INSERT INTO app_preferences (key, value) VALUES ('weather', ?)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
        JSON.stringify({ ...previous, city: data })
      );
    } else if (data === null) await db.runAsync("DELETE FROM app_preferences WHERE key = 'language'");
    else await db.runAsync(
      `INSERT INTO app_preferences (key, value) VALUES ('language', ?)
       ON CONFLICT(key) DO UPDATE SET value=excluded.value`, data as string
    );
  } else if (kind === 'source') {
    if (data === null) await db.runAsync('DELETE FROM source_preferences WHERE source_id = ?', id);
    else await db.runAsync(
      `INSERT INTO source_preferences (source_id, enabled) VALUES (?, ?)
       ON CONFLICT(source_id) DO UPDATE SET enabled=excluded.enabled`, id, data ? 1 : 0
    );
  } else if (kind === 'publisher') {
    if (data === null) await db.runAsync('DELETE FROM custom_sources WHERE id = ?', id);
    else {
      const source = data as { name: string; feedUrl: string; articleHost: string };
      await db.runAsync(
        `INSERT INTO custom_sources (id, name, feed_url, article_host) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, feed_url=excluded.feed_url, article_host=excluded.article_host`,
        id, source.name, source.feedUrl, source.articleHost
      );
    }
  } else if (kind === 'topic') {
    if (data === null) await db.runAsync('DELETE FROM followed_stories WHERE id = ?', id);
    else await db.runAsync(
      'INSERT INTO followed_stories (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data=excluded.data', id, JSON.stringify(data)
    );
  } else if (kind === 'decision') {
    if (data === null) await db.runAsync('DELETE FROM decisions WHERE article_id = ?', id);
    else {
      const decision = data as { article: Article; decision: string; decidedAt: string };
      const a = decision.article;
      await db.runAsync(
        `INSERT INTO articles (id, source_id, source_name, title, excerpt, url, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET
         source_name=excluded.source_name, title=excluded.title, excerpt=excluded.excerpt, published_at=excluded.published_at`,
        a.id, a.sourceId, a.sourceName, a.title, a.excerpt, a.url, a.publishedAt
      );
      await db.runAsync(
        `INSERT INTO decisions (article_id, decision, decided_at) VALUES (?, ?, ?)
         ON CONFLICT(article_id) DO UPDATE SET decision=excluded.decision, decided_at=excluded.decided_at`,
        id, decision.decision, decision.decidedAt
      );
    }
  }
}

async function mergeRecord(db: SQLiteDatabase, owner: string, record: RemoteRecord) {
  await assertOwner(db, owner);
  const base = await db.getFirstAsync<BaseRow>('SELECT * FROM cloud_records WHERE kind = ? AND id = ?', record.kind, record.id);
  if (base && base.revision > record.revision) return;
  if (base && base.revision === record.revision) {
    if (!same(JSON.parse(base.payload), record.data)) throw new Error('Cloud revision changed without advancing');
    return; // Echo of an acknowledged write must not conflict with a newer local edit.
  }
  const local = (await collectLocal(db)).get(recordKey(record))?.data ?? null;
  const collision = await publisherCollision(db, record);
  const action = collision ? 'conflict' : mergeAction(local, base ? JSON.parse(base.payload) : null, record.data);
  if (action === 'conflict') {
    await db.runAsync(
      `INSERT INTO cloud_conflicts (kind, id, local_payload, remote_payload, remote_revision) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(kind, id) DO UPDATE SET local_payload=excluded.local_payload,
         remote_payload=excluded.remote_payload, remote_revision=excluded.remote_revision`,
      record.kind, record.id, canonical(collision ? collisionSnapshot(collision) : local), canonical(record.data), record.revision
    );
  } else {
    if (action === 'apply') await applyValue(db, record);
    await saveBase(db, record);
    await db.runAsync('DELETE FROM cloud_conflicts WHERE kind = ? AND id = ?', record.kind, record.id);
  }
}

export async function cloudCursor(owner: string): Promise<number> {
  const db = await getDatabase();
  await assertOwner(db, owner);
  return (await db.getFirstAsync<{ cursor: number }>('SELECT cursor FROM cloud_state WHERE singleton = 1'))!.cursor;
}
export async function applyCloudPage(owner: string, records: RemoteRecord[], cursor: number): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await assertOwner(tx, owner);
    const previous = (await tx.getFirstAsync<{ cursor: number }>('SELECT cursor FROM cloud_state WHERE singleton = 1'))!.cursor;
    if (cursor < previous) throw new Error('Cloud history regressed');
    for (const raw of records) await mergeRecord(tx, owner, validateRemote(raw));
    await tx.runAsync('UPDATE cloud_state SET cursor = ? WHERE singleton = 1', cursor);
  });
}
export async function acknowledgeCloud(owner: string, sent: PendingRecord, revision: number): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await assertOwner(tx, owner);
    // Only advance the baseline. Live changes made during upload remain dirty.
    await saveBase(tx, validateRemote({ ...sent, revision }));
  });
}
export async function getCloudConflicts(): Promise<CloudConflict[]> {
  return (await getDatabase()).getAllAsync<CloudConflict>('SELECT * FROM cloud_conflicts ORDER BY kind, id');
}
export async function resolveCloudConflict(owner: string, kind: SyncKind, id: string, choice: 'local' | 'remote'): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await assertOwner(tx, owner);
    const row = await tx.getFirstAsync<CloudConflict>('SELECT * FROM cloud_conflicts WHERE kind = ? AND id = ?', kind, id);
    if (!row) return;
    const remote = validateRemote({ kind, id, data: JSON.parse(row.remote_payload), revision: row.remote_revision });
    const local = (await collectLocal(tx)).get(recordKey(remote))?.data ?? null;
    const collision = await publisherCollision(tx, remote);
    await tx.runAsync(
      `INSERT INTO cloud_conflict_history (kind, id, local_payload, remote_payload, chosen, resolved_at) VALUES (?, ?, ?, ?, ?, ?)`,
      kind, id, canonical(collision ? collisionSnapshot(collision) : local), row.remote_payload, choice, new Date().toISOString()
    );
    if (choice === 'remote') {
      if (collision) {
        // Explicitly choosing the cloud publisher replaces a same-URL duplicate;
        // saved article metadata/decisions remain untouched and are archived above.
        await tx.runAsync('DELETE FROM custom_sources WHERE id = ?', collision.id);
        await tx.runAsync('DELETE FROM source_preferences WHERE source_id = ?', collision.id);
      }
      await applyValue(tx, remote);
    }
    await saveBase(tx, remote);
    await tx.runAsync('DELETE FROM cloud_conflicts WHERE kind = ? AND id = ?', kind, id);
  });
}
