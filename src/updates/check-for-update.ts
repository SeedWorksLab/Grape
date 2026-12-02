import { availableUpdate, type AppUpdate } from './update-policy';
import { getSupportedAbis } from './supported-abis';

export async function checkForUpdate(current: string, ignored: string | null, signal?: AbortSignal): Promise<AppUpdate | null> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) controller.abort();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { controller.abort(); reject(new Error('Update check timed out')); }, 15_000);
  });
  try {
    if (controller.signal.aborted) throw new Error('Update check cancelled');
    const response = await Promise.race([deadline, fetch(
      'https://api.github.com/repos/SeedWorksLab/Grape/releases/latest',
      { signal: controller.signal, credentials: 'omit', headers: { Accept: 'application/vnd.github+json' } },
    )]);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Update check failed');
    return availableUpdate(await Promise.race([deadline, response.json()]), current, ignored, getSupportedAbis());
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
