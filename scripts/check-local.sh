#!/bin/sh
# ui-owned extra gate (run by the kit check.sh): design-system build + interactive state tests. Not touched by kit updates.
set -eu
cd "$(dirname "$0")/.."
# Design system gate: rebuild, then the interactive state tests (hover/click/focus/select/toasts/banners/theming) in light + dark.
# Lint (stylelint standard + no literal colours outside src/tokens.css; eslint for bv.js and scripts), 0 warnings.
scripts/node.sh npx stylelint "src/*.css" --max-warnings 0 || { echo "stylelint failed (run scripts/node.sh npx stylelint src/*.css)"; exit 1; }
scripts/node.sh npx eslint . --max-warnings 0 || { echo "eslint failed"; exit 1; }
scripts/build.sh >/dev/null
scripts/states.sh 2>&1 | grep -q "all checks passed" || { echo "states.sh failed (run scripts/states.sh)"; exit 1; }
