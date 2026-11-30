const { DatabaseSync } = require('node:sqlite');
const { MIGRATIONS } = require('../../src/database/migrations');
const { bindCloudOwner, pendingCloudRecords, applyCloudPage, acknowledgeCloud,
  getCloudConflicts, resolveCloudConflict, cloudCursor } = require('../../src/database/cloud');
const { synchronize } = require('../../src/sync/engine');

let mockSql;
let mockAdapter;
jest.mock('../../src/database/database', () => ({ getDatabase: async () => mockAdapter }));
beforeEach(() => {
  mockSql = new DatabaseSync(':memory:');
  mockSql.exec('PRAGMA foreign_keys = ON');
  for (const migration of MIGRATIONS) mockSql.exec(migration.sql);
  mockAdapter = {
    getAllAsync: async (sql, ...params) => mockSql.prepare(sql).all(...params),
    getFirstAsync: async (sql, ...params) => mockSql.prepare(sql).get(...params) ?? null,
    runAsync: async (sql, ...params) => mockSql.prepare(sql).run(...params),
    withExclusiveTransactionAsync: async (callback) => {
      mockSql.exec('BEGIN');
      try { await callback(mockAdapter); mockSql.exec('COMMIT'); }
      catch (error) { mockSql.exec('ROLLBACK'); throw error; }
    },
  };
});
afterEach(() => mockSql.close());
const localLanguage = (value) => mockSql.prepare(
  "INSERT INTO app_preferences(key,value) VALUES('language',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
).run(value);
const remoteLanguage = (data, revision) => ({ kind: 'preference', id: 'language', data, revision });

test('first enable binds once; another user/project never uploads the existing library', async () => {
  localLanguage('en');
  await bindCloudOwner('project|one');
  await expect(bindCloudOwner('project|two')).rejects.toThrow('cloudOwnerMismatch');
  await expect(pendingCloudRecords('project|two')).rejects.toThrow('cloudOwnerMismatch');
  expect(await pendingCloudRecords('project|one')).toEqual([{
    kind: 'preference', id: 'language', data: 'en', expected_revision: 0,
  }]);
});
test('concurrent local edits survive a network acknowledgement and its later pull echo', async () => {
  await bindCloudOwner('one');
  localLanguage('en');
  const [sent] = await pendingCloudRecords('one');
  localLanguage('de');
  await acknowledgeCloud('one', sent, 1);
  await applyCloudPage('one', [remoteLanguage('en', 1)], 1);
  expect(await getCloudConflicts()).toHaveLength(0);
  expect((await pendingCloudRecords('one'))[0]).toMatchObject({ data: 'de', expected_revision: 1 });
});
test('first-merge conflicts retain both versions and require an explicit choice', async () => {
  await bindCloudOwner('one');
  localLanguage('en');
  await applyCloudPage('one', [remoteLanguage('de', 1)], 1);
  expect(mockSql.prepare("SELECT value FROM app_preferences WHERE key='language'").get().value).toBe('en');
  expect(await pendingCloudRecords('one')).toEqual([]);
  expect(await getCloudConflicts()).toHaveLength(1);
  await resolveCloudConflict('one', 'preference', 'language', 'local');
  expect((await pendingCloudRecords('one'))[0]).toMatchObject({ data: 'en', expected_revision: 1 });
  expect(mockSql.prepare('SELECT * FROM cloud_conflict_history').all()).toHaveLength(1);
});
test('cloud city restores without granting weather or update consent; device state is excluded', async () => {
  await bindCloudOwner('one');
  mockSql.prepare('INSERT INTO app_preferences(key,value) VALUES (?,?)').run('weather', '{"enabled":false,"city":null}');
  mockSql.prepare('INSERT INTO app_preferences(key,value) VALUES (?,?)').run('updates', '{"enabled":true}');
  mockSql.prepare('INSERT INTO app_preferences(key,value) VALUES (?,?)').run('cloud-config', '{"key":"do-not-sync"}');
  const city = { id: 1, name: 'Vienna', latitude: 48.2, longitude: 16.3, timezone: 'Europe/Vienna' };
  await applyCloudPage('one', [{ kind: 'preference', id: 'weather-city', data: city, revision: 1 }], 1);
  expect(JSON.parse(mockSql.prepare("SELECT value FROM app_preferences WHERE key='weather'").get().value))
    .toEqual({ enabled: false, city });
  expect(await pendingCloudRecords('one')).toEqual([]);
});
test('invalid later record rolls back all local changes and cursor advancement', async () => {
  await bindCloudOwner('one');
  await expect(applyCloudPage('one', [
    remoteLanguage('de', 1), { kind: 'preference', id: 'token', data: 'secret', revision: 2 },
  ], 2)).rejects.toThrow();
  expect(await cloudCursor('one')).toBe(0);
  expect(mockSql.prepare("SELECT * FROM app_preferences WHERE key='language'").get()).toBeUndefined();
});
test('offline engine failure cannot change the queue or mark local edits synced', async () => {
  await bindCloudOwner('one'); localLanguage('en');
  await expect(synchronize('one', { rpc: async () => { throw new Error('offline'); } }, new AbortController().signal)).rejects.toThrow('offline');
  expect((await pendingCloudRecords('one'))[0].data).toBe('en');
});
test('engine validates complete acknowledgement before advancing any baselines', async () => {
  await bindCloudOwner('one'); localLanguage('en');
  const transport = { rpc: async (name) => name === 'grape_sync_pull'
    ? { records: [], cursor: 0, more: false }
    : [{ accepted: true, kind: 'preference', id: 'different', revision: 1 }] };
  await expect(synchronize('one', transport, new AbortController().signal)).rejects.toThrow('Mismatched');
  expect((await pendingCloudRecords('one'))[0].expected_revision).toBe(0);
});

