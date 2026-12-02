#!/usr/bin/env node
// Prebuild replaces the generated Android directory when switching identities.
// Preserve each APK outside that directory before generating the next variant.
const fs = require('node:fs');
const path = require('node:path');

const variant = process.argv[2];
if (!['release', 'debug'].includes(variant) || process.argv.length !== 3) {
  console.error('Usage: node scripts/stage-apk.js <release|debug>');
  process.exit(1);
}
const names = variant === 'release'
  ? ['universal', 'arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'].map((abi) => `app-${abi}-release.apk`)
  : ['app-release.apk'];
const copies = names.map((name) => ({
  source: path.join('android', 'app', 'build', 'outputs', 'apk', 'release', name),
  target: path.join('build', 'apks', variant === 'debug' ? 'app-debug.apk'
    : name === 'app-universal-release.apk' ? 'app-release.apk' : name),
}));
for (const { source } of copies) {
  if (!fs.statSync(source).isFile() || fs.statSync(source).size === 0) {
    throw new Error(`Missing or empty APK: ${source}`);
  }
}
for (const { source, target } of copies) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  console.log(`Preserved ${source} as ${target}`);
}
