const fs = require('fs');
const path = require('path');

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version || '')) {
  console.error('usage: node scripts/update-version.js <semantic-version>');
  process.exit(1);
}

const appPath = path.join(__dirname, '..', 'app.json');
const config = JSON.parse(fs.readFileSync(appPath, 'utf8'));
const currentCode = config.expo.android?.versionCode ?? 0;
const nextCode = process.env.SEED_VERSION_CODE === undefined
  ? currentCode + 1 : Number(process.env.SEED_VERSION_CODE);
if (!Number.isSafeInteger(nextCode) || nextCode <= currentCode || nextCode > 2100000000) {
  console.error('Android versionCode must increase and remain within the Android limit.');
  process.exit(1);
}
config.expo.version = version;
config.expo.android = { ...config.expo.android, versionCode: nextCode };
fs.writeFileSync(appPath, JSON.stringify(config, null, 2) + '\n');
process.stdout.write(String(nextCode));
