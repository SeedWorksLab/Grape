import type { AppUpdate } from './update-policy';

export async function installUpdate(_update: AppUpdate): Promise<void> {
  throw new Error('Android APK installation is unavailable on this platform.');
}
