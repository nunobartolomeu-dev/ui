#!/bin/sh
# Deploy to Cloudflare (wrangler in Docker). Reads CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID from the environment or .env.
# Usage: scripts/deploy.sh dev|prod|setup [--if-configured]
#   dev   Pages branch `dev` (dev.<name>.pages.dev, dev.<subdomain>.bonavulpes.com) / `wrangler deploy --env dev`
#   prod  Pages branch `main` (<subdomain>.bonavulpes.com)                      / `wrangler deploy --env production`
#   setup points to ~/personal/kit/scripts/cloudflare.sh (one-time project, domains, DNS, deploy token, CI secrets)
#   --if-configured  exit 0 quietly when the credentials are missing (CI before ci-secrets.sh was run)
# kind 'other' has no deploy: edit this script for the project.
set -eu
cd "$(dirname "$0")/.."
. ./project.env
[ ! -f .env ] || { set -a; . ./.env; set +a; }
what=${1:?usage: scripts/deploy.sh dev|prod|setup [--if-configured]}
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  [ "${2:-}" = --if-configured ] && { echo "notice: no CLOUDFLARE_* credentials, skipping deploy (see the todo list: ~/personal/scripts/todo.sh)"; exit 0; }
  echo "Missing CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID (in .env or the environment)"; exit 1
fi
[ "$KIND" != other ] || { echo "kind 'other': no deploy configured (edit scripts/deploy.sh)"; exit 0; }
N=scripts/node.sh
wr() { $N npx wrangler@4.166.0 "$@"; }

case $what in
  setup) echo "Cloudflare setup (project, domains, DNS, deploy token, CI secrets): ~/personal/kit/scripts/cloudflare.sh ."; exit 0 ;;
  dev | prod)
    case $KIND in
      web) $N npm ci --no-audit --no-fund; $N npx vite build; dir=dist ;;
      static) dir=site ;;
      worker) dir= ;;
    esac
    if [ "$KIND" = worker ]; then
      env=$([ "$what" = prod ] && echo production || echo dev)
      $N npm ci --no-audit --no-fund
      wr deploy --env "$env"
    else
      branch=$([ "$what" = prod ] && echo main || echo dev)
      wr pages project create "$NAME" --production-branch main >/dev/null 2>&1 || true
      wr pages deploy "$dir" --project-name "$NAME" --branch "$branch" --commit-dirty=true
    fi ;;
  *) echo "usage: scripts/deploy.sh dev|prod|setup"; exit 2 ;;
esac
