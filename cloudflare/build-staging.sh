#!/bin/sh
# Builds the staging site into dist/: site files (no .git), Worker entry and config. Flight video is served from R2.
set -e
rm -rf dist
mkdir dist
tar --exclude=.git --exclude=dist --exclude=.wrangler --exclude=cloudflare -cf - . | tar -xf - -C dist
cp cloudflare/worker.js dist/worker.js
cp cloudflare/wrangler.jsonc dist/wrangler.jsonc
echo "staging build ready in dist/"
