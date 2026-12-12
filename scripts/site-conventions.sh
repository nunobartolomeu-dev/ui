#!/bin/sh
# The demo site (site/) must pass the same conventions test apps do (no style=, on*=, literal colours, .bv-* restyles); the vendored kit copy site/v1/ is the kit itself and is skipped.
cd "$(dirname "$0")/.." || exit 1
out=$(python3 -I scripts/app-conventions.py site 2>&1 | grep -v '^v1/' | grep -v '^app-conventions:')
[ -z "$out" ] && { echo "site conventions: ok"; exit 0; }
echo "$out"; exit 1