test('same-URL publishers created independently become reviewable conflicts, not a stuck pull', async () => {
  await bindCloudOwner('one');
  mockSql.prepare('INSERT INTO custom_sources VALUES (?,?,?,?)')
    .run('custom:local', 'Local feed', 'https://publisher.example/rss', 'publisher.example');
  await applyCloudPage('one', [{
    kind: 'publisher', id: 'custom:remote',
    data: { name: 'Cloud feed', feedUrl: 'https://publisher.example/rss', articleHost: 'publisher.example' },
    revision: 1,
  }], 1);
  expect(await cloudCursor('one')).toBe(1);
  expect(await getCloudConflicts()).toHaveLength(1);
  await resolveCloudConflict('one', 'publisher', 'custom:remote', 'remote');
  expect(mockSql.prepare('SELECT id FROM custom_sources').all().map((row) => row.id)).toEqual(['custom:remote']);
  expect(mockSql.prepare('SELECT local_payload FROM cloud_conflict_history').get().local_payload).toContain('custom:local');
});
test('a remote skip cannot silently erase a concurrently saved queue item', async () => {
  await bindCloudOwner('one');
  const url = 'https://www.bbc.com/news/story';
  const id = `bbc:${url}`;
  mockSql.prepare('INSERT INTO articles VALUES (?,?,?,?,?,?,?)').run(id, 'bbc', 'BBC', 'Saved report', 'Publisher excerpt', url, null);
  mockSql.prepare('INSERT INTO decisions VALUES (?,?,?)').run(id, 'excerpt', '2026-11-30T08:00:00Z');
  const [sent] = await pendingCloudRecords('one');
  await acknowledgeCloud('one', sent, 1);
  mockSql.prepare("UPDATE decisions SET decision='article', decided_at='2026-11-30T09:00:00Z' WHERE article_id=?").run(id);
  await applyCloudPage('one', [{ ...sent, data: { ...sent.data, decision: 'skip' }, revision: 2 }], 2);
  expect(mockSql.prepare('SELECT decision FROM decisions WHERE article_id=?').get(id).decision).toBe('article');
  expect(mockSql.prepare('SELECT excerpt FROM articles WHERE id=?').get(id).excerpt).toBe('Publisher excerpt');
  expect(await getCloudConflicts()).toHaveLength(1);
});
test('additive migration 5 preserves the pre-cloud reading queue and language', () => {
  const legacy = new DatabaseSync(':memory:');
  try {
    for (const migration of MIGRATIONS.slice(0, 4)) legacy.exec(migration.sql);
    legacy.prepare('INSERT INTO articles VALUES (?,?,?,?,?,?,?)').run('saved', 'bbc', 'BBC', 'Saved', 'Excerpt', 'https://bbc.com/story', null);
    legacy.prepare('INSERT INTO decisions VALUES (?,?,?)').run('saved', 'article', '2026-11-30T08:00:00Z');
    legacy.prepare('INSERT INTO app_preferences VALUES (?,?)').run('language', 'hu');
    legacy.exec(MIGRATIONS[4].sql);
    expect(legacy.prepare('SELECT article_id, decision FROM decisions').get()).toMatchObject({ article_id: 'saved', decision: 'article' });
    expect(legacy.prepare('SELECT value FROM app_preferences').get().value).toBe('hu');
    expect(legacy.prepare('SELECT * FROM cloud_records').all()).toEqual([]);
  } finally { legacy.close(); }
});
