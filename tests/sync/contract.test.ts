import { canonical, mergeAction, validateRemote, validateValue } from '../../src/sync/contract';
import { ownerKey, validateCloudConfig } from '../../src/sync/config';
import { createStory } from '../../src/services/topics';

test('canonical comparison is independent of object property order', () => {
  expect(canonical({ b: [1, 2], a: { x: true } })).toBe(canonical({ a: { x: true }, b: [1, 2] }));
});
test('simultaneous changes require a choice, never a timestamp winner', () => {
  expect(mergeAction('local', 'base', 'remote')).toBe('conflict');
  expect(mergeAction('base', 'base', 'remote')).toBe('apply');
  expect(mergeAction('remote', 'base', 'remote')).toBe('same');
  expect(mergeAction({ saved: true }, null, null)).toBe('conflict');
});
test('device consent, sessions, credentials and cache are not syncable preferences', () => {
  for (const id of ['updates', 'weather', 'cloud-config', 'weather-cache', 'auth', 'token']) {
    expect(() => validateValue({ kind: 'preference', id, data: {} })).toThrow();
  }
  expect(validateValue({ kind: 'preference', id: 'language', data: 'de' }).data).toBe('de');
});
test('topics and tombstones are validated, unknown future kinds fail closed', () => {
  const story = createStory('Rail strike', 'Vienna rail strike', 'ÖBB walkout', 'football');
  expect(validateRemote({ kind: 'topic', id: story.id, data: story, revision: 1 }).data).toEqual(story);
  expect(validateRemote({ kind: 'topic', id: story.id, data: null, revision: 2 }).data).toBeNull();
  expect(() => validateRemote({ kind: 'future-secret', id: 'x', data: {}, revision: 1 })).toThrow();
  expect(() => validateRemote({ kind: 'topic', id: story.id, data: story, revision: 1.5 })).toThrow();
});
test('synced custom publishers must pass the same HTTPS/domain validation as local sources', () => {
  expect(() => validateValue({
    kind: 'publisher', id: 'custom:one', data: { name: 'Evil', feedUrl: 'http://localhost/rss', articleHost: 'localhost' },
  })).toThrow();
});
test('publisher links cannot impersonate built-in sources or include credentials', () => {
  const record = (url: string) => ({
    kind: 'decision', id: `bbc:${url}`, data: {
      article: { id: `bbc:${url}`, sourceId: 'bbc', sourceName: 'BBC', title: 'News', excerpt: '',
        url, publishedAt: null }, decision: 'article', decidedAt: new Date().toISOString(),
    },
  });
  expect(() => validateValue(record('https://attacker.example/story'))).toThrow();
  expect(() => validateValue(record('https://user:secret@bbc.com/story'))).toThrow();
  expect(validateValue(record('https://www.bbc.com/story#section')).kind).toBe('decision');
});
test('project credentials accept publishable keys only and identity includes project origin', () => {
  const config = { url: 'https://project.supabase.co', key: 'sb_publishable_example12345678' };
  expect(validateCloudConfig(config).url).toBe(config.url);
  for (const key of ['sb_secret_xxxxxxxxxxx', 'service_role', 'eyJhbGciOiJIUzI1NiJ9']) {
    expect(() => validateCloudConfig({ ...config, key })).toThrow();
  }
  for (const url of ['http://project.supabase.co', 'https://user:secret@project.supabase.co', 'https://project.supabase.co/path']) {
    expect(() => validateCloudConfig({ ...config, url })).toThrow();
  }
  expect(ownerKey(config.url, 'one')).not.toBe(ownerKey('https://other.supabase.co', 'one'));
});
