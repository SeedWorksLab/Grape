import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { SOURCES } from '../config/sources';
import {
  addCustomSource, cacheArticles, deleteCustomSource, getCachedArticles, getCustomSources,
  getDecidedIds, getEnabledSources, getQueue, removeFromQueue, saveDecision, setSourceEnabled,
} from '../database/news';
import type { Article, Decision, NewsSource, QueueItem } from '../models/news';
import { fetchFeed } from '../services/feed';
import { selectedSourceIds } from '../services/news';
import { createCustomSource, SourceValidationError } from '../services/source-validation';
import { subscribeLocalReload } from './local-events';

interface NewsState {
  articles: Article[];
  sources: NewsSource[];
  decidedIds: Set<string>;
  queue: QueueItem[];
  enabled: Record<string, boolean>;
  loading: boolean;
  refreshing: boolean;
  error: 'feed' | 'cache' | 'storage' | null;
  refresh: () => Promise<void>;
  choose: (article: Article, decision: Decision) => Promise<void>;
  toggleSource: (id: string, value: boolean) => Promise<void>;
  addSource: (name: string, feedUrl: string, articleHost: string) => Promise<void>;
  deleteSource: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const NewsContext = createContext<NewsState | null>(null);

export function NewsProvider({ children }: { children: ReactNode }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [sources, setSources] = useState<NewsSource[]>(SOURCES);
  const [decidedIds, setDecidedIds] = useState(new Set<string>());
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<'feed' | 'cache' | 'storage' | null>(null);

  const load = useCallback(async (sourceIds: string[]) => {
    const [cached, decisions, saved] = await Promise.all([
      getCachedArticles(sourceIds), getDecidedIds(), getQueue(),
    ]);
    setArticles(cached);
    setDecidedIds(decisions);
    setQueue(saved);
  }, []);
  useEffect(() => subscribeLocalReload(() => {
    void (async () => {
      const [preferences, custom] = await Promise.all([getEnabledSources(), getCustomSources()]);
      const available = [...SOURCES, ...custom];
      setSources(available); setEnabled(preferences);
      await load(selectedSourceIds(available, preferences));
    })().catch(() => setError('storage'));
  }), [load]);

  const refreshSources = useCallback(async (available: NewsSource[], selected: string[]) => {
    setRefreshing(true);
    try {
      const results = await Promise.allSettled(
        available.filter((source) => selected.includes(source.id)).map(fetchFeed)
      );
      const received = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
      if (received.length) await cacheArticles(received);
      await load(selected);
      setError(results.some((result) => result.status === 'rejected')
        ? 'feed' : null);
    } catch {
      setError('cache');
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [preferences, custom] = await Promise.all([getEnabledSources(), getCustomSources()]);
        if (!active) return;
        const available = [...SOURCES, ...custom];
        setSources(available);
        setEnabled(preferences);
        const selected = selectedSourceIds(available, preferences);
        await load(selected);
        if (active) setLoading(false);
        if (active) await refreshSources(available, selected);
      } catch {
        if (active) setError('storage');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [load, refreshSources]);

  const refresh = useCallback(async () => {
    await refreshSources(sources, selectedSourceIds(sources, enabled));
  }, [sources, enabled, refreshSources]);

  const choose = useCallback(async (article: Article, decision: Decision) => {
    await saveDecision(article, decision);
    setDecidedIds((previous) => new Set(previous).add(article.id));
    setQueue(await getQueue());
  }, []);

  const toggleSource = useCallback(async (id: string, value: boolean) => {
    await setSourceEnabled(id, value);
    const next = { ...enabled, [id]: value };
    setEnabled(next);
    const selected = selectedSourceIds(sources, next);
    await load(selected);
    if (value) await refreshSources(sources, selected);
  }, [enabled, sources, load, refreshSources]);

  const addSource = useCallback(async (name: string, feedUrl: string, articleHost: string) => {
    const source = createCustomSource(name, feedUrl, articleHost);
    if (sources.some((existing) => existing.feedUrl === source.feedUrl)) {
      throw new SourceValidationError('duplicate', 'This feed is already in your sources.');
    }
    await addCustomSource(source);
    const available = [...sources, source];
    setSources(available);
    setEnabled((previous) => ({ ...previous, [source.id]: true }));
    await refreshSources(available, [source.id]);
    await load(selectedSourceIds(available, { ...enabled, [source.id]: true }));
  }, [sources, enabled, refreshSources, load]);

  const deleteSource = useCallback(async (id: string) => {
    if (!id.startsWith('custom:') || !sources.some((source) => source.id === id)) return;
    await deleteCustomSource(id);
    const available = sources.filter((source) => source.id !== id);
    const next = { ...enabled };
    delete next[id];
    setSources(available);
    setEnabled(next);
    await load(selectedSourceIds(available, next));
  }, [sources, enabled, load]);

  const remove = useCallback(async (id: string) => {
    await removeFromQueue(id);
    setQueue(await getQueue());
  }, []);

  return (
    <NewsContext.Provider value={{
      articles, sources, decidedIds, queue, enabled, loading, refreshing, error,
      refresh, choose, toggleSource, addSource, deleteSource, remove,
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
