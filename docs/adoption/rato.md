# rato: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: A good kit user (26 parts). Left: its own popup tabs without the kit's behaviour, its own bar chart, and the game-effects toast in the page.

Effort: **S (one PR).**

## Today

Scanned: `dc36272` (2026-12-17, one docs commit since the first report; no remote). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 26 | 15 | 5 | 1 | 2 | 2 | 0 | 3 | 3 |

Kit copy in `vendor/bv/`: `bv.css` and `bv-tokens.css`, unstamped. `bv.js` is deleted by `scripts/bv-sync.sh`, so no kit behaviour runs. No kit checks.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `entrypoints/popup/main.ts:69-72` | Tabs are kit classes but `bv.js` is not shipped and the file has no key handling: no arrow keys between tabs. | ship `bv.js` and use its `[role=tab][aria-controls]` behaviour |
| 2 | `src/popup/stats-tab.ts:46`, `entrypoints/popup/style.css` | Own 14-day bar chart with `height:` strings. | `bvChart(el, {labels, series})` from `bv-data.js` |
| 3 | `src/engine/ui.ts:65-76` | Own toast in the page overlay, with no live region. | kit gap (in-page toast) |
| 4 | `entrypoints/popup/style.css:23`, `42`, `49` | px font sizes. | `--bv-text-*` |

## What the kit lacks for this app

- In-page toast for a shadow root (also RedirectBlocker).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv-sync.sh` calls `vendor.sh --only <the files it ships>` with no `rm` afterwards, `vendor/bv/bv.version` exists, `check.sh` runs `app-conventions.py`, and adding one `style=` fails the check.
2. **Kit behaviour and chart.** Done when: arrow keys move between tabs; the chart draws from the same numbers at 400 px; `scripts/test.sh` and `scripts/e2e.sh` pass.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- `bvChart` at 380 x 56 px has not been tried: check its height before replacing.
- The "own card" hits (`.rt-tile`, `.panel`) are item tiles and layout; `settings-tab.ts` builds the dialog from kit classes, which is fine in a JS-only popup.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/rato.md`.
