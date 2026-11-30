export interface CloudConfig { url: string; key: string }
export const SEED_CLOUD_URL = 'https://qslmlcvskctvyngofipe.supabase.co';
export const seedCloudConfig = (): CloudConfig => ({
  url: SEED_CLOUD_URL,
  key: process.env.EXPO_PUBLIC_SEED_CLOUD_PUBLISHABLE_KEY?.trim() ?? '',
});

export function validateCloudConfig(config: CloudConfig): CloudConfig {
  const url = new URL(config.url.trim());
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      url.pathname !== '/' || url.search || url.hash || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
      /\.(local|internal|localhost)$/i.test(url.hostname) ||
      !/^sb_publishable_[A-Za-z0-9_-]{10,300}$/.test(config.key.trim())) {
    throw new Error('cloudConfigInvalid');
  }
  return { url: url.origin, key: config.key.trim() };
}
export const ownerKey = (url: string, userId: string) => `${new URL(url).origin}|${userId}`;
