#!/bin/sh
# ui-owned extra gate (run by the kit check.sh): design-system build + browser gate. Not touched by kit updates.
# Every step is timed and logged under $LOGS; independent browser steps run in parallel; the end prints a summary table, and
# every failure prints the tail of its log plus the exact command to rerun it.
set -u
cd "$(dirname "$0")/.." || exit 1
LOGS="${LOGS:-$HOME/.cache/review/ui-check}"; rm -rf "$LOGS"; mkdir -p "$LOGS"
GATE="$HOME/.cache/review/ui-gate"
RES="$LOGS/results"; : > "$RES"

# step <name> <rerun command shown on failure> <command...>: runs the command (output -> $LOGS/<name>.log), records "name|status|seconds|rerun".
step() {
  name="$1"; rerun="$2"; shift 2
  t0=$(date +%s)
  if "$@" > "$LOGS/$name.log" 2>&1; then st=ok; else st=FAIL; fi
  echo "$name|$st|$(($(date +%s) - t0))|$rerun" >> "$RES"
}
# Run the given steps' commands in parallel (each already wrapped in step) and wait for all of them.
# shellcheck disable=SC2329  # called through step "$@"
gate() { scripts/gate-browser.sh "$1"; }
# shellcheck disable=SC2329
states() { out=$(BROWSER="$1" scripts/states.sh "$HOME/.cache/review/ui5${2:-}" 2>&1); echo "$out"; echo "$out" | grep -q "all checks passed"; }

# Static kind never runs npm ci in check.sh: install the locked node deps here (stylelint, eslint, axe, playwright gate).
step npm-ci "scripts/node.sh npm ci" scripts/node.sh npm ci --no-audit --no-fund
# Lint (stylelint standard + no literal colours outside src/tokens.css; eslint for bv.js, scripts and tests), 0 warnings.
step stylelint 'scripts/node.sh npx stylelint "src/*.css"' scripts/node.sh npx stylelint "src/*.css" --max-warnings 0
step eslint "scripts/node.sh npx eslint ." scripts/node.sh npx eslint . --max-warnings 0
step build "scripts/build.sh" scripts/build.sh
# bv.format unit tests per locale (node, no browser)
step unit "scripts/node.sh node --test tests/format.test.mjs" scripts/node.sh node --test tests/format.test.mjs

# Interactive state tests (hover/click/focus/select/toasts/banners/theming, light + dark) on Chromium, Firefox and WebKit, in parallel.
step states-chromium "scripts/states.sh" states chromium &
step states-firefox "BROWSER=firefox scripts/states.sh" states firefox -firefox &
step states-webkit "BROWSER=webkit scripts/states.sh" states webkit -webkit &
wait

# Browser gate (Playwright image): axe a11y + keyboard (Chromium, Firefox, WebKit), AA contrast over the token pairs, --bv-scale.
# Separate out dirs so the parallel runs do not share gate.txt.
# layers, forced, motion, rtl, anchor: platform modes (cascade layers, forced-colors, reduced motion, RTL, anchor positioning).
for m in a11y keyboard contrast scale layers forced motion rtl anchor; do
  step "$m" "scripts/gate-browser.sh $m" env OUT="$GATE/$m" scripts/gate-browser.sh "$m" &
done
wait

# shellcheck disable=SC2329  # called through step "$@"
build_examples() { scripts/examples.sh && OUT="$GATE/examples" scripts/gate-browser.sh examples; }
# Behaviour: bv.js wiring (late markup, wired once, ES module), every bv:* event fires exactly once with its detail, strict CSP page has 0 violations.
step behaviour "scripts/gate-browser.sh behaviour" env OUT="$GATE/behaviour" scripts/gate-browser.sh behaviour &
# Framework examples (React, SvelteKit): built in Docker, then a browser test clicks tabs/dialog/menu after a re-render and in a late-mounted section.
step examples "scripts/examples.sh && scripts/gate-browser.sh examples" build_examples &
wait

# Sequential last (timing-sensitive, the machine is quiet by now): visual regression (every demo page x light/dark x phone/desktop against
# the pixel-hash manifest tests/visual/manifest.json; intended change? scripts/update-baselines.sh, review, commit) and the size/CLS budget.
step visual "scripts/gate-browser.sh visual   (diffs in $GATE)" gate visual
step perf "scripts/gate-browser.sh perf" gate perf

# Summary
echo
echo "== check-local summary"
printf '%-18s %-5s %6s\n' step result secs
fails=0; total=0
while IFS='|' read -r name st secs rerun; do
  printf '%-18s %-5s %5ss\n' "$name" "$st" "$secs"; total=$((total + secs))
  [ "$st" = ok ] || fails=$((fails + 1))
done < "$RES"
printf '%-18s %-5s %5ss  (sum of steps; parallel steps overlap)\n' total "" "$total"
if [ "$fails" -gt 0 ]; then
  while IFS='|' read -r name st secs rerun; do
    [ "$st" = ok ] && continue
    echo; echo "== FAILED: $name (log: $LOGS/$name.log)"; tail -n 25 "$LOGS/$name.log"
    echo ">> rerun: $rerun"
  done < "$RES"
  exit 1
fi
exit 0
