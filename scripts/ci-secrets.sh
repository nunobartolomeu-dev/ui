#!/bin/sh
# Push CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID (and DATABASE_URL / DATABASE_URL_DEV when set) from .env to this repo's GitHub Actions secrets (values go to `gh` on
# stdin, never on a command line, never printed). Run once after creating .env, and again when a value changes.
# Usage: scripts/ci-secrets.sh [--dry-run]   (--dry-run: names only, no gh calls)
set -eu
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "Missing .env (copy .env.example)"; exit 1; }
dry=; [ "${1:-}" = --dry-run ] && dry=1
# git@host-alias:owner/repo.git or https://github.com/owner/repo(.git) -> owner/repo
repo=$(git remote get-url origin | sed -E 's#\.git$##; s#^.*[:/]([^/]+/[^/]+)$#\1#')
echo "repo: $repo${dry:+ (dry run)}"
set -a; . ./.env; set +a
for n in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID DATABASE_URL DATABASE_URL_DEV; do
  eval "v=\${$n:-}"
  case $n in DATABASE_URL*) [ -n "$v" ] || continue ;; esac   # optional
  if [ -z "$v" ]; then echo "$n: skipped (empty)"; continue; fi
  if [ -z "$dry" ]; then printf '%s' "$v" | gh secret set "$n" --repo "$repo" >/dev/null || { echo "$n: FAILED"; exit 1; }; fi
  echo "$n: ${dry:+would be }set"
done
