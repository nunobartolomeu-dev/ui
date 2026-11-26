#!/bin/sh
# Optional responsive gate for web/static projects. Reads responsive.conf (project-owned; none = skipped, exit 0):
#   dir <folder>        static folder to serve (default site; web projects: dist)
#   page <path>         a page to test, relative to dir (repeat)
#   notouch <path>      page exempt from the touch checks (optional, repeat)
# Each page at 390x844 (touch), 768x1024 (touch), 1440x900, light + dark: fails on horizontal overflow, small touch targets,
# <16px form fields on touch. Optional scripts/responsive-extra.mjs (project-owned) adds custom interactions.
# Usage: scripts/responsive-check.sh [out-dir]   (shots default ~/.cache/review/<name>-responsive; Playwright in Docker)
set -eu
cd "$(dirname "$0")/.."
[ -f responsive.conf ] || { echo "responsive: no responsive.conf, skipped"; exit 0; }
. ./project.env
PAGES=$(sed -n 's/^page  *//p' responsive.conf | tr '\n' ' ')
[ -n "$PAGES" ] || { echo "responsive: no pages in responsive.conf, skipped"; exit 0; }
NO_TOUCH=$(sed -n 's/^notouch  *//p' responsive.conf | tr '\n' ' ')
DIR=$(sed -n 's/^dir  *//p' responsive.conf | head -1); DIR=${DIR:-site}
[ -d "$DIR" ] || { echo "responsive: folder $DIR missing (build first)"; exit 1; }
OUT="${1:-$HOME/.cache/review/$NAME-responsive}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); PORT="${PORT:-8793}"
EXTRA=/dev/null; [ ! -f scripts/responsive-extra.mjs ] || EXTRA=/w/scripts/responsive-extra.mjs
docker run --rm --network host -u "$(id -u):$(id -g)" -v "$PWD:/w:ro" -v "$OUT:/out" -e HOME=/tmp -e npm_config_cache=/tmp/.npm \
  -e BASE="http://localhost:$PORT/" -e PAGES="$PAGES" -e NO_TOUCH="$NO_TOUCH" mcr.microsoft.com/playwright:v1.64.1-noble sh -c '
  mkdir -p /tmp/pw && cd /tmp/pw && npm i -s playwright@1.64.1 >/dev/null 2>&1
  (python3 -m http.server '"$PORT"' --directory /w/'"$DIR"' >/dev/null 2>&1 &) ; sleep 1
  cp /w/scripts/responsive-check.mjs . && { [ '"$EXTRA"' = /dev/null ] || cp '"$EXTRA"' .; } && node responsive-check.mjs' | tee "$OUT/result.txt"
grep -q "all checks passed" "$OUT/result.txt"
echo "shots in $OUT"
