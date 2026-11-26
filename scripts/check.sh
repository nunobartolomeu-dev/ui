#!/bin/sh
# The one check: generic QA (secrets, CVEs, shellcheck, linters) + this kind's lint/types/tests/build. CI and humans run it.
# Usage: scripts/check.sh      (all tools in Docker; exits non-zero on any problem)
set -eu
cd "$(dirname "$0")/.."
. ./project.env
step() { printf '\n== %s\n' "$1"; }
N=scripts/node.sh

case $KIND in
  web | worker)
    step "npm install (lockfile)"
    if [ -f package-lock.json ]; then $N npm ci --no-audit --no-fund; else $N npm install --no-audit --no-fund; fi
    ;;
esac

scripts/qa.sh .

case $KIND in
  web | worker)
    step "eslint"
    $N npx eslint . --max-warnings 0
    step "tsc"
    $N npx tsc --noEmit
    [ "$KIND" != web ] || $N npx tsc --noEmit -p functions
    step "vitest"
    $N npx vitest run
    ;;
esac
case $KIND in
  web)
    step "vite build"
    $N npx vite build
    ;;
  worker)
    step "wrangler dry-run build (dev + production)"
    $N npx wrangler deploy --dry-run --env dev --outdir /tmp/out-dev
    $N npx wrangler deploy --dry-run --env production --outdir /tmp/out-prod
    grep -q "\"$(cat VERSION)\"" public/version.json || { echo "public/version.json must say VERSION ($(cat VERSION))"; exit 1; }
    ;;
  static)
    step "site files"
    [ -f functions/_middleware.ts ] || { echo "functions/_middleware.ts (dev gate) missing"; exit 1; }
    [ -f site/index.html ] || { echo "site/index.html missing"; exit 1; }
    grep -q "\"$(cat VERSION)\"" site/version.json || { echo "site/version.json must say VERSION ($(cat VERSION))"; exit 1; }
    ;;
esac
# Design system gate: rebuild, then the interactive state tests (hover/click/focus/select/toasts/banners/theming) in light + dark.
# Theme contract: colours live only in src/tokens.css (apps re-theme by overriding tokens), never as literals in components.
if grep -nE '#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb)\(' src/*.css | grep -v '^src/tokens.css'; then echo "literal colour outside src/tokens.css: use a token"; exit 1; fi
scripts/build.sh >/dev/null
scripts/states.sh 2>&1 | grep -q "all checks passed" || { echo "states.sh failed (run scripts/states.sh)"; exit 1; }
scripts/responsive-check.sh >/dev/null 2>&1 || { echo "responsive-check failed (run scripts/responsive-check.sh)"; exit 1; }
printf '\n== check OK\n'
