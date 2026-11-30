import type { Article } from '../models/news';
import type { FollowedStory } from '../models/today';

// Deliberately conservative: no stemming that could merge unrelated names.
const STOP = new Set(words('a an the and or of in on at to for from with by as is are was were be has have ' +
  'this that it its new news latest update updates der die das den dem des ein eine und oder von im am ' +
  'zu mit auf für ist sind wird werden az egy és vagy hogy nem van volt hírek'));

export function words(text: string): string[] {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function terms(text: string): string[] {
  return [...new Set(words(text).filter((word) => word.length > 1 && !STOP.has(word)))];
}

function containsPhrase(haystack: string[], phrase: string[]): boolean {
  return phrase.length > 0 && haystack.some((_, i) => phrase.every((word, j) => haystack[i + j] === word));
}

export function createStory(name: string, query: string, aliases: string, exclusions: string): FollowedStory {
  const split = (text: string) => text.split(',').map((part) => part.trim()).filter(Boolean);
  const cleanName = name.trim();
  const cleanQuery = query.trim();
  if (!cleanName || cleanName.length > 100 || !terms(cleanQuery).length || cleanQuery.length > 200 ||
      aliases.length > 500 || exclusions.length > 500) throw new Error('Invalid story');
  return {
    id: `story:${Date.now()}:${Math.random().toString(36).slice(2)}`,
    name: cleanName, query: cleanQuery, aliases: split(aliases), exclusions: split(exclusions),
    createdAt: new Date().toISOString(),
  };
}

export interface TopicMatch {
  article: Article;
  matched: string[];
  score: number;
}

function documentFrequencies(corpus: Article[]): Map<string, number> {
  const result = new Map<string, number>();
  for (const article of corpus) {
    for (const term of terms(`${article.title} ${article.excerpt}`)) {
      result.set(term, (result.get(term) ?? 0) + 1);
    }
  }
  return result;
}

export function matchStory(story: FollowedStory, article: Article, corpus: Article[],
  frequencies = documentFrequencies(corpus)): TopicMatch | null {
  const title = words(article.title);
  const excerpt = words(article.excerpt);
  // Do not join title/excerpt: a phrase cannot straddle two separate fields.
  const has = (text: string) => containsPhrase(title, words(text)) || containsPhrase(excerpt, words(text));
  if (story.exclusions.some(has)) return null;
  const query = terms(story.query);
  const matched = query.filter((term) => title.includes(term) || excerpt.includes(term));
  const alias = story.aliases.find(has);
  const phrase = words(story.query);
  const exact = phrase.length > 1 && has(story.query);
  // Require all of a two-term query or >= 60% of longer queries, never one generic overlap.
  const required = query.length === 1 ? 1 : Math.max(2, Math.ceil(query.length * 0.6));
  if (!alias && !exact && matched.length < required) return null;
  if (!alias && !exact && !matched.some((term) => title.includes(term))) return null;
  const score = matched.reduce((sum, term) => {
    const frequency = frequencies.get(term) ?? 0;
    const rarity = 1 + Math.log(1 + corpus.length / (1 + frequency));
    return sum + rarity * (title.includes(term) ? 3 : 1);
  }, 0) + (alias || exact ? 8 : 0);
  return { article, matched: alias ? [alias] : exact ? [story.query] : matched, score };
}

export function storyUpdates(story: FollowedStory, articles: Article[]): TopicMatch[] {
  const seen = new Set<string>();
  const frequencies = documentFrequencies(articles);
  return articles.map((article) => matchStory(story, article, articles, frequencies))
    .filter((match): match is TopicMatch => match !== null)
    .sort((a, b) => {
      const dateA = Date.parse(a.article.publishedAt ?? '') || 0;
      const dateB = Date.parse(b.article.publishedAt ?? '') || 0;
      return dateB - dateA || b.score - a.score;
    })
    .filter(({ article }) => {
      const key = `${article.sourceId}:${words(article.title).join(' ')}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function suggestedHeadlines(articles: Article[], decided: ReadonlySet<string>, now = Date.now()): Article[] {
  const candidates = articles.filter((article) => !decided.has(article.id));
  const freshness = (article: Article) => {
    const date = Date.parse(article.publishedAt ?? '');
    // Future or missing publisher timestamps do not get a freshness boost.
    return Number.isFinite(date) && date <= now ? date : 0;
  };
  candidates.sort((a, b) => freshness(b) - freshness(a) || a.id.localeCompare(b.id));
  const picked: Article[] = [];
  const sources = new Set<string>();
  for (const article of candidates) {
    if (!sources.has(article.sourceId)) {
      picked.push(article);
      sources.add(article.sourceId);
    }
    if (picked.length === 3) return picked;
  }
  for (const article of candidates) {
    if (!picked.includes(article)) picked.push(article);
    if (picked.length === 3) break;
  }
  return picked;
}
