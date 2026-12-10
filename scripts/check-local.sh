#!/bin/sh
# ui-owned extra gate (run by the kit check.sh): design-system build + interactive state tests. Not touched by kit updates.
set -eu
cd "$(dirname "$0")/.."
# Static kind never runs npm ci in check.sh: install the locked node deps here (stylelint, eslint, axe, playwright gate).
scripts/node.sh npm ci --no-audit --no-fund >/dev/null
# Design system gate: rebuild, then the interactive state tests (hover/click/focus/select/toasts/banners/theming) in light + dark.
# Lint (stylelint standard + no literal colours outside src/tokens.css; eslint for bv.js and scripts), 0 warnings.
scripts/node.sh npx stylelint "src/*.css" --max-warnings 0 || { echo "stylelint failed (run scripts/node.sh npx stylelint src/*.css)"; exit 1; }
scripts/node.sh npx eslint . --max-warnings 0 || { echo "eslint failed"; exit 1; }
scripts/build.sh >/dev/null
scripts/states.sh 2>&1 | grep -q "all checks passed" || { echo "states.sh failed (run scripts/states.sh)"; exit 1; }
# Accessibility: axe on every demo page (light + dark, presets) and AA contrast over the token pairs.
scripts/gate-browser.sh a11y > /dev/null 2>&1 || { echo "a11y failed (run scripts/gate-browser.sh a11y)"; exit 1; }
scripts/gate-browser.sh contrast > /dev/null 2>&1 || { echo "contrast failed (run scripts/gate-browser.sh contrast)"; exit 1; }
scripts/gate-browser.sh scale > /dev/null 2>&1 || { echo "scale failed (run scripts/gate-browser.sh scale)"; exit 1; }
# Cascade layers: all kit rules are layered (app CSS wins without !important).
scripts/gate-browser.sh layers > /dev/null 2>&1 || { echo "layers failed (run scripts/gate-browser.sh layers)"; exit 1; }
# Windows high contrast (forced-colors): selected/checked/disabled/focus/borders stay visible.
scripts/gate-browser.sh forced > /dev/null 2>&1 || { echo "forced-colors failed (run scripts/gate-browser.sh forced)"; exit 1; }
# Reduced motion covers every transition/animation; RTL (dir=rtl) mirrors every demo page without overflow.
scripts/gate-browser.sh motion > /dev/null 2>&1 || { echo "reduced-motion failed (run scripts/gate-browser.sh motion)"; exit 1; }
scripts/gate-browser.sh rtl > /dev/null 2>&1 || { echo "rtl failed (run scripts/gate-browser.sh rtl; screenshots in ~/.cache/review/ui-gate/rtl-*.png)"; exit 1; }
# Menus/tooltips placement (native anchor positioning and the bv.js fallback), container queries in a 280px slot.
scripts/gate-browser.sh anchor > /dev/null 2>&1 || { echo "anchor/container failed (run scripts/gate-browser.sh anchor)"; exit 1; }
# Visual regression: every demo page x light/dark x phone/desktop against the pixel-hash manifest tests/visual/manifest.json (diff images in ~/.cache/review/ui-gate).
# Intended change? scripts/update-baselines.sh, look at the PNGs, commit them.
scripts/gate-browser.sh visual > /dev/null 2>&1 || { echo "visual regression failed (run scripts/gate-browser.sh visual; diffs in ~/.cache/review/ui-gate)"; exit 1; }
