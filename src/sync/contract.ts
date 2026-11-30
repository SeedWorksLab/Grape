import { SOURCES } from '../config/sources';
import { isAppLanguage } from '../localization/translations';
import { isCity } from '../services/weather';
import { createCustomSource, validateFeedUrl } from '../services/source-validation';
import { words } from '../services/topics';

// Explicit, versioned registry: new data requires a reviewed adapter and validator,
// never a blanket upload of app_preferences (which contains local consent).
export const SYNC_KINDS = ['preference', 'source', 'publisher', 'topic', 'decision'] as const;
export type SyncKind = typeof SYNC_KINDS[number];
export interface SyncValue { kind: SyncKind; id: string; data: unknown }
export interface RemoteRecord extends SyncValue { revision: number }
export interface PendingRecord extends SyncValue { expected_revision: number }
export const recordKey = (value: Pick<SyncValue, 'kind' | 'id'>) => `${value.kind}:${value.id}`;

export function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const object = value as Record<string, unknown>;
  return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${canonical(object[key])}`).join(',')}}`;
}
export const same = (left: unknown, right: unknown) => canonical(left) === canonical(right);
const text = (v: unknown, max: number, min = 0): v is string =>
  typeof v === 'string' && v.length >= min && v.length <= max;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const date = (v: unknown) => text(v, 40, 1) && Number.isFinite(Date.parse(v));
const keys = (value: Record<string, unknown>, expected: string[]) =>
  Object.keys(value).length === expected.length && expected.every((key) => Object.prototype.hasOwnProperty.call(value, key));

export function validateValue(raw: unknown): SyncValue {
  if (!object(raw) || !SYNC_KINDS.includes(raw.kind as SyncKind) || !text(raw.id, 2500, 1) ||
      !Object.prototype.hasOwnProperty.call(raw, 'data') || canonical(raw).length > 32_000) throw new Error('Invalid sync record');
  const { kind, id, data } = raw;
  const sourceId = (id: string) => SOURCES.some((s) => s.id === id) || /^custom:[a-zA-Z0-9:._-]{1,150}$/.test(id);
  if (kind === 'preference' && !['language', 'weather-city'].includes(id)) throw new Error('Device-only preference');
  if (kind === 'source' && !sourceId(id)) throw new Error('Unknown publisher');
  if (kind === 'publisher' && !/^custom:[a-zA-Z0-9:._-]{1,150}$/.test(id)) throw new Error('Invalid publisher ID');
  if (data === null) return { kind: kind as SyncKind, id, data };
  let valid = false;
  if (kind === 'preference') valid = id === 'language' ? isAppLanguage(data) :
    isCity(data) && keys(data as unknown as Record<string, unknown>, ['id', 'name', 'latitude', 'longitude', 'timezone']);
  if (kind === 'source') valid = typeof data === 'boolean';
  if (kind === 'publisher' && object(data) && text(data.name, 100, 1) &&
      text(data.feedUrl, 2048, 1) && text(data.articleHost, 253, 1)) {
    createCustomSource(data.name, data.feedUrl, data.articleHost);
    valid = keys(data, ['name', 'feedUrl', 'articleHost']);
  }
  if (kind === 'topic' && object(data)) {
    valid = keys(data, ['id', 'name', 'query', 'aliases', 'exclusions', 'createdAt']) &&
      data.id === id && text(data.name, 100, 1) && text(data.query, 200, 1) &&
      words(data.query).length > 0 && date(data.createdAt) &&
      Array.isArray(data.aliases) && Array.isArray(data.exclusions) &&
      data.aliases.length <= 100 && data.exclusions.length <= 100 &&
      data.aliases.every((s) => text(s, 500, 1)) && data.exclusions.every((s) => text(s, 500, 1));
  }
  if (kind === 'decision' && object(data) && object(data.article)) {
    const article = data.article;
    valid = keys(data, ['decision', 'decidedAt', 'article']) &&
      keys(article, ['id', 'sourceId', 'sourceName', 'title', 'excerpt', 'url', 'publishedAt']) &&
      ['skip', 'excerpt', 'article'].includes(String(data.decision)) && date(data.decidedAt) &&
      article.id === id && text(article.sourceId, 200, 1) && sourceId(article.sourceId) &&
      text(article.sourceName, 150, 1) && text(article.title, 500, 1) && text(article.excerpt, 500) &&
      (article.publishedAt === null || date(article.publishedAt)) && text(article.url, 2048, 1);
    if (valid) {
      const original = new URL(article.url as string);
      if (original.protocol !== 'https:' || original.username || original.password) throw new Error('Unsafe article URL');
      const checked = new URL(original.href);
      checked.hash = ''; checked.port = '';
      const url = validateFeedUrl(checked.href);
      const source = SOURCES.find((s) => s.id === article.sourceId);
      const host = new URL(url).hostname;
      valid = id === `${article.sourceId}:${article.url}` && (!source ||
        source.articleHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`)));
    }
  }
  if (!valid) throw new Error('Unsupported or invalid sync data');
  return { kind: kind as SyncKind, id, data };
}

export function validateRemote(raw: unknown): RemoteRecord {
  const value = validateValue(raw);
  const revision = (raw as Record<string, unknown>).revision;
  if (!Number.isSafeInteger(revision) || (revision as number) < 1) throw new Error('Invalid revision');
  return { ...value, revision: revision as number };
}

export type MergeAction = 'same' | 'apply' | 'conflict';
export function mergeAction(local: unknown, base: unknown, remote: unknown): MergeAction {
  return same(local, remote) ? 'same' : same(local, base) ? 'apply' : 'conflict';
}
