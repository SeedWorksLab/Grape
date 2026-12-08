const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('the release workflow stages one universal APK from one native build', () => {
  const root = path.resolve(__dirname, '..');
  const config = JSON.parse(execFileSync('python3', ['-c',
    'import json,tomllib; print(json.dumps(tomllib.load(open(".seedworks/release.toml","rb"))))',
  ], { cwd: root, encoding: 'utf8' }));
  const builds = config.build.steps.filter(step => step.run.includes('assembleRelease'));
  expect(builds).toHaveLength(1);
  expect(builds[0].run).not.toContain('-Pseedworks.splitApks=true');
  expect(config.artifacts.map(a => a.name)).toEqual(['grape-{version}.apk']);
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'grape-stage-'));
  try {
    const stage = config.build.steps.find(step => config.artifacts[0].build_steps.includes(step.name));
    const run = () => execFileSync(process.execPath, [path.join(root, stage.run[1])], { cwd: fixture, stdio: 'pipe' });
    expect(stage.needs).toContain(builds[0].name);
    expect(() => run()).toThrow();
    const dir = path.join(fixture, 'android/app/build/outputs/apk/release');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'app-release.apk'), '');
    expect(() => run()).toThrow();
    fs.writeFileSync(path.join(dir, 'app-release.apk'), 'universal');
    run();
    expect(fs.readFileSync(path.join(fixture, config.artifacts[0].path), 'utf8')).toBe('universal');
  } finally { fs.rmSync(fixture, { recursive: true, force: true }); }
});
