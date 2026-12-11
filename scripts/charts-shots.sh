#!/bin/sh
# Screenshots of every charts.html section (phone + desktop, light + dark) for review, plus page errors / console warnings. Docker (Playwright), chromium only.
# Usage: scripts/charts-shots.sh [out-dir]   default ~/.cache/review/charts
set -eu
cd "$(dirname "$0")/.."
OUT="${1:-$HOME/.cache/review/charts}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); PORT="${PORT:-8797}"
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/w:ro" -v "$OUT:/out" -e HOME=/tmp -e BASE="http://localhost:$PORT/" mcr.microsoft.com/playwright:v1.64.1-noble sh -c '
  (python3 -m http.server '"$PORT"' --directory /w/site >/dev/null 2>&1 &)
  for i in $(seq 50); do python3 -c "import urllib.request as u; u.urlopen(\"http://localhost:'"$PORT"'/\")" 2>/dev/null && break; sleep .2; done
  cd /w && node scripts/charts-shots.mjs'
echo "shots in $OUT"
