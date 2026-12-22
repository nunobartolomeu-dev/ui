# SoundBooster: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Nearly clean: kit popup, 9 kit parts, no own CSS. Left: a failure the user never sees, a hand-set slider fill, the unstamped copy.

Effort: **S (one PR).**

## Today

Scanned: `6f8b4fe` (2026-12-06, unchanged since the first report). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |

Kit copy in `vendor/bv/`: no `bv.version`, no version header, differs from the current kit. No check script runs `app-conventions.py` or `kit-audit.py` (`scripts/check.sh` is `qa.sh`, plus the app's own tests where it has any).

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `popup.js:125-130`, `183`, `193-205` | `applyVolumeToPage` awaits `runInActiveTab` with no try/catch and no caller catches it, while `updateUI` has already moved slider and badge. On a page the extension cannot script, the popup looks as if it worked. | `bv-error-text` or `data-bv-state="error"`, controls disabled |
| 2 | `popup.html:15` | Header button tooltip has no `data-bv-tip-pos`, so it opens above the popup edge (seen clipped in the 2026-12-11 shots). | `data-bv-tip-pos="bottom"` |
| 3 | `popup.js:156` | Sets the kit's internal `--val` by hand: `bv.js` fills a range on `input` and on init only. | kit gap |
| 4 | `scripts/bv-sync.sh:8` | Deletes vendored files after copying. | `vendor.sh --only` |

## What the kit lacks for this app

- Refill of a range after a programmatic `value =`.
- `bv-popup__head` tooltips should default to below.
- Icon swap driven by `aria-pressed` (two SVGs toggled by hand, `popup.js:160-165`).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv-sync.sh` calls `vendor.sh --only <the files it ships>` with no `rm` afterwards, `vendor/bv/bv.version` exists, `check.sh` runs `app-conventions.py`, and adding one `style=` fails the check.
2. **Error state and tooltip.** Done when: with `executeScript` stubbed to throw, the popup says it cannot run on this page, the badge does not move, no unhandled rejection; the tooltip is whole in light and dark.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- Real tab audio was not tried.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/SoundBooster.md`.
