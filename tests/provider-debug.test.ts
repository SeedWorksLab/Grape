import { extractProviderArticle } from '../src/services/provider-article';

const intro = 'The evening train now stops at the village station. For residents who work across the river, that brings the journey home within walking distance.';
const metadata = (body: string) => `<script type="application/ld+json">${JSON.stringify({
  '@graph': [{ '@type': 'NewsArticle', articleBody: body }],
})}</script>`;

test('selects story prose without requiring an article tag and preserves block formatting', () => {
  const html = `<html><head><title>Station reopens</title></head><body>
    <nav>Local news | Sports | Classifieds</nav><div class="story-content">
    <p>${intro}</p><figure><img src="photo"><figcaption>Photo by the station manager</figcaption></figure>
    <div class="image-credit">Library archive</div><div class="advertisement">Buy a ticket!</div>
    <h2>Next steps</h2><p>New signs will arrive <strong>this week</strong>.</p>
    <blockquote><p>We can finally walk home.</p></blockquote>
    <ol start="3"><li><p>Fit lights</p></li><li>Install benches</li></ol><ul><li>Monitor traffic</li></ul>
    <div class="sidebar_container_ article-box-margin"><p>Today's exchange rates</p></div>
    <aside>Subscribe to our newsletter</aside></div><footer>Terms of use</footer>
    ${metadata(intro.repeat(4))}</body></html>`;
  expect(extractProviderArticle(html)).toEqual([
    { kind: 'paragraph', text: intro }, { kind: 'heading', text: 'Next steps' },
    { kind: 'paragraph', text: 'New signs will arrive this week.' },
    { kind: 'quote', text: 'We can finally walk home.' },
    { kind: 'item', text: '3. Fit lights' }, { kind: 'item', text: '4. Install benches' },
    { kind: 'item', text: '• Monitor traffic' },
  ]);
});

test('uses one structured body when no usable DOM story was supplied', () => {
  expect(extractProviderArticle(metadata(`${intro}\nSecond paragraph.`) + '<article>Preview</article>'))
    .toEqual([{ kind: 'paragraph', text: intro }, { kind: 'paragraph', text: 'Second paragraph.' }]);
  expect(() => extractProviderArticle(metadata(intro) + metadata(intro + ' Another story.'))).toThrow();
});

test.each(['<nav>Menu</nav><p>Subscribe now</p>', 'x'.repeat(1_000_001),
  '<!DOCTYPE html [<!ENTITY x "x">]>' + intro, '<article><p>' + intro.repeat(700) + '</p></article>'])(
  'rejects unusable or over-budget pages', html => expect(() => extractProviderArticle(html)).toThrow());
