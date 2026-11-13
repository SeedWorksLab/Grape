export interface GrapeRelease {
  tag: string;
  name: string;
  url: string;
  publishedAt: string;
  prerelease: boolean;
}

const RELEASES_API = 'https://api.github.com/repos/SeedWorksLab/Grape/releases?per_page=10';
const RELEASES_URL = 'https://github.com/SeedWorksLab/Grape/releases';

export function safeReleaseUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com' && !url.username &&
      !url.password && url.pathname.startsWith('/SeedWorksLab/Grape/releases/tag/') &&
      url.pathname.length > '/SeedWorksLab/Grape/releases/tag/'.length ? url.href : null;
  } catch {
    return null;
  }
}

export function normalizeReleases(raw: unknown): GrapeRelease[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry): entry is Record<string, unknown> => entry && typeof entry === 'object')
    .flatMap((entry) => {
      const url = safeReleaseUrl(entry.html_url);
      if (!url || entry.draft === true || typeof entry.tag_name !== 'string') return [];
      return [{
        tag: entry.tag_name.slice(0, 100),
        name: typeof entry.name === 'string' ? entry.name.slice(0, 150) : entry.tag_name.slice(0, 100),
        url,
        publishedAt: typeof entry.published_at === 'string' ? entry.published_at : '',
        prerelease: entry.prerelease === true,
      }];
    });
}

export async function fetchReleases(): Promise<GrapeRelease[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(RELEASES_API, {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error('GitHub Releases is unavailable');
    return normalizeReleases(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

export const ALL_RELEASES_URL = RELEASES_URL;
