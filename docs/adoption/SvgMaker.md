# SvgMaker: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: The toolbar is on the kit and the user likes it. Left: the side panel restyles kit lists, its rows are mouse-only, and the fields have no labels.

Effort: **M (two PRs).**

## Today

Scanned: `4cf2f4c` (2026-11-24, unchanged). `index-v1.html` is kept on purpose and was excluded from the scan. `kit-audit.py` overrides: **9**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 8 | 12 | 0 | 20 | 5 | 1 | 0 | 11 | 7 |

Kit copy in `vendor/bv/`: no `bv.version`, no version header, differs from the current kit. No check script runs `app-conventions.py` or `kit-audit.py` (`scripts/check.sh` is `qa.sh`, plus the app's own tests where it has any). No CSP; one 454-line inline script.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `index.html:328`, `345` | Layer and shape rows are clickable `div`s with no `tabindex` or role: they cannot be selected with a keyboard. | `bv-list` rows as buttons; `bv-list--dense` |
| 2 | `index.html:177-190` | 9 fields named by a `<span>`, not a label. | `bv-prop` property rows (in the kit since 2026-12-21) |
| 3 | `index.html:19`, `26`, `40-45`, `60`, `66` | 9 rules restyle kit classes. | `bv-list--dense`, `bv-btn--lg`, `bv-prop` |
| 4 | `index.html:152-156` | Tool buttons use `title`, the rest of the app uses the kit tooltip. | `data-bv-tip` |
| 5 | `index.html:32`, `56` | Literal whites and darks for the artboard and icon previews. | document content: keep, and say so in the conventions ignore list |
| 6 | `index.html:383` | Preview `img` without `alt`. | `alt=""` |

## What the kit lacks for this app

- Editor workspace shell (rail, canvas, inspector, status bar).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv-sync.sh` calls `vendor.sh --only <the files it ships>` with no `rm` afterwards, `vendor/bv/bv.version` exists, `check.sh` runs `app-conventions.py`, and adding one `style=` fails the check.
2. **Panel on kit rows.** Done when: layers and shapes are selectable by keyboard, every field has a label, `kit-audit.py` overrides 0 apart from the grid placement, `scripts/test.sh` passes.
3. **CSP.** Done when: the script is in its own file and a strict CSP is served with no console violation.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- Native `confirm`/`prompt`/`alert` calls are all in `index-v1.html`; the current editor uses a kit dialog and `bvToast`.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/SvgMaker.md`.
