import type { NewsSource } from '../models/news';

export type SourceValidationCode = 'url' | 'secure' | 'name' | 'domain' | 'duplicate';

export class SourceValidationError extends Error {
  constructor(public readonly code: SourceValidationCode, message: string) {
    super(message);
    this.name = 'SourceValidationError';
  }
}

function publicHost(host: string): boolean {
  if (host.length > 253 || !/^[a-z0-9.-]+$/i.test(host)) return false;
  const labels = host.toLowerCase().split('.');
  return labels.length >= 2 && labels.every((label) =>
    label.length > 0 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  ) && /^[a-z]{2,}$/i.test(labels[labels.length - 1]) &&
    !['localhost', 'local', 'internal'].includes(labels[labels.length - 1]);
}

export function validateFeedUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new SourceValidationError('url', 'Enter a complete HTTPS RSS feed URL.');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
    url.hash || url.href.length > 2048 || !publicHost(url.hostname)) {
    throw new SourceValidationError('secure', 'Use a public HTTPS feed URL without credentials, a port or a fragment.');
  }
  return url.href;
}

export function createCustomSource(name: string, feedInput: string, articleHostInput: string): NewsSource {
  const cleanName = name.trim();
  if (!cleanName || cleanName.length > 100) throw new SourceValidationError('name', 'Enter a publisher name (up to 100 characters).');
  const feedUrl = validateFeedUrl(feedInput);
  const host = new URL(feedUrl).hostname;
  const defaultHost = host.replace(/^(www|feeds|rss)\./, '');
  const articleHost = (articleHostInput.trim() || defaultHost).toLowerCase();
  if (!publicHost(articleHost)) throw new SourceValidationError('domain', 'Enter a public publisher domain, without https:// or a path.');
  return {
    id: `custom:${Date.now()}:${Math.random().toString(36).slice(2)}`,
    name: cleanName,
    feedUrl,
    articleHosts: [articleHost],
  };
}
