import { Platform } from 'react-native';
import { getPreference, savePreference } from './today';

export const supportsProviderDebug = () => Platform.OS === 'android';
// Local consent only. Cloud sync reads an explicit allowlist of other keys.
const key = 'providerDebug';
export async function readProviderDebug() {
  return supportsProviderDebug() && (await getPreference(key)) === true;
}
export function saveProviderDebug(enabled: boolean) {
  return savePreference(key, enabled);
}
