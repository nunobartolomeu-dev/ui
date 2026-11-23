#!/bin/sh
# Local dev server in Docker. Usage: scripts/dev.sh   (web: http://localhost:5173, worker: :8787, static: :8000)
# The laptop firewall blocks phones from reaching it; test on phones with the dev deploy (scripts/deploy.sh dev).
set -eu
cd "$(dirname "$0")/.."
. ./project.env
case $KIND in
  web)
    scripts/node.sh npm ci --no-audit --no-fund
    DOCKER_ARGS="-p 5173:5173" exec scripts/node.sh npx vite --host 0.0.0.0 ;;
  worker)
    scripts/node.sh npm ci --no-audit --no-fund
    DOCKER_ARGS="-p 8787:8787" exec scripts/node.sh npx wrangler dev --ip 0.0.0.0 --port 8787 ;;
  static)
    exec docker run --rm -p 8000:8000 -u "$(id -u):$(id -g)" -v "$PWD/site:/w:ro" -w /w python:3.12-slim python3 -m http.server 8000 ;;
  *)
    echo "kind 'other': no dev server in the kit; edit scripts/dev.sh for this project (it is yours now)"; exit 1 ;;
esac
