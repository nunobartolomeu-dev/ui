#!/bin/sh
# ui-owned extra gate (run by the kit check.sh): design-system build + browser gate. Not touched by kit updates.
# Every step is timed and logged under $LOGS; independent browser steps run in parallel; the end prints a summary table, and
# every failure prints the tail of its log plus the exact command to rerun it.
set -u
cd "$(dirname "$0")/.." || exit 1
WT=$(basename "$PWD") # one log/out dir per worktree: parallel worktrees must not overwrite each other
LOGS="${LOGS:-$HOME/.cache/review/ui-check-$WT}"; rm -rf "$LOGS"; mkdir -p "$LOGS"
GATE="${GATE:-$HOME/.cache/review/ui-gate-$WT}"
RES="$LOGS/results"; : > "$RES"
T0=$(date +%s)

# step <name> <rerun command shown on failure> <command...>: runs the command (output -> $LOGS/<name>.log), records "name|status|seconds|rerun".
step() {
  name="$1"; rerun="$2"; shift 2
  t0=$(date +%s)
  if "$@" > "$LOGS/$name.log" 2>&1; then st=ok; else st=FAIL; fi
  echo "$name|$st|$(($(date +%s) - t0))|$rerun" >> "$RES"
}
# par <step args...>: like step, in the background, but at most $GATE_JOBS at once (a token pipe is the semaphore).
GATE_JOBS="${GATE_JOBS:-5}"
TOK=$(mktemp -u); mkfifo "$TOK"; exec 3<>"$TOK"; rm -f "$TOK"
i=0; while [ "$i" -lt "$GATE_JOBS" ]; do echo >&3; i=$((i + 1)); done
# shellcheck disable=SC2329  # called below
par() { read -r _ <&3; ( "$@"; echo >&3 ) & }

# (par steps run in the background; wait collects them.)
# shellcheck disable=SC2329  # called through step "$@"
gate() { scripts/gate-browser.sh "$1"; }
# shellcheck disable=SC2329
states() { out=$(BROWSER="$1" scripts/states.sh "$HOME/.cache/review/ui5${2:-}" 2>&1); echo "$out"; echo "$out" | grep -q "all checks passed"; }

# Static kind never runs npm ci in check.sh: install the locked node deps here (stylelint, eslint, axe, playwright gate).
step npm-ci "scripts/node.sh npm ci" scripts/node.sh npm ci --no-audit --no-fund
# Lint (stylelint standard + no literal colours outside src/tokens.css; eslint for bv.js, scripts and tests), 0 warnings.
step stylelint 'scripts/node.sh npx stylelint "src/*.css"' scripts/node.sh npx stylelint "src/*.css" --max-warnings 0 &
step eslint "scripts/node.sh npx eslint ." scripts/node.sh npx eslint . --max-warnings 0 &
step unit "scripts/node.sh node --test tests/*.test.mjs" scripts/node.sh node --test tests/format.test.mjs tests/token-docs.test.mjs tests/api-diff.test.mjs tests/kit-rules.test.mjs &  # bv.format per locale + README token descriptions + screen skill names (node, no browser)
step audit-self-test "python3 -I scripts/kit-audit.py --self-test (versions + own-colour contrast)" python3 -I scripts/kit-audit.py --self-test &
# the release notes and the Upgrade page hold the list of API changes; before build, so the committed page is what is read. A failure
# here fails CI's check job, which the release job needs: no release without the list.
step release-notes "scripts/api-diff.sh --check" scripts/api-diff.sh --check
# generated files (site/v1, component pages, BvTokens.kt, BvFoxLogo.kt, README token table, api/current.json) are committed: what the build changes was stale.
# Left out of the comparison: the version line and the ?v= stamps, which a release pull request changes without a build.
SNAP=$(git -c user.name=check -c user.email=check@localhost stash create); SNAP=${SNAP:-HEAD}; NEW=$(git ls-files -o --exclude-standard)
# shellcheck disable=SC2329  # called through step "$@"
generated() {
  [ "$(git ls-files -o --exclude-standard)" = "$NEW" ] || { echo "the build made new files: add them to the commit"; git ls-files -o --exclude-standard; return 1; }
  git --no-pager diff --exit-code -I'x-release-please-version' -I'[?]v=[0-9a-f]*"' "$SNAP" -- > "$LOGS/generated.diff" && return 0
  cut -c1-200 "$LOGS/generated.diff" | head -n 20; echo "generated files were older than their source (the build has now updated them): commit these"; git diff --name-only "$SNAP" --; return 1
}
step build "scripts/build.sh" scripts/build.sh
step generated "scripts/build.sh, then commit what it changed" generated
# frozen public API: nothing in api/baseline.json may disappear; additions need --accept
step api-freeze "scripts/node.sh node scripts/api-check.mjs" scripts/node.sh node scripts/api-check.mjs
# every proof in docs/components.mjs exists, and responsive.conf holds every component page
step completeness "scripts/node.sh node scripts/completeness-check.mjs" scripts/node.sh node scripts/completeness-check.mjs
# adoption ratchet: the demo site (site/) may not get worse than tests/adoption-baseline.json (fix findings, then scripts: python3 -I scripts/kit-adoption.py site --ratchet tests/adoption-baseline.json --update)
step adoption-ratchet "python3 -I scripts/kit-adoption.py site --ratchet tests/adoption-baseline.json" python3 -I scripts/kit-adoption.py site --ratchet tests/adoption-baseline.json
step site-conventions "scripts/site-conventions.sh" scripts/site-conventions.sh
wait # the lint/unit steps started above

