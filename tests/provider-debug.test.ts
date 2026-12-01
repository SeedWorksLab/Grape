jest.mock('../src/config/provider-debug', () => ({ PROVIDER_DEBUG: false }));
import { extractProviderText, fetchProviderText } from '../src/services/provider-debug';

describe('provider debug extraction', () => {
  it('extracts article text without scripts, ads, overlays or navigation', () => {
    expect(extractProviderText(`<html><nav>Menu</nav><article>
      <h1>Headline</h1><p>First &amp; second.</p><div class="advertisement">Buy now</div>
      <script>alert('tracking')</script><div class="paywall">Subscribe</div>
      <p>Still supplied by publisher.</p></article><footer>Footer</footer></html>`))
      .toEqual(['Headline', 'First & second.', 'Still supplied by publisher.']);
  });

  it('recovers embedded structured article text without executing scripts', () => {
    expect(extractProviderText(`<script type="application/ld+json">
      {"@graph":[{"@type":"NewsArticle","articleBody":"Full text\\nSecond paragraph"}]}
      </script><article><p>Preview</p></article>`)).toEqual(['Full text', 'Second paragraph']);
  });

  it('fails closed on absent, oversized or entity-containing documents', () => {
    for (const html of ['<p>Not an article</p>', 'x'.repeat(1_000_001),
      '<!DOCTYPE html [<!ENTITY x "bad">]><article>&x;</article>']) {
      expect(() => extractProviderText(html)).toThrow();
    }
  });

  it('never contacts publishers in a normal build', async () => {
    const fetcher = jest.spyOn(globalThis, 'fetch');
    await expect(fetchProviderText('https://publisher.example/story')).rejects.toThrow('flag is disabled');
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockRestore();
  });
});
