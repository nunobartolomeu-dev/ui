#!/bin/sh
# Copy bv.css (+ bv.js + bv.mjs + bv.d.ts + bv-data.js/.mjs/.d.ts + fonts/) into another project (extensions can't load remote CSS).  Usage: scripts/vendor.sh <dest-dir>
set -eu
[ $# -eq 1 ] || { echo "usage: $0 <dest-dir>"; exit 1; }
src="$(dirname "$0")/../site/v1"
mkdir -p "$1/fonts" "$1/flags"
cp "$src/bv.css" "$src/bv-tokens.css" "$src/bv-scoped.css" "$src/bv.js" "$src/bv.mjs" "$src/bv.d.ts" "$src/bv-data.js" "$src/bv-data.mjs" "$src/bv-data.d.ts" "$src/format.d.ts" "$src/charts.d.ts" "$1/"
cp "$src"/fonts/* "$1/fonts/"
cp "$src"/flags/* "$1/flags/"
echo "vendored bv.css + bv-tokens.css + bv-scoped.css + bv.js + bv.mjs + bv.d.ts + bv-data.* + fonts + flags ($(cat "$(dirname "$0")/../VERSION")) into $1"