# Browser part: one gate at a time on the machine (waits for another worktree's check, scripts/gate-lock.sh).
TL=$(date +%s)
. scripts/gate-lock.sh
LOCKWAIT=$(($(date +%s) - TL)) # time spent waiting for another worktree's check: not ours, shown apart

# One wave (#481), each browser its own container, at most $GATE_JOBS (default 3) containers at once:
#  - interactive state tests (hover/click/focus/select/toasts/banners/theming, light + dark) on Chromium, Firefox, WebKit; every theme preset on Chromium, the default theme on all three;
#  - axe a11y + keyboard on Chromium, Firefox, WebKit (the same default-theme coverage on every engine; presets on Chromium);
#  - Chromium-only modes: AA contrast over the token pairs, --bv-scale, and the platform modes
#    (layers, forced-colors, reduced motion, RTL, anchor positioning).
# Separate out dirs so the parallel runs do not share gate.txt.
# Longest first (a long step started last would stretch the wave). Visual joins the wave: it compares pixels, not time, so load does not change what it reports.
par step visual "scripts/gate-browser.sh visual   (diffs in $GATE/visual)" env OUT="$GATE/visual" scripts/gate-browser.sh visual
for b in firefox webkit chromium; do par step "a11y-$b" "BROWSERS=$b scripts/gate-browser.sh a11y" env BROWSERS=$b OUT="$GATE/a11y-$b" scripts/gate-browser.sh a11y; done
par step states-chromium "scripts/states.sh" states chromium
par step states-firefox "BROWSER=firefox scripts/states.sh" states firefox -firefox
par step states-webkit "BROWSER=webkit scripts/states.sh" states webkit -webkit
for b in chromium firefox webkit; do
  par step "keyboard-$b" "BROWSERS=$b scripts/gate-browser.sh keyboard" env BROWSERS=$b OUT="$GATE/keyboard-$b" scripts/gate-browser.sh keyboard
done
for m in contrast scale theme layers forced motion rtl anchor; do
  par step "$m" "scripts/gate-browser.sh $m" env BROWSERS=chromium OUT="$GATE/$m" scripts/gate-browser.sh "$m"
done
# shellcheck disable=SC2329  # called through step "$@"
build_examples() { scripts/examples.sh && OUT="$GATE/examples" scripts/gate-browser.sh examples; }
# Behaviour + examples join the same wave (#481). Behaviour (Chromium, Firefox, WebKit, one container each): bv.js wiring (late markup, wired once, ES module), every bv:* event fires exactly once with its detail, strict CSP page has 0 violations.
for b in chromium firefox webkit; do
  par step "behaviour-$b" "BROWSERS=$b scripts/gate-browser.sh behaviour" env BROWSERS=$b OUT="$GATE/behaviour-$b" scripts/gate-browser.sh behaviour
done
# Framework examples (React, SvelteKit): built in Docker, then a browser test clicks tabs/dialog/menu after a re-render and in a late-mounted section.
par step examples "scripts/examples.sh && scripts/gate-browser.sh examples" build_examples
wait

# Alone at the end (timing-sensitive, the machine is quiet by now): the size/CLS budget.
# Visual (in the wave) compares every demo page x light/dark x phone/desktop against the pixel-hash manifest tests/visual/manifest.json; intended change? scripts/update-baselines.sh, review, commit.
# It is a report, never a blocker (#496): the step passes; "changed" shows in the table when the log has a "visual: N pages changed" line.
step perf "scripts/gate-browser.sh perf" gate perf

# Summary
echo
echo "== check-local summary"
printf '%-18s %-7s %6s\n' step result secs
fails=0; total=0
while IFS='|' read -r name st secs rerun; do
  [ "$name" = visual ] && grep -q '^visual: [0-9]* pages changed' "$LOGS/visual.log" && st=changed
  printf '%-18s %-7s %5ss\n' "$name" "$st" "$secs"; total=$((total + secs))
  [ "$st" = FAIL ] && fails=$((fails + 1))
done < "$RES"
if [ -f "$LOGS/visual.log" ]; then grep '^visual: [0-9]* pages changed' "$LOGS/visual.log" | sed 's/^/REPORT /' | cut -c1-400; fi
printf '%-18s %-7s %5ss  (sum of steps; parallel steps overlap)\n' total "" "$total"
# wall time: the whole check (check.sh start, qa included) when run by it, else this script alone
up=$(ps -o etimes= -p "$PPID" 2>/dev/null | tr -d ' '); case "$up" in '' | *[!0-9]*) up=$(($(date +%s) - T0));; esac
printf '%-18s %-7s %5ss  (wall clock since check.sh started, before responsive; %ss of it waiting for the gate lock)\n' wall "" "$up" "$LOCKWAIT"
if [ "$fails" -gt 0 ]; then
  while IFS='|' read -r name st secs rerun; do
    [ "$st" = FAIL ] || continue
    echo; echo "== FAILED: $name (log: $LOGS/$name.log)"; tail -n 25 "$LOGS/$name.log"
    echo ">> rerun: $rerun"
  done < "$RES"
  exit 1
fi
exit 0
