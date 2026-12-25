#!/bin/sh
# Browser gate in the Playwright image (Docker only): axe a11y, AA contrast over the token pairs, visual regression.
# Usage: scripts/gate-browser.sh [a11y|keyboard|contrast|scale|theme|visual|perf|behaviour|states|shots|provider|press|all]   (default all); UPDATE=1 rewrites the visual baselines
# (use scripts/update-baselines.sh). Needs node_modules (npm ci). Diff images land in ~/.cache/review/ui-gate (OUT=...).
# Baselines (tests/visual/manifest.json: pixel hashes per 256px strip, ~13KB) are only valid from this image (same Chromium + fonts + rasteriser): never generate them anywhere else.
set -eu
cd "$(dirname "$0")/.."
. scripts/gate-lock.sh
mkdir -p tests/visual  # created by us, not by Docker (it would be root-owned)
MODE="${1:-all}"; PORT="${PORT:-8795}"
ENTRY=gate.mjs; case "$MODE" in behaviour|home|states|confirm|slow|examples|shots|shell|provider|press) ENTRY=behaviour.mjs;; esac  # tests/behaviour.mjs: bv.js wiring, events, CSP, framework examples
OUT="${OUT:-$HOME/.cache/review/ui-gate}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
[ -d node_modules/@axe-core ] || { echo "node_modules missing: run scripts/node.sh npm ci"; exit 1; }
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/w:ro" -v "$PWD/tests/visual:/w/tests/visual" -v "$OUT:/out" -e HOME=/tmp \
  -e BASE="http://localhost:$PORT/" -e MODE="$MODE" -e ENTRY="$ENTRY" -e REACT_URL="http://localhost:$((PORT + 1))/" -e SVELTE_URL="http://localhost:$((PORT + 2))/" -e REPS="${REPS:-1}" -e BROWSERS="${BROWSERS:-}" -e UPDATE="${UPDATE:-}" mcr.microsoft.com/playwright:v1.64.1-noble sh -c '
  (python3 -m http.server '"$PORT"' --directory /w/site >/dev/null 2>&1 &)
  (python3 -m http.server '"$((PORT + 1))"' --directory /w/examples/react/dist >/dev/null 2>&1 &)  # built by scripts/examples.sh
  (python3 -m http.server '"$((PORT + 2))"' --directory /w/examples/sveltekit/build >/dev/null 2>&1 &)
  for i in $(seq 50); do python3 -c "import urllib.request as u; u.urlopen(\"http://localhost:'"$PORT"'/\")" 2>/dev/null && break; sleep .2; done
  cd /w && node tests/"$ENTRY"' | tee "$OUT/gate.txt"
grep -q "all checks passed" "$OUT/gate.txt"
