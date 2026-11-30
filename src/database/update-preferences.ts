import { getPreference, savePreference } from './today';

export interface UpdatePreferences {
  enabled: boolean;
  ignoredVersion: string | null;
}

export async function getUpdatePreferences(): Promise<UpdatePreferences> {
  const raw = await getPreference('updates');
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  return {
    enabled: value.enabled === true,
    ignoredVersion: typeof value.ignoredVersion === 'string' &&
      /^\d+\.\d+\.\d+$/.test(value.ignoredVersion) ? value.ignoredVersion : null,
  };
}

export async function saveUpdatePreferences(value: UpdatePreferences): Promise<void> {
  await savePreference('updates', value);
}
