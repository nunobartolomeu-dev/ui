#!/bin/sh
# Interactive-state review: drives site/index.html in headless Chromium (Playwright, Docker), light AND dark, and saves
# element-level crops (hover, click, focus, open select, toast, banner...) plus assertions. Usage: [BROWSER=chromium|firefox|webkit] scripts/states.sh [out-dir]
# Default out: ~/.cache/review/ui5. PORT: the static server port inside the container (default 8791; no host networking, so it never clashes).
set -eu
cd "$(dirname "$0")/.."
. scripts/gate-lock.sh
[ -d node_modules/playwright ] || { echo "node_modules missing: run scripts/node.sh npm ci (the container uses the mounted playwright, no npm install per run)"; exit 1; }
OUT="${1:-$HOME/.cache/review/ui5}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); PORT="${PORT:-8791}"
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/w:ro" -v "$OUT:/out" -e HOME=/tmp -e npm_config_cache=/tmp/.npm \
  -e BASE="http://localhost:$PORT/" -e BROWSER="${BROWSER:-chromium}" mcr.microsoft.com/playwright:v1.64.1-noble sh -c '
  (python3 -m http.server '"$PORT"' --directory /w/site >/dev/null 2>&1 &) ; for i in $(seq 50); do python3 -c "import urllib.request as u; u.urlopen(\"http://localhost:'"$PORT"'/\")" 2>/dev/null && break; sleep .2; done
  cd /w && node scripts/states.mjs'
echo "shots in $OUT"
