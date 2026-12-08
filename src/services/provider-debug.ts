import { fetch } from 'expo/fetch';
import { readProviderDebug } from '../database/provider-debug';
import { validateFeedUrl } from './source-validation';
import { extractProviderArticle, MAX_PROVIDER_HTML } from './provider-article';

export async function fetchProviderArticle(input: string, signal: AbortSignal) {
  if (!await readProviderDebug() || signal.aborted) throw new Error('Provider debug unavailable');
  const url = validateFeedUrl(input);
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  const timer = setTimeout(abort, 10000);
  try {
    // Expo's Android transport enforces no cookies and disables OkHttp redirect following.
    const response = await fetch(url, {
      signal: controller.signal, redirect: 'error', credentials: 'omit',
      headers: { Accept: 'text/html, application/xhtml+xml' },
    });
    if (!response.ok || response.url !== url ||
        !/^(text\/html|application\/xhtml\+xml)\b/i.test(response.headers.get('content-type') ?? '')) {
      throw new Error('Publisher did not return an article page');
    }
    if (Number(response.headers.get('content-length')) > MAX_PROVIDER_HTML) throw new Error('Publisher document too large');
    const reader = response.body?.getReader();
    if (!reader) throw new Error('Missing publisher document');
    let size = 0;
    const chunks: Uint8Array[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (controller.signal.aborted) throw new Error('Request aborted');
      if (done) break;
      size += value.byteLength;
      if (size > MAX_PROVIDER_HTML) throw new Error('Publisher document too large');
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return extractProviderArticle(new TextDecoder().decode(bytes));
  } finally {
    abort();
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
