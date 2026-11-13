import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { SOURCES } from '../config/sources';
import {
  cacheArticles, getCachedArticles, getDecidedIds, getEnabledSources, getQueue,
  removeFromQueue, saveDecision, setSourceEnabled,
} from '../database/news';
import type { Article, Decision, QueueItem } from '../models/news';
import { fetchFeed } from '../services/feed';
import { selectedSourceIds } from '../services/news';

interface NewsState {
  articles: Article[];
  decidedIds: Set<string>;
  queue: QueueItem[];
  enabled: Record<string, boolean>;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  choose: (article: Article, decision: Decision) => Promise<void>;
  toggleSource: (id: string, value: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const NewsContext = createContext<NewsState | null>(null);

export function NewsProvider({ children }: { children: ReactNode }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [decidedIds, setDecidedIds] = useState(new Set<string>());
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (sourceIds: string[]) => {
    const [cached, decisions, saved] = await Promise.all([
      getCachedArticles(sourceIds), getDecidedIds(), getQueue(),
    ]);
    setArticles(cached);
    setDecidedIds(decisions);
    setQueue(saved);
  }, []);

  const refreshSources = useCallback(async (selected: string[]) => {
    setRefreshing(true);
    try {
      const results = await Promise.allSettled(
        SOURCES.filter((source) => selected.includes(source.id)).map(fetchFeed)
      );
      const received = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
      if (received.length) await cacheArticles(received);
      await load(selected);
      setError(results.some((result) => result.status === 'rejected')
        ? 'Some publishers could not be reached. Showing available saved headlines.' : null);
    } catch {
      setError('Unable to save new headlines. Your reading queue is unchanged.');
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const preferences = await getEnabledSources();
        if (!active) return;
        setEnabled(preferences);
        const selected = selectedSourceIds(SOURCES, preferences);
        await load(selected);
        if (active) setLoading(false);
        if (active) await refreshSources(selected);
      } catch {
        if (active) setError('Unable to open local news storage. Please restart Grape.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [load, refreshSources]);

  const refresh = useCallback(async () => {
    await refreshSources(selectedSourceIds(SOURCES, enabled));
  }, [enabled, refreshSources]);

  const choose = useCallback(async (article: Article, decision: Decision) => {
    await saveDecision(article, decision);
    setDecidedIds((previous) => new Set(previous).add(article.id));
    setQueue(await getQueue());
  }, []);

  const toggleSource = useCallback(async (id: string, value: boolean) => {
    await setSourceEnabled(id, value);
    const next = { ...enabled, [id]: value };
    setEnabled(next);
    const selected = selectedSourceIds(SOURCES, next);
    await load(selected);
    if (value) await refreshSources(selected);
  }, [enabled, load, refreshSources]);

  const remove = useCallback(async (id: string) => {
    await removeFromQueue(id);
    setQueue(await getQueue());
  }, []);

  return (
    <NewsContext.Provider value={{
      articles, decidedIds, queue, enabled, loading, refreshing, error,
      refresh, choose, toggleSource, remove,
    }}>
      {children}
    </NewsContext.Provider>
  );
}

export function useNews(): NewsState {
  const value = useContext(NewsContext);
  if (!value) throw new Error('NewsProvider is missing');
  return value;
}
