jest.mock('../src/config/provider-debug', () => ({ PROVIDER_DEBUG: true }));
import { fetchProviderText } from '../src/services/provider-debug';

describe('experimental publisher requests', () => {
  const fetcher = jest.fn();
  const original = globalThis.fetch;
  beforeEach(() => {
    globalThis.fetch = fetcher;
    fetcher.mockReset();
  });
  afterEach(() => { globalThis.fetch = original; });
  const response = (overrides = {}) => ({
    ok: true, url: 'https://publisher.example/story',
    headers: new Headers({ 'content-type': 'text/html' }),
    text: jest.fn().mockResolvedValue('<article><p>Publisher text</p></article>'),
    ...overrides,
  });

  it('only makes an explicit credential-free HTML request', async () => {
    fetcher.mockResolvedValue(response());
    await expect(fetchProviderText('https://publisher.example/story')).resolves.toEqual(['Publisher text']);
    expect(fetcher).toHaveBeenCalledWith('https://publisher.example/story', expect.objectContaining({
      credentials: 'omit', redirect: 'error', signal: expect.any(AbortSignal),
      headers: { Accept: 'text/html, application/xhtml+xml' },
    }));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  test.each(['http://publisher.example/story', 'https://localhost/story', 'https://127.0.0.1/story',
    'https://user:password@publisher.example/story'])('rejects unsafe address %s', async (url) => {
    await expect(fetchProviderText(url)).rejects.toThrow();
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
      await expect(fetchProviderText('https://publisher.example/story')).rejects.toThrow();
      expect(reply.text).not.toHaveBeenCalled();
    }
  });
  it('forwards cancellation without saving any result', async () => {
    const controller = new AbortController();
    fetcher.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('Aborted')));
    }));
    const pending = fetchProviderText('https://publisher.example/story', controller.signal);
    controller.abort();
    await expect(pending).rejects.toThrow('Aborted');
  });
});
