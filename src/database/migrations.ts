export const MIGRATIONS = [
  {
    id: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS source_preferences (
        source_id TEXT PRIMARY KEY,
        enabled INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS articles (
        id TEXT PRIMARY KEY,
        source_id TEXT NOT NULL,
        source_name TEXT NOT NULL,
        title TEXT NOT NULL,
        excerpt TEXT NOT NULL,
        url TEXT NOT NULL,
        published_at TEXT
      );
      CREATE TABLE IF NOT EXISTS decisions (
        article_id TEXT PRIMARY KEY,
        decision TEXT NOT NULL CHECK (decision IN ('skip','excerpt','article')),
        decided_at TEXT NOT NULL,
        FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS decisions_mode_idx ON decisions(decision, decided_at);
    `,
  },
  {
    id: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS custom_sources (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        feed_url TEXT NOT NULL UNIQUE,
        article_host TEXT NOT NULL
      );
    `,
  },
  {
    id: 3,
    sql: `
      CREATE TABLE IF NOT EXISTS app_preferences (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `,
  },
  {
    id: 4,
    sql: `
      CREATE TABLE IF NOT EXISTS followed_stories (
        id TEXT PRIMARY KEY,
        data TEXT NOT NULL
      );
    `,
  },
];
