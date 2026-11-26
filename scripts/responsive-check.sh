#!/bin/sh
# Responsive gate: every demo page at 390x844 (touch), 768x1024 (touch), 1440x900, light + dark. Screenshots in
# ~/.cache/review/ui-responsive/ (override: scripts/responsive-check.sh <out-dir>); fails on horizontal overflow, small touch
# targets, <16px form fields on touch, a tab bar that covers content, a broken More sheet / dialog sheet. Playwright in Docker.
set -eu
cd "$(dirname "$0")/.."
OUT="${1:-$HOME/.cache/review/ui-responsive}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); PORT="${PORT:-8793}"
docker run --rm --network host -u "$(id -u):$(id -g)" -v "$PWD:/w:ro" -v "$OUT:/out" -e HOME=/tmp -e npm_config_cache=/tmp/.npm \
  -e BASE="http://localhost:$PORT/" mcr.microsoft.com/playwright:v1.64.1-noble sh -c '
  mkdir -p /tmp/pw && cd /tmp/pw && npm i -s playwright@1.64.1 >/dev/null 2>&1
  (python3 -m http.server '"$PORT"' --directory /w/site >/dev/null 2>&1 &) ; sleep 1
  cp /w/scripts/responsive-check.mjs . && node responsive-check.mjs' | tee "$OUT/result.txt"
grep -q "all checks passed" "$OUT/result.txt"
echo "shots in $OUT"
