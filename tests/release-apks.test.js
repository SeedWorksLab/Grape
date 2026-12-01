const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const script = path.join(root, 'scripts/stage-apk.js');

test('seed builds isolated normal and Provider debug variants and stages distinct versioned artifacts', () => {
  // Seed itself requires Python 3.11+ and uses this same standard TOML parser.
  const config = JSON.parse(execFileSync('python3', ['-c',
    'import json,tomllib; print(json.dumps(tomllib.load(open(".seedworks/release.toml","rb"))))',
  ], { cwd: root, encoding: 'utf8' }));
  expect(config.build.env.GRAPE_PROVIDER_DEBUG).toBe('0');
  const steps = config.build.steps;
  const releaseBuild = steps.findIndex((step) => step.run.includes('assembleRelease'));
  const debugBuild = steps.findIndex((step) => step.run.includes('assembleDebug'));
  const stageRelease = steps.findIndex((step) => step.run.join(' ') === 'node scripts/stage-apk.js release');
  const stageDebug = steps.findIndex((step) => step.run.join(' ') === 'node scripts/stage-apk.js debug');
  expect(releaseBuild).toBeGreaterThan(-1);
  expect(stageRelease).toBe(releaseBuild + 1);
  expect(debugBuild).toBe(stageRelease + 2);
  expect(stageDebug).toBe(debugBuild + 1);
  expect(steps[debugBuild - 1].run).toContain('prebuild');
  expect(steps[debugBuild - 1].env.GRAPE_PROVIDER_DEBUG).toBe('1');
  expect(steps[debugBuild].env.GRAPE_PROVIDER_DEBUG).toBe('1');
  expect(steps[releaseBuild].env?.GRAPE_PROVIDER_DEBUG ?? config.build.env.GRAPE_PROVIDER_DEBUG).toBe('0');
  const restore = steps[stageDebug + 1];
  expect(restore.run).toContain('prebuild');
  expect(restore.env?.GRAPE_PROVIDER_DEBUG ?? config.build.env.GRAPE_PROVIDER_DEBUG).toBe('0');
  expect(config.artifacts.map((artifact) => artifact.name.replace('{version}', '1.2.3')))
    .toEqual(['grape-1.2.3.apk', 'grape-1.2.3-debug.apk']);
  expect(config.artifacts.map((artifact) => artifact.path))
    .toEqual(['build/apks/app-release.apk', 'build/apks/app-debug.apk']);
  expect(config.release.checksums).toBe(true);
});

test('preserves both APKs outside generated native projects and rejects missing or empty builds', () => {
  const fixture = fs.mkdtempSync('/tmp/opencode/grape-apks-test-');
  const run = (variant) => execFileSync(process.execPath, [script, variant],
    { cwd: fixture, encoding: 'utf8', stdio: 'pipe' });
  try {
    expect(() => run('invalid')).toThrow();
    expect(() => run('release')).toThrow();
    for (const variant of ['release', 'debug']) {
      const source = path.join(fixture, 'android/app/build/outputs/apk', variant, `app-${variant}.apk`);
      fs.mkdirSync(path.dirname(source), { recursive: true });
      fs.writeFileSync(source, '');
      expect(() => run(variant)).toThrow();
      fs.writeFileSync(source, `${variant} APK fixture`);
      run(variant);
      fs.rmSync(path.join(fixture, 'android'), { recursive: true });
    }
    expect(fs.readFileSync(path.join(fixture, 'build/apks/app-release.apk'), 'utf8')).toBe('release APK fixture');
    expect(fs.readFileSync(path.join(fixture, 'build/apks/app-debug.apk'), 'utf8')).toBe('debug APK fixture');
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});
