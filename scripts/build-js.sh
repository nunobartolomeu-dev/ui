#!/bin/sh
# bv.js: one source (src/bv.js, ES module, JSDoc-typed) -> site/v1/bv.js (classic script, window.bv* globals),
# site/v1/bv.mjs (ES module) and site/v1/bv.d.ts (types from the JSDoc). Docker only. tsc --checkJs runs first.
set -eu
cd "$(dirname "$0")/.."
scripts/node.sh npx tsc -p tsconfig.json
scripts/node.sh npx esbuild src/bv.js --bundle --format=iife --target=es2022 --legal-comments=inline --minify-whitespace --minify-syntax --log-level=warning --outfile=site/v1/bv.js
scripts/node.sh npx esbuild src/bv.js --bundle --format=esm --target=es2022 --legal-comments=inline --minify-whitespace --minify-syntax --log-level=warning --outfile=site/v1/bv.mjs
scripts/node.sh npx tsc -p tsconfig.types.json
printf '\n/** Typed bv:* events: addEventListener("bv:select", (e) => e.detail.value). */\ndeclare global { interface GlobalEventHandlersEventMap extends BvEventMap {} }\n' >> site/v1/bv.d.ts
printf 'bv.js: %s bytes, %s gzip; bv.mjs: %s gzip\n' "$(wc -c < site/v1/bv.js)" "$(gzip -9c site/v1/bv.js | wc -c)" "$(gzip -9c site/v1/bv.mjs | wc -c)"
