import type { Article, Decision, NewsSource, QueueItem } from '../models/news';
import { getDatabase } from './database';
import { authorizedBody } from '../services/reader';

interface ArticleRow {
  id: string; source_id: string; source_name: string; title: string;
  excerpt: string; url: string; published_at: string | null;
  body?: string | null;
}

function fromRow(row: ArticleRow): Article {
  const article: Article = {
    id: row.id, sourceId: row.source_id, sourceName: row.source_name,
    title: row.title, excerpt: row.excerpt, url: row.url, publishedAt: row.published_at,
  };
  try {
    if (row.body) {
      const body: unknown = JSON.parse(row.body);
      const checked = authorizedBody({ ...article, body: body as Article['body'] });
      if (checked) article.body = checked;
    }
  } catch { /* A damaged body never hides a saved queue item. */ }
  return article;
}

export async function getEnabledSources(): Promise<Record<string, boolean>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ source_id: string; enabled: number }>('SELECT * FROM source_preferences');
  return Object.fromEntries(rows.map((row) => [row.source_id, row.enabled === 1]));
}

export async function setSourceEnabled(id: string, enabled: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO source_preferences (source_id, enabled) VALUES (?, ?) ON CONFLICT(source_id) DO UPDATE SET enabled = excluded.enabled',
    id, enabled ? 1 : 0
  );
}

export async function getCustomSources(): Promise<NewsSource[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string; name: string; feed_url: string; article_host: string }>(
    'SELECT id, name, feed_url, article_host FROM custom_sources ORDER BY name'
  );
  return rows.map((row) => ({
    id: row.id, name: row.name, feedUrl: row.feed_url, articleHosts: [row.article_host],
  }));
}

export async function addCustomSource(source: NewsSource): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      'INSERT INTO custom_sources (id, name, feed_url, article_host) VALUES (?, ?, ?, ?)',
      source.id, source.name, source.feedUrl, source.articleHosts[0]
    );
    await transaction.runAsync(
      'INSERT INTO source_preferences (source_id, enabled) VALUES (?, 1)', source.id
    );
  });
}

export async function deleteCustomSource(id: string): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync('DELETE FROM custom_sources WHERE id = ?', id);
    await transaction.runAsync('DELETE FROM source_preferences WHERE source_id = ?', id);
  });
}

export async function cacheArticles(articles: Article[]): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    for (const article of articles) {
      await transaction.runAsync(
        `INSERT INTO articles (id, source_id, source_name, title, excerpt, url, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title=excluded.title, excerpt=excluded.excerpt,
         published_at=excluded.published_at`,
        article.id, article.sourceId, article.sourceName, article.title, article.excerpt,
        article.url, article.publishedAt
      );
      const body = authorizedBody(article);
      if (body) await transaction.runAsync(
        `INSERT INTO article_bodies (article_id, body) VALUES (?, ?)
         ON CONFLICT(article_id) DO UPDATE SET body=excluded.body`, article.id, JSON.stringify(body)
      );
    }
  });
}

export async function getCachedArticles(sourceIds: string[]): Promise<Article[]> {
  if (!sourceIds.length) return [];
  const db = await getDatabase();
  const rows = await db.getAllAsync<ArticleRow>(
    `SELECT a.*, b.body FROM articles a LEFT JOIN article_bodies b ON b.article_id = a.id
     WHERE source_id IN (${sourceIds.map(() => '?').join(',')})
     ORDER BY published_at DESC LIMIT 150`, ...sourceIds
  );
  return rows.map(fromRow);
}

export async function getDecidedIds(): Promise<Set<string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ article_id: string }>('SELECT article_id FROM decisions');
  return new Set(rows.map((row) => row.article_id));
}

export async function saveDecision(article: Article, decision: Decision): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT OR IGNORE INTO articles (id, source_id, source_name, title, excerpt, url, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      article.id, article.sourceId, article.sourceName, article.title, article.excerpt,
      article.url, article.publishedAt
    );
    const body = authorizedBody(article);
    if (body) await transaction.runAsync(
      `INSERT INTO article_bodies (article_id, body) VALUES (?, ?)
       ON CONFLICT(article_id) DO UPDATE SET body=excluded.body`, article.id, JSON.stringify(body)
    );
    await transaction.runAsync(
      `INSERT INTO decisions (article_id, decision, decided_at) VALUES (?, ?, ?)
       ON CONFLICT(article_id) DO UPDATE SET decision=excluded.decision, decided_at=excluded.decided_at`,
      article.id, decision, new Date().toISOString()
    );
  });
}

export async function getQueue(): Promise<QueueItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ArticleRow & { decision: 'excerpt' | 'article'; decided_at: string }>(
    `SELECT a.*, b.body, d.decision, d.decided_at FROM decisions d
     JOIN articles a ON a.id = d.article_id LEFT JOIN article_bodies b ON b.article_id = a.id
     WHERE d.decision IN ('excerpt','article')
     ORDER BY d.decided_at ASC`
  );
  return rows.map((row) => ({ article: fromRow(row), mode: row.decision, savedAt: row.decided_at }));
}

export async function removeFromQueue(articleId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE decisions SET decision = ?, decided_at = ? WHERE article_id = ?',
    'skip', new Date().toISOString(), articleId);
}
