#!/usr/bin/env bash
# Package the build from the same workflow run. This script never publishes.
set -euo pipefail
artifacts="$1"
output="$2"
commit="$3"
[[ "$commit" =~ ^[0-9a-f]{40}$ ]]
version="$(node -p "require('./app.config.json').version")"
[[ "$version" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]
awk -v version="$version" '$1=="##" && $2=="[" version "]" && $3=="-" {found=1} END {exit !found}' CHANGELOG.md
stem="htmlapps-font-subsetter-v$version"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
for file in index.html index.self-extract.html dependency-manifest.json self-extract-manifest.json build-size-report.json; do
  test -s "$artifacts/$file"
  cp -- "$artifacts/$file" "$stage/"
done
# Prevent packaging a valid artifact from a different release version.
node - "$stage/index.html" "$version" <<'JS'
const html = require('node:fs').readFileSync(process.argv[2], 'utf8');
const embedded = html.match(/const APP_CONFIG = (\{[^\n]*\});/);
if (!embedded || JSON.parse(embedded[1]).version !== process.argv[3]) {
  throw new Error('Built HTML version does not match app.config.json');
}
JS
cp -- README.md README.ja.md README-FIRST.txt LICENSE THIRD_PARTY_NOTICES.md CHANGELOG.md CONTRIBUTING.md VERIFY_OFFLINE.md SECURITY.md "$stage/"
mkdir -p "$stage/assets" "$stage/vendor"
cp -- assets/favicon.svg assets/screenshot*.png assets/font-subsetter-*.mp4 "$stage/assets/"
cp -- vendor/README.md vendor/LICENSE.* "$stage/vendor/"
node - "$stage" "$version" "$commit" <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const [stage, version, commit] = process.argv.slice(2);
const htmlSha256 = createHash('sha256').update(fs.readFileSync(path.join(stage,'index.html'))).digest('hex');
fs.writeFileSync(path.join(stage,'RELEASE.json'), JSON.stringify({version, tag:'v'+version, commit, htmlSha256}, null, 2)+'\n');
JS
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
# Use a fresh archive even when reusing a local output directory.
rm -f -- "$output/$stem.zip"
cp -- "$stage/index.html" "$output/$stem.html"
cp -- "$stage/index.self-extract.html" "$output/$stem.self-extract.html"
(cd -- "$stage" && zip -q -r "$output/$stem.zip" .)
(cd -- "$output" && sha256sum "$stem.html" "$stem.self-extract.html" "$stem.zip" > SHA256SUMS.txt)
