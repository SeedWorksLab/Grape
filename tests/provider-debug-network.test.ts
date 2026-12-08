jest.mock('../src/database/provider-debug', () => ({ readProviderDebug: jest.fn() }));
jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));
import { fetch as expoFetch } from 'expo/fetch';
import { readProviderDebug } from '../src/database/provider-debug';
import { fetchProviderArticle } from '../src/services/provider-debug';

describe('experimental publisher requests', () => {
  const fetcher = expoFetch as jest.Mock;
  const url = 'https://publisher.example/story';
  const prose = 'Publisher text. '.repeat(12).trim();
  const signal = new AbortController().signal;
  beforeEach(() => {
    fetcher.mockReset();
    jest.mocked(readProviderDebug).mockResolvedValue(true);
  });
  const response = (overrides = {}) => ({
    ok: true, url: 'https://publisher.example/story',
    headers: new Headers({ 'content-type': 'text/html' }),
    body: { getReader: jest.fn(() => ({ read: jest.fn().mockResolvedValueOnce({
      done: false, value: new TextEncoder().encode(`<article><p>${prose}</p></article>`),
    }).mockResolvedValue({ done: true }) })) },
    ...overrides,
  });

  it('only makes an explicit credential-free HTML request', async () => {
    fetcher.mockResolvedValue(response());
    await expect(fetchProviderArticle(url, signal)).resolves.toEqual([{ kind: 'paragraph', text: prose }]);
    expect(fetcher).toHaveBeenCalledWith('https://publisher.example/story', expect.objectContaining({
      credentials: 'omit', redirect: 'error', signal: expect.any(AbortSignal),
      headers: { Accept: 'text/html, application/xhtml+xml' },
    }));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  test.each(['http://publisher.example/story', 'https://localhost/story', 'https://127.0.0.1/story',
    'https://user:password@publisher.example/story'])('rejects unsafe address %s', async (url) => {
    await expect(fetchProviderArticle(url, signal)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects redirects, errors, non-HTML and declared oversize without reading text', async () => {
    for (const overrides of [
      { url: 'https://other.example/story' }, { ok: false },
      { headers: new Headers({ 'content-type': 'application/json' }) },
      { headers: new Headers({ 'content-type': 'text/html', 'content-length': '1000001' }) },
    ]) {
      const reply = response(overrides);
      fetcher.mockResolvedValue(reply);
      await expect(fetchProviderArticle(url, signal)).rejects.toThrow();
      expect(reply.body.getReader).not.toHaveBeenCalled();
    }
  });
  it('forwards cancellation without saving any result', async () => {
    const controller = new AbortController();
    fetcher.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('Aborted')));
    }));
    const pending = fetchProviderArticle(url, controller.signal);
    await Promise.resolve();
    controller.abort();
    await expect(pending).rejects.toThrow('Aborted');
  });
  it('does not contact the publisher when consent is off or unreadable', async () => {
    jest.mocked(readProviderDebug).mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('offline'));
    for (let i = 0; i < 2; i++) await expect(fetchProviderArticle(url, signal)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('aborts oversized chunked HTML without waiting for the rest', async () => {
    const read = jest.fn().mockResolvedValueOnce({ value: new Uint8Array(600000) })
      .mockResolvedValueOnce({ value: new Uint8Array(500000) });
    fetcher.mockResolvedValue(response({ body: { getReader: () => ({ read }) } }));
    await expect(fetchProviderArticle(url, signal)).rejects.toThrow('too large');
    expect(read).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true);
  });
});
