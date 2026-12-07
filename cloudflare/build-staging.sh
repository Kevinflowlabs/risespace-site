#!/bin/sh
# Builds the staging site into dist/: site files (no .git), staging-size flight video, Worker entry and config.
set -e
rm -rf dist
mkdir dist
tar --exclude=.git --exclude=dist --exclude=.wrangler --exclude=cloudflare -cf - . | tar -xf - -C dist
cp cloudflare/worker.js dist/worker.js
cp cloudflare/wrangler.jsonc dist/wrangler.jsonc
cp cloudflare/staging-flight-recap.mp4 dist/assets/flight-recap.mp4
echo "staging build ready in dist/"
