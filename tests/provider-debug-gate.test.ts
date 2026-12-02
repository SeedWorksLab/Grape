describe('provider debug runtime gate', () => {
  // Initialize Expo's lazy fetch global before isolating/mocking native modules.
  beforeAll(() => { void globalThis.fetch; });
  test.each([
    ['android', true, 'lab.seedworks.grape.providerdebug', true],
    ['android', false, 'lab.seedworks.grape.providerdebug', false],
    ['android', true, 'lab.seedworks.grape', false],
    ['web', true, 'lab.seedworks.grape.providerdebug', false],
    ['ios', true, 'lab.seedworks.grape.providerdebug', false],
  ])('standalone production JS: platform %s / flag %s / installed package %s => %s', (os, flag, id, expected) => {
    const previous = __DEV__;
    Object.assign(globalThis, { __DEV__: false });
    jest.doMock('react-native', () => ({ Platform: { OS: os } }));
    jest.doMock('expo-constants', () => ({ __esModule: true, default: {
      expoConfig: { extra: { providerDebug: flag } },
    } }));
    jest.doMock('expo-application', () => ({ applicationId: id }));
    try {
      jest.isolateModules(() => {
        expect(require('../src/config/provider-debug').PROVIDER_DEBUG).toBe(expected);
      });
    } finally {
      Object.assign(globalThis, { __DEV__: previous });
    }
  });
});
