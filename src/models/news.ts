export interface NewsSource {
  id: string;
  name: string;
  feedUrl: string;
  articleHosts: readonly string[];
  country?: 'Austria' | 'Germany' | 'UK' | 'US' | 'Hungary' | 'International';
}

export interface Article {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  excerpt: string;
  url: string;
  publishedAt: string | null;
  body?: ArticleBody;
}

export interface ArticleBody {
  author: string;
  paragraphs: string[];
  links: { label: string; url: string }[];
}

export type QueueMode = 'excerpt' | 'article';
export type Decision = 'skip' | QueueMode;

export interface QueueItem {
  article: Article;
  mode: QueueMode;
  savedAt: string;
}
