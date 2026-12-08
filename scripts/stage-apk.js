#!/usr/bin/env node
// Stage the universal APK outside the generated Android project.
const fs = require('node:fs');
const path = require('node:path');

if (process.argv.length !== 2) {
  console.error('Usage: node scripts/stage-apk.js');
  process.exit(1);
}
const source = path.join('android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const target = path.join('build', 'apks', 'app-release.apk');
if (!fs.statSync(source).isFile() || fs.statSync(source).size === 0) {
  throw new Error(`Missing or empty APK: ${source}`);
}
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.copyFileSync(source, target);
console.log(`Preserved ${source} as ${target}`);
