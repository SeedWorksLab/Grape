export interface NewsSource {
  id: string;
  name: string;
  feedUrl: string;
  articleHosts: readonly string[];
}

export interface Article {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  excerpt: string;
  url: string;
  publishedAt: string | null;
}

export type QueueMode = 'excerpt' | 'article';
export type Decision = 'skip' | QueueMode;

export interface QueueItem {
  article: Article;
  mode: QueueMode;
  savedAt: string;
}
