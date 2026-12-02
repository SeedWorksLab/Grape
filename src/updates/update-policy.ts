import { compareStableVersions } from './release-notes';
import { selectApkName } from '../utils/apk-name';

const REPOSITORY = 'https://github.com/SeedWorksLab/Grape';
export interface AppUpdate {
  version: string;
  url: string;
  apkUrl: string;
}

export function availableUpdate(payload: unknown, current: string, ignored: string | null,
  supportedAbis: readonly string[] = []): AppUpdate | null {
  if (!payload || typeof payload !== 'object') return null;
  const release = payload as Record<string, unknown>;
  if (release.draft === true || release.prerelease === true || typeof release.tag_name !== 'string' ||
      !/^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(release.tag_name)) return null;
  const version = release.tag_name.replace(/^v/, '');
  try {
    if (compareStableVersions(version, current) <= 0 ||
        (ignored !== null && compareStableVersions(version, ignored) === 0)) return null;
  } catch { return null; }
  const url = `${REPOSITORY}/releases/tag/${release.tag_name}`;
  if (release.html_url !== url || !Array.isArray(release.assets)) return null;
  const prefix = `${REPOSITORY}/releases/download/${release.tag_name}/`;
  const assets: { name: string; url: string }[] = [];
  for (const raw of release.assets) {
    if (!raw || typeof raw !== 'object') continue;
    const asset = raw as Record<string, unknown>;
    if (typeof asset.name !== 'string' ||
         asset.browser_download_url !== prefix + asset.name) continue;
    assets.push({ name: asset.name, url: prefix + asset.name });
  }
  const name = selectApkName('Grape', version, assets.map((asset) => asset.name), supportedAbis);
  const apk = assets.find((asset) => asset.name === name);
  return apk ? { version, url, apkUrl: apk.url } : null;
}
