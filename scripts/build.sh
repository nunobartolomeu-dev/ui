#!/bin/sh
# Bundle src/*.css (+ Open Props) into site/v1/bv.css with lightningcss, drop unused Open Props tokens. Docker only.
set -eu
cd "$(dirname "$0")/.."
[ -d node_modules/lightningcss-cli ] || scripts/node.sh npm install --no-audit --no-fund
scripts/node.sh npx lightningcss --bundle --minify --targets '>= 0.5%, last 2 versions, Chrome >= 111, Firefox >= 121, Safari >= 16.4' src/bv.css -o site/v1/bv.css
for n in bv bv-tokens; do
  [ $n = bv ] || scripts/node.sh npx lightningcss --bundle --minify --targets '>= 0.5%, last 2 versions, Chrome >= 111, Firefox >= 121, Safari >= 16.4' src/$n.css -o site/v1/$n.css
  scripts/node.sh node scripts/hover-gate.mjs site/v1/$n.css
  scripts/node.sh node scripts/prune-props.mjs site/v1/$n.css
  printf '%s.css: %s bytes, %s gzip\n' $n "$(wc -c < site/v1/$n.css)" "$(gzip -9c site/v1/$n.css | wc -c)"
done
scripts/node.sh node scripts/scoped.mjs site/v1/bv.css site/v1/bv-scoped.css
printf 'bv-scoped.css: %s bytes, %s gzip\n' "$(wc -c < site/v1/bv-scoped.css)" "$(gzip -9c site/v1/bv-scoped.css | wc -c)"
scripts/build-js.sh
# Version banner (first line: version only, no file name; from VERSION; release-please keeps it current through the x-release-please-version marker): vendor.sh and kit-audit read it.
v=$(cat VERSION)
for f in bv.css bv-tokens.css bv-scoped.css bv.js bv.mjs bv-data.js bv-data.mjs; do
  sed -i '1{/^\/\* Bona Vulpes UI /d}' "site/v1/$f"
  sed -i "1i /* Bona Vulpes UI $v x-release-please-version */" "site/v1/$f"
done
# Site pages (nav + component reference in the kit app shell): docs/components.mjs + src/*.css -> site/components/*.html (fails when a .bv-* class has no entry)
scripts/node.sh node scripts/gen-site.mjs
# Cache-bust the demo pages: stamp a content hash on bv.css/bv.js links (Cloudflare tells browsers to cache /v1/* for hours).
# Only the pages' own links (="v1/ or ="../v1/): the full addresses in the lines shown for copying stay clean (#915).
for f in bv.css bv.js bv-data.js; do
  h=$(sha256sum "site/v1/$f" | cut -c1-8)
  sed -i -E "s#(=\"(\.\./)*)v1/$f(\?v=[0-9a-f]+)?\"#\1v1/$f?v=$h\"#g" site/*.html site/components/*.html site/templates/*.html
done
# Compose twin: tokens.css -> compose/src/com/bonavulpes/ui/BvTokens.kt (commit the output)
scripts/node.sh node scripts/gen-compose-tokens.mjs
# Compose twin: the brand logo (site/v1/logos/bona-vulpes.svg) -> BvFoxLogo.kt (commit the output)
scripts/node.sh node scripts/gen-compose-logo.mjs
# README token table: src/tokens.css -> README.md (between the tokens:start/end markers; commit the output)
scripts/node.sh node scripts/gen-token-docs.mjs
# Public API manifest: src/*.css + src/*.js -> api/current.json (commit the output; scripts/api-check.mjs compares it with api/baseline.json)
scripts/node.sh node scripts/gen-api.mjs
