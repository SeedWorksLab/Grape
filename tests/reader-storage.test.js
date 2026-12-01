const { DatabaseSync } = require('node:sqlite');
const { MIGRATIONS } = require('../src/database/migrations');
const { saveDecision, getQueue, cacheArticles, getCachedArticles } = require('../src/database/news');
const { collectLocal } = require('../src/database/cloud');
let mockDb;
let mockSql;
jest.mock('../src/database/database', () => ({ getDatabase: async () => mockDb }));
beforeEach(() => {
  mockSql = new DatabaseSync(':memory:');
  mockSql.exec('PRAGMA foreign_keys = ON');
  for (const m of MIGRATIONS) mockSql.exec(m.sql);
  mockDb = {
    runAsync: async (sql, ...args) => mockSql.prepare(sql).run(...args),
    getAllAsync: async (sql, ...args) => mockSql.prepare(sql).all(...args),
    withExclusiveTransactionAsync: async (fn) => {
      mockSql.exec('BEGIN');
      try { await fn(mockDb); mockSql.exec('COMMIT'); }
      catch (e) { mockSql.exec('ROLLBACK'); throw e; }
    },
  };
});
afterEach(() => mockSql.close());
const url = 'https://globalvoices.org/2026/11/30/story/';
const article = {
  id: `globalvoices:${url}`, sourceId: 'globalvoices', sourceName: 'Global Voices',
  title: 'Story', excerpt: 'Short', url, publishedAt: null,
  body: { author: 'Writer', paragraphs: ['Full article.', 'Second paragraph.'], links: [] },
};
test('migration upgrades an existing queue additively without changing shipped migrations', () => {
  expect(MIGRATIONS[5].id).toBe(6);
  expect(MIGRATIONS[5].sql).not.toMatch(/^\s*(DROP|DELETE|ALTER)\b/im);
});
test('saves full text and queue decisions together, reads offline and excludes bodies from cloud sync', async () => {
  await saveDecision(article, 'article');
  expect((await getQueue())[0].article).toEqual(article);
  expect((await getCachedArticles(['globalvoices']))[0]).toEqual(article);
  expect((await collectLocal(mockDb)).get(`decision:${article.id}`).data.article.body).toBeUndefined();
  await cacheArticles([{ ...article, body: undefined, title: 'Updated headline' }]);
  expect((await getQueue())[0].article.body).toEqual(article.body);
});
test('body write failures roll back new decisions and metadata, retaining the existing queue', async () => {
  await saveDecision(article, 'article');
  mockSql.exec("CREATE TRIGGER fail_body BEFORE INSERT ON article_bodies BEGIN SELECT RAISE(ABORT, 'disk full'); END");
  await expect(saveDecision({ ...article, id: 'other' }, 'article')).rejects.toThrow();
  expect(await getQueue()).toHaveLength(1);
});
test('corrupt bodies cannot hide queue items or masquerade as full text', async () => {
  await saveDecision(article, 'article');
  mockSql.prepare('UPDATE article_bodies SET body = ?').run('{broken');
  expect((await getQueue())[0].article).toEqual({ ...article, body: undefined });
});
