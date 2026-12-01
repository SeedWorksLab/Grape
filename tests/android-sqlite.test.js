const { expo } = require('../package.json');

test('builds SQLite for the requested Android ABIs instead of using the ARM64-only prebuilt library', () => {
  expect(expo.autolinking.android.buildFromSource).toContain('expo-sqlite');
});
