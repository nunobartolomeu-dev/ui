#!/bin/sh
# Per-commit quick check (about 1-2 min): lint, build, then targeted Chromium-only gate modes. The full scripts/check.sh runs once, after the last commit.
# Usage: scripts/check-quick.sh [gate mode ...]    (default: a11y theme; modes: a11y keyboard contrast scale theme layers forced motion rtl anchor behaviour visual perf)
# Runs niced, behind the cross-worktree gate lock (scripts/gate-lock.sh), one container at a time.
set -eu
cd "$(dirname "$0")/.."
# ktlint, the same command as scripts/qa.sh, only when a compose/ file changed (vs origin/main, plus uncommitted and untracked).
changed=$( { git diff --name-only origin/main; git ls-files --others --exclude-standard; } 2>/dev/null | sort -u )
if printf '%s\n' "$changed" | grep -q '^compose/.*\.kts\?$'; then
  echo "== ktlint (compose/ changed)"
  nice -n 10 docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/w" -w /w eclipse-temurin:21-jre sh -c \
    'cd /tmp && curl -sSLO https://github.com/pinterest/ktlint/releases/download/1.5.0/ktlint && chmod +x ktlint && cd /w && /tmp/ktlint --relative "**/*.kt" "**/*.kts" "!**/build/**"'
else
  echo "== ktlint skipped (no compose/ change)"
fi
[ -d node_modules/@axe-core ] || scripts/node.sh npm ci --no-audit --no-fund
nice -n 10 scripts/node.sh npx stylelint "src/*.css" --max-warnings 0
nice -n 10 scripts/node.sh npx eslint . --max-warnings 0
echo "== biome lint"
git ls-files -z '*.js' '*.mjs' '*.ts' '*.tsx' '*.jsx' ':!:*.d.ts' | xargs -0 nice -n 10 docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/w" -w /w node:22.23.3-bookworm npx -y @biomejs/biome@1.9.4 lint
nice -n 10 scripts/api-diff.sh --check
nice -n 10 scripts/build.sh >/dev/null
scripts/site-conventions.sh
scripts/node.sh node scripts/completeness-check.mjs
scripts/node.sh node scripts/api-check.mjs
modes="${*:-a11y theme}"
for m in $modes; do
  echo "== $m (chromium)"
  out=$(BROWSERS=chromium OUT="$HOME/.cache/review/ui-gate-quick-$(basename "$PWD")/$m" nice -n 10 scripts/gate-browser.sh "$m") || { echo "$out" | grep -v '^ok'; exit 1; }
  echo "$out" | grep -v '^ok' || true
done
echo "== quick check done (the full scripts/check.sh still runs once before the PR)"
