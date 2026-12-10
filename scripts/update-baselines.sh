#!/bin/sh
# Regenerate the visual-regression baselines (tests/visual/*.png) after an intended visual change.
# Look at the changed PNGs before committing them.
set -eu
cd "$(dirname "$0")/.."
UPDATE=1 scripts/gate-browser.sh visual
echo "baselines rewritten in tests/visual (review the changed PNGs, then commit)"
