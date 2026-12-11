#!/bin/sh
# bv.js + bv-data.js: two sources (src/bv.js core, src/bv-data.js data module: format, states, stat/spark, data table, charts; loads after the core)
# -> site/v1/bv[-data].js (classic scripts, window.bv* globals), site/v1/bv[-data].mjs (ES modules) and .d.ts (types from the JSDoc). Docker only. tsc --checkJs runs first.
set -eu
cd "$(dirname "$0")/.."
scripts/node.sh npx tsc -p tsconfig.json
for n in bv bv-data; do
  scripts/node.sh npx esbuild src/$n.js --bundle --format=iife --target=es2022 --legal-comments=inline --minify-whitespace --minify-syntax --log-level=warning --outfile=site/v1/$n.js
  scripts/node.sh npx esbuild src/$n.js --bundle --format=esm --target=es2022 --legal-comments=inline --minify-whitespace --minify-syntax --log-level=warning --outfile=site/v1/$n.mjs
done
scripts/node.sh npx tsc -p tsconfig.types.json
printf '\n/** Typed bv:* events: addEventListener("bv:select", (e) => e.detail.value). */\ndeclare global { interface GlobalEventHandlersEventMap extends BvEventMap {} }\n' >> site/v1/bv.d.ts
for n in bv bv-data; do printf '%s.js: %s bytes, %s gzip; %s.mjs: %s gzip\n' $n "$(wc -c < site/v1/$n.js)" "$(gzip -9c site/v1/$n.js | wc -c)" $n "$(gzip -9c site/v1/$n.mjs | wc -c)"; done
