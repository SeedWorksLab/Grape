import type { Article, NewsSource } from '../models/news';

export function selectedSourceIds(sources: NewsSource[], preferences: Record<string, boolean>): string[] {
  return sources.filter((source) => preferences[source.id] === true).map((source) => source.id);
}

export function nextArticle(articles: Article[], decidedIds: ReadonlySet<string>): Article | null {
  return articles.find((article) => !decidedIds.has(article.id)) ?? null;
}

export function morningGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
