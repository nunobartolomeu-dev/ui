#!/bin/sh
# Per-commit quick check (about 1-2 min): lint, build, then targeted Chromium-only gate modes. The full scripts/check.sh runs once, after the last commit.
# Usage: scripts/check-quick.sh [gate mode ...]    (default: a11y theme; modes: a11y keyboard contrast scale theme layers forced motion rtl anchor behaviour visual perf)
# Runs niced, behind the cross-worktree gate lock (scripts/gate-lock.sh), one container at a time.
set -eu
cd "$(dirname "$0")/.."
[ -d node_modules/@axe-core ] || scripts/node.sh npm ci --no-audit --no-fund
nice -n 10 scripts/node.sh npx stylelint "src/*.css" --max-warnings 0
nice -n 10 scripts/node.sh npx eslint . --max-warnings 0
nice -n 10 scripts/build.sh >/dev/null
modes="${*:-a11y theme}"
for m in $modes; do
  echo "== $m (chromium)"
  out=$(BROWSERS=chromium OUT="$HOME/.cache/review/ui-gate-quick-$(basename "$PWD")/$m" nice -n 10 scripts/gate-browser.sh "$m") || { echo "$out" | grep -v '^ok'; exit 1; }
  echo "$out" | grep -v '^ok' || true
done
echo "== quick check done (the full scripts/check.sh still runs once before the PR)"
