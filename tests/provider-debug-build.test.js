const configure = require('../app.config');

describe('provider debug build flag', () => {
  const original = process.env.GRAPE_PROVIDER_DEBUG;
  afterEach(() => {
    if (original === undefined) delete process.env.GRAPE_PROVIDER_DEBUG;
    else process.env.GRAPE_PROVIDER_DEBUG = original;
  });
  test.each([undefined, '0'])('normal app stays unchanged with flag %s', (flag) => {
    if (flag === undefined) delete process.env.GRAPE_PROVIDER_DEBUG;
    else process.env.GRAPE_PROVIDER_DEBUG = flag;
    const config = configure();
    expect(config.android.package).toBe('lab.seedworks.grape');
    expect(config.name).toBe('Grape');
    expect(config.extra.providerDebug).toBe(false);
    expect(config.plugins).toContainEqual(['./plugins/provider-debug', { enabled: false }]);
  });
  it('requires an explicit flag and separates the debug app', () => {
    process.env.GRAPE_PROVIDER_DEBUG = '1';
    const config = configure();
    expect(config.android.package).toBe('lab.seedworks.grape.providerdebug');
    expect(config.extra.providerDebug).toBe(true);
    expect(config.plugins).toContainEqual(['./plugins/provider-debug', { enabled: true }]);
  });
  it('rejects ambiguous flag values', () => {
    process.env.GRAPE_PROVIDER_DEBUG = 'true';
    expect(configure).toThrow();
  });
  it('guards the isolated identity and bundle flag, permits standalone release builds, and removes stale guards', () => {
    const { configureGradle } = require('../plugins/provider-debug');
    const base = 'apply plugin: "com.android.application"\n';
    const flagged = configureGradle(base, true);
    expect(flagged).toContain('throw new GradleException');
    expect(flagged).toContain('android.defaultConfig.applicationId != "lab.seedworks.grape.providerdebug"');
    expect(flagged).toContain('System.getenv("GRAPE_PROVIDER_DEBUG") != "1"');
    expect(flagged).not.toContain('contains("release")');
    expect(configureGradle(flagged, true)).toBe(flagged);
    expect(configureGradle(flagged, false)).toBe(base);
    const legacy = base + '\n// Grape provider debug: debug APKs only\nold guard\n// End Grape provider debug\n';
    expect(configureGradle(legacy, true)).toBe(flagged);
    expect(configureGradle(legacy, false)).toBe(base);
  });
});
