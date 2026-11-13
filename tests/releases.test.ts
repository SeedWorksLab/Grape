import { normalizeReleases, safeReleaseUrl } from '../src/config/releases';

test('only official Grape release links are accepted', () => {
  const url = 'https://github.com/SeedWorksLab/Grape/releases/tag/v0.1.0';
  expect(safeReleaseUrl(url)).toBe(url);
  expect(safeReleaseUrl('https://github.com/SeedWorksLab/Grape/releases/tag/')).toBeNull();
  expect(safeReleaseUrl('https://github.com.evil.test/SeedWorksLab/Grape/releases/tag/v1')).toBeNull();
});

test('draft and untrusted releases are excluded', () => {
  expect(normalizeReleases([
    { html_url: 'https://github.com/SeedWorksLab/Grape/releases/tag/v1', tag_name: 'v1', draft: false },
    { html_url: 'https://github.com/SeedWorksLab/Grape/releases/tag/v2', tag_name: 'v2', draft: true },
    { html_url: 'https://evil.test/v3', tag_name: 'v3' },
  ])).toHaveLength(1);
});
