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
const name = `app-${variant}.apk`;
const source = path.join('android', 'app', 'build', 'outputs', 'apk', variant, name);
const target = path.join('build', 'apks', name);
if (!fs.statSync(source).isFile() || fs.statSync(source).size === 0) {
  throw new Error(`Missing or empty APK: ${source}`);
}
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.copyFileSync(source, target);
console.log(`Preserved ${source} as ${target}`);
