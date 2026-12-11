#!/bin/sh
# Build the framework examples (examples/react, examples/sveltekit) in Docker: deps from their lockfiles, output in dist/ and build/ (ignored).
# scripts/gate-browser.sh examples then drives them. Usage: scripts/examples.sh [react|sveltekit]  (default both)
set -eu
cd "$(dirname "$0")/.."
for d in ${1:-react sveltekit}; do
  scripts/node.sh sh -c "cd examples/$d && npm ci --no-audit --no-fund --loglevel=error && npx vite build --logLevel warn"
  echo "examples/$d built"
done
