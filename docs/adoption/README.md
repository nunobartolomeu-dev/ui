# Kit 1.x adoption reports

One report per app that uses the kit: how it uses it today, what is wrong, and every change needed to move it onto
kit 1.x. Reports stay here (not in the apps); each app only gets tasks. Facts come from `scripts/kit-adoption.py
<repo>` (measured), judgement from a deep dive (screens looked at, phone + desktop, light + dark).

Order of work: the overview table below. Kit gaps across all apps: [GAPS.md](GAPS.md).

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

## Overview (2026-12-22)

Score = scanner findings in sections 4 to 11 added up (lower is better). It counts hits, not problems: art, games and React style objects inflate it, so use the size column to plan. Overrides = `kit-audit.py`.

| Order | App | Score | Overrides | Size | Note |
|---|---|---|---|---|---|
| 1 | [todo-v2](todo-v2.md) | 25 | 0 | small | top project; #723 exists |
| 2 | [bv-accounts](bv-accounts.md) | 5 | 0 | small | before the sign-in screens |
| 3 | [SoundBooster](SoundBooster.md) | 2 | 0 | small | extensions as one batch |
| 4 | [ColorPicker](ColorPicker.md) | 5 | 0 | small | has a wrong-output bug |
| 5 | [RedirectBlocker](RedirectBlocker.md) | 5 | 0 | small | after #342 |
| 6 | [MineSweeper](MineSweeper.md) | 62 | 0 | medium | keyboard play |
| 7 | [rato](rato.md) | 31 | 0 | small |  |
| 8 | [hotdrop](hotdrop.md) | 4 | 0 | small |  |
| 9 | [ui demo site](ui-site.md) | 17 | 0 | small |  |
| 10 | [SvgMaker](SvgMaker.md) | 56 | 9 | medium | #153 |
| 11 | [CastleRun_v2](CastleRun_v2.md) | 163 | 4 | medium | #152 |
| 12 | [tricky-snatchers](tricky-snatchers.md) | 146 | 3 | medium | #155; burn and rebuild |
| 13 | [cookbook](cookbook.md) | 770 | 0 | large | in daily use: states first |
| 14 | [sumoduel](sumoduel.md) | 323 | 0 | large | after the split (#598) |
| 15 | [bonavulpes-site](bonavulpes-site.md) | 842 | 6 | small | #147; art stays |
| 16 | [bicharada](bicharada.md) | 43 | 0 | medium | #148; needs #36 |
| 17 | [Moni](Moni.md) | 645 | 4 | large | #157; parked |
| 18 | [fightgrid](fightgrid.md) | 274 | 0 | large | user decides (#11, #12) |
| 19 | [F1Lights](F1Lights.md) | 48 | 0 | none | stays off the kit |

No report, and why:

- `todo`: retired, replaced by todo-v2 ([note](todo.md)).
- `kit-smoke`: throwaway app generated to test the kit template; one empty page. `boardgameframework`: no screens yet. `kit`, `ui`: the kit itself.
- `BitPing`, `CastleRun`, `durak`, `FoxLogo`, `FPSManager`, `image_compare`, `Mines`, `ShootWithFriends`: old imports, parked or archived (`~/personal/PROJECTS.md`); `test`: old local experiment.
- `david`, `engineFPS`, `extension`, `fightgrid-ds`, `sergio`, `temp-sumoduel-design`, `two-horse-girls`, `backups`, `docs`: not git repos (drafts and material, not apps on the kit).
- `credito`: never opened, by rule. `*-wt-*`: worktrees of the apps above.
