import { availableUpdate } from '../../src/updates/update-policy';

const url = 'https://github.com/SeedWorksLab/Grape';
const release = (tag = 'v1.2.0') => ({
  tag_name: tag, html_url: `${url}/releases/tag/${tag}`, draft: false, prerelease: false,
  assets: [{ name: 'Grape.apk', browser_download_url: `${url}/releases/download/${tag}/Grape.apk` }],
});

test('offers only newer stable versions with an official APK', () => {
  expect(availableUpdate(release(), '1.0.0', null)).toEqual({
    version: '1.2.0', url: `${url}/releases/tag/v1.2.0`, apkUrl: `${url}/releases/download/v1.2.0/Grape.apk`,
  });
  expect(availableUpdate(release('1.2.0'), '1.0.0', null)).not.toBeNull();
  for (const current of ['1.2.0', '1.3.0', 'broken']) expect(availableUpdate(release(), current, null)).toBeNull();
  expect(availableUpdate(release(), '1.0.0', '1.2.0')).toBeNull();
});
test.each([
  null, [], {}, { ...release(), draft: true }, { ...release(), prerelease: true },
  { ...release(), tag_name: 'v1.2.0-beta' }, { ...release(), tag_name: 'v01.2.0' },
  { ...release(), assets: [] }, { ...release(), html_url: `${url}/releases/tag/v1.3.0` },
  { ...release(), html_url: 'https://github.com/Attacker/Grape/releases/tag/v1.2.0' },
])('rejects malformed, preview, mismatched or missing releases (%j)', (payload) => {
  expect(availableUpdate(payload, '1.0.0', null)).toBeNull();
});

test('selects the normal versioned APK even when the debug asset is listed first', () => {
  const payload = release();
  const asset = (name: string) => ({
    name, browser_download_url: `${url}/releases/download/v1.2.0/${name}`,
  });
  payload.assets = [asset('grape-1.2.0-debug.apk'), asset('grape-1.2.0.apk')];
  expect(availableUpdate(payload, '1.0.0', null)?.apkUrl)
    .toBe(`${url}/releases/download/v1.2.0/grape-1.2.0.apk`);
  payload.assets = [asset('grape-1.2.0-debug.apk')];
  expect(availableUpdate(payload, '1.0.0', null)).toBeNull();
});

test('selects device ABI order, with universal fallback and no debug/incompatible fallback', () => {
  const asset = (name: string) => ({
    name, browser_download_url: `${url}/releases/download/v1.2.0/${name}`,
  });
  const payload = { ...release(), assets: [
    asset('grape-1.2.0-x86.apk'), asset('grape-1.2.0-debug.apk'), asset('grape-1.2.0.apk'),
    asset('grape-1.2.0-armeabi-v7a.apk'), asset('grape-1.2.0-arm64-v8a.apk'),
  ] };
  expect(availableUpdate(payload, '1.0.0', null, ['arm64-v8a', 'armeabi-v7a'])?.apkUrl)
    .toContain('-arm64-v8a.apk');
  expect(availableUpdate(payload, '1.0.0', null)?.apkUrl).toContain('/grape-1.2.0.apk');
  expect(availableUpdate({ ...payload, assets: payload.assets.slice(0, 2) }, '1.0.0', null, ['arm64-v8a']))
    .toBeNull();
});
test.each([
  'https://github.com/SeedWorksLab/Banana/releases/download/v1.2.0/Grape.apk',
  'http://github.com/SeedWorksLab/Grape/releases/download/v1.2.0/Grape.apk',
  'https://github.com@evil.example/SeedWorksLab/Grape/releases/download/v1.2.0/Grape.apk',
  `${url}/releases/download/v1.2.0/Grape.apk?redirect=evil`,
  `${url}/releases/download/v1.3.0/Grape.apk`,
  `${url}/releases/download/v1.2.0/../Grape.apk`,
])('rejects APK links outside the exact official release (%s)', (apkUrl) => {
  const payload = release();
  payload.assets[0].browser_download_url = apkUrl;
  expect(availableUpdate(payload, '1.0.0', null)).toBeNull();
});
