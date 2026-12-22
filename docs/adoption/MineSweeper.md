# MineSweeper: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Setup screen is on kit parts; the board is game art on kit tokens. The real problem is that the board cannot be played with a keyboard.

Effort: **S for the kit work, M with the keyboard grid.**

## Today

Scanned: `9ac5a97` (2026-12-06, unchanged). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 8 | 43 | 16 | 0 | 0 | 0 | 0 | 1 | 2 |

Kit copy in `vendor/bv/`: no `bv.version`, no version header, differs from the current kit. No check script runs `app-conventions.py` or `kit-audit.py` (`scripts/check.sh` is `qa.sh`, plus the app's own tests where it has any).

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `popup.js:264-270`, `281-300` | Tiles are `div`s with `click` and `contextmenu` only: no focus, no role, no name, no key handling. | buttons in a roving-tabindex grid (kit gap) |
| 2 | `popup.html:61`, `68` | Own `.readout` for mines and time. | kit gap (compact readout); `bv-stat` is bigger than the header allows |
| 3 | `popup.html:19` | A `<label>` used as a caption for a button group. | `bv-label` on a non-label element, or `fieldset`/`legend` as the difficulty block does |
| 4 | `scripts/bv-sync.sh` | Deletes vendored files after copying. | `vendor.sh --only` |

## What the kit lacks for this app

- Keyboard grid behaviour (arrow keys, Enter, flag key).
- Compact readout (icon and number).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv-sync.sh` calls `vendor.sh --only <the files it ships>` with no `rm` afterwards, `vendor/bv/bv.version` exists, `check.sh` runs `app-conventions.py`, and adding one `style=` fails the check.
2. **Keyboard play.** Done when: a full game can be finished with the keyboard only and each tile announces its state.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- The 40 "hand-built card" hits are `.tile` rules: game board, not cards. The 16 "raw palette" hits are the number colours.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/MineSweeper.md`.
