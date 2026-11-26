#!/bin/sh
# ui-owned extra gate (run by the kit check.sh): design-system build + interactive state tests. Not touched by kit updates.
set -eu
cd "$(dirname "$0")/.."
# Design system gate: rebuild, then the interactive state tests (hover/click/focus/select/toasts/banners/theming) in light + dark.
# Theme contract: colours live only in src/tokens.css (apps re-theme by overriding tokens), never as literals in components.
if grep -nE '#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb)\(' src/*.css | grep -v '^src/tokens.css'; then echo "literal colour outside src/tokens.css: use a token"; exit 1; fi
scripts/build.sh >/dev/null
scripts/states.sh 2>&1 | grep -q "all checks passed" || { echo "states.sh failed (run scripts/states.sh)"; exit 1; }
