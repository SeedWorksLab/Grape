const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

test('version updates are isolated, preserve app settings, and reject reused build codes', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grape-release-test-'));
  try {
    fs.mkdirSync(path.join(root, 'scripts'));
    const script = path.join(root, 'scripts/update-version.js');
    fs.copyFileSync(path.join(__dirname, '../scripts/update-version.js'), script);
    const appPath = path.join(root, 'app.json');
    fs.writeFileSync(appPath, JSON.stringify({
      expo: { version: '0.1.0', android: { package: 'lab.seedworks.grape', allowBackup: false } },
    }));
    const env = { ...process.env };
    delete env.SEED_VERSION_CODE;
    expect(execFileSync(process.execPath, [script, '0.2.0'], { env, encoding: 'utf8' })).toBe('1');
    const config = JSON.parse(fs.readFileSync(appPath, 'utf8'));
    expect(config.expo).toEqual({
      version: '0.2.0',
      android: { package: 'lab.seedworks.grape', allowBackup: false, versionCode: 1 },
    });
    for (const [version, code] of [['0.3.0', '1'], ['invalid', '2'], ['0.3.0', '2100000001']]) {
      expect(() => execFileSync(process.execPath, [script, version], {
        env: { ...env, SEED_VERSION_CODE: code }, stdio: 'pipe',
      })).toThrow();
      expect(JSON.parse(fs.readFileSync(appPath, 'utf8'))).toEqual(config);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
