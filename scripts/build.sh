#!/bin/sh
# Bundle src/*.css (+ Open Props) into site/v1/bv.css with lightningcss, drop unused Open Props tokens. Docker only.
set -eu
cd "$(dirname "$0")/.."
[ -d node_modules/lightningcss-cli ] || scripts/node.sh npm install --no-audit --no-fund
scripts/node.sh npx lightningcss --bundle --minify --targets '>= 0.5%, last 2 versions, Chrome >= 111, Firefox >= 121, Safari >= 16.4' src/bv.css -o site/v1/bv.css
scripts/node.sh node scripts/prune-props.mjs site/v1/bv.css
printf 'bv.css: %s bytes, %s gzip\n' "$(wc -c < site/v1/bv.css)" "$(gzip -9c site/v1/bv.css | wc -c)"
