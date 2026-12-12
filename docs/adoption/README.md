# Kit 1.x adoption reports

One report per app that uses the kit: how it uses it today, what is wrong, and every change needed to move it onto
kit 1.x. Reports stay here (not in the apps); each app only gets tasks. Facts come from `scripts/kit-adoption.py
<repo>` (measured), judgement from a deep dive (screens looked at, phone + desktop, light + dark).

Order: todo-v2 (pre-report, first adopter) → extensions (RedirectBlocker, ColorPicker, MineSweeper, SoundBooster,
SvgMaker, rato) → apps (hotdrop, Moni, todo, tricky-snatchers, sumoduel, CastleRun_v2, cookbook, bonavulpes-site)
→ Compose (bicharada).

## Template (`docs/adoption/<repo>.md`)
```
# <repo>: kit adoption report (<date>, kit <version>)
Summary: 3 lines. Effort: S / M / L / XL (one line why).

## Today
Scanner numbers (paste the table). Kit copy version, how it is loaded, which kit parts it uses, which screens.

## Weaknesses and bad usage
Numbered, worst first. Each: what, where (file:line), why it matters (consistency, a11y, theming, upkeep).

## Kit gaps
Things the app needs that the kit lacks: each becomes a kit request (docs/KIT-REQUESTS.md), not an app task.

## Changes needed
Numbered, grouped by screen, each a small task with a "done when". This list becomes the app's tasks.

## Risks
What could break, what needs the user (decisions, visual calls).
```

## Scanner
Per-app measurement: `python3 -I scripts/kit-adoption.py <repo-dir> [--json]` (read-only, under 1 s per repo) scans kit copy and version, stack, kit parts used and unused, own CSS, theme overrides, conventions, own behaviour JS, states and data, shell,, a11y smells and gaps (style= on SVG, JS-built dialogs, generic errors, hand-drawn sign-in, whether check scripts run the kit checks and skip them in CI, CSP), each with file:line evidence and a one-line score table; it reuses `kit-audit.py` and `app-conventions.py`.

Ratchet: `kit-adoption.py <repo> --ratchet <baseline.json>` exits 1 when a section count rises above the baseline and prints what rose; `--update` rewrites the baseline (any repo; ui uses it on `site/` with `tests/adoption-baseline.json`, run by check-local.sh). Per-app config in `.kit-adoption.json` at the repo root: `{"ignore": ["installed/", "tests/fixtures/"], "own_class_prefixes": ["tile"], "own_classes": ["reset-btn"]}` (ignored paths are skipped by the scanner and by app-conventions.py; own classes are app content, not kit copies).

## Migration method: burn, don't patch (user's idea, 2026-12-12)
A screen with hand-built parts or many findings is **burned**: its markup, own CSS and own components are deleted and
it is rebuilt from the closest kit template, so the old mistakes can't be copied. Kept: data loading, API calls,
strings, routes, tests (git keeps the rest). Before burning, write the screen's behaviour list (every control, state,
edge case) and click-test it; the rebuild must pass it. One screen per task; small apps may burn whole. Nearly clean
screens are patched instead. The default (user, 2026-12-12: "breaking everything and rebuilding properly will be the way"); the todo-v2 pilot measures the time it takes.
