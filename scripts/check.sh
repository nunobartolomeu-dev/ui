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
# project-owned extra checks (not touched by kit updates)
if [ -f scripts/check-local.sh ]; then step "check-local"; scripts/check-local.sh; fi
case $KIND in
  web | static)
    # optional: pages listed in responsive.conf are tested at phone/tablet/desktop (skips cleanly when there is none)
    if [ -f responsive.conf ]; then step "responsive"; scripts/responsive-check.sh >/dev/null 2>&1 || { echo "responsive-check failed (run scripts/responsive-check.sh)"; exit 1; }; fi
    ;;
esac
printf '\n== check OK\n'
