#!/bin/sh
# Scaffold test (#456): create a fresh kit project (kit/scripts/new.sh static --local), vendor every page template into it with
# `scripts/vendor.sh --template <name>`, then load each page in Chromium from there (tests/scaffold-check.mjs) and run kit-audit on the project.
# Needs Docker + the kit checkout (~/personal/kit); not part of check.sh (copier needs the network). Usage: scripts/scaffold-test.sh
set -eu
cd "$(dirname "$0")/.."
KIT=${KIT:-$HOME/personal/kit}
T=${T:-$HOME/.cache/scaffold-test}
. scripts/gate-lock.sh
rm -rf "$T"; mkdir -p "$T"
"$KIT/scripts/new.sh" scaf static --local --defaults --dir "$T" >/dev/null
for n in dashboard table board form detail states; do BV_ALLOW_DIRTY=1 scripts/vendor.sh --template "$n" "$T/scaf/site/$n" >/dev/null; done
for f in bv.css bv.js fonts; do [ -e "$T/scaf/site/dashboard/$f" ] || { echo "vendor.sh did not copy $f"; exit 1; }; done
echo "== kit-audit on the scaffolded project"
python3 -I scripts/kit-audit.py "$T/scaf" | tee "$T/audit.txt"
! grep -Eq '^\| (overrides|important|inline|handbuilt) +\| +[1-9]' "$T/audit.txt" || { echo "kit-audit found problems"; exit 1; }
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/w:ro" -v "$T/scaf/site:/site:ro" -e HOME=/tmp -e BASE=http://localhost:8797/ mcr.microsoft.com/playwright:v1.64.1-noble sh -c '
  (python3 -m http.server 8797 --directory /site >/dev/null 2>&1 &)
  for i in $(seq 50); do python3 -c "import urllib.request as u; u.urlopen(\"http://localhost:8797/\")" 2>/dev/null && break; sleep .2; done
  cd /w && node tests/scaffold-check.mjs' | tee "$T/check.txt"
grep -q "all checks passed" "$T/check.txt"
