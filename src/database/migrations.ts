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
];
