# ColorPicker: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Small and close to clean; three hand-made things now have kit parts. Also found a real bug: the OKLCH output is wrong.

Effort: **S (one PR).**

## Today

Scanned: `1023cdd` (2026-12-06, unchanged). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 4 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 2 |

Kit copy in `vendor/bv/`: no `bv.version`, no version header, differs from the current kit. No check script runs `app-conventions.py` or `kit-audit.py` (`scripts/check.sh` is `qa.sh`, plus the app's own tests where it has any).

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `popup.js:81` | `rgbToOklch` is not OKLCH: lightness is a linear sum of the raw values, chroma is `l*0.4` and hue is the constant 50. Every OKLCH value shown is wrong. Not a kit item. | app fix |
| 2 | `popup.html:31`, `app.css:2` | Own colour swatch box. | `bv-swatch` (`data-color`, in the kit since 2026-12-12) |
| 3 | `popup.js:62-64`, `popup.html:34` | Own copy handler with two toasts. | `data-bv-copy="#output"` |
| 4 | `popup.html:13` | Format `<select>` has no kit class. | the kit's styled select |
| 5 | `scripts/bv-sync.sh` | Deletes vendored files after copying. | `vendor.sh --only` |

## What the kit lacks for this app

Nothing found.

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv-sync.sh` calls `vendor.sh --only <the files it ships>` with no `rm` afterwards, `vendor/bv/bv.version` exists, `check.sh` runs `app-conventions.py`, and adding one `style=` fails the check.
2. **Kit swatch, copy and select.** Done when: `app.css` keeps at most the layout grid; copy still works (`scripts/click-test.sh`); shots light and dark.
3. **Correct OKLCH.** Done when: a unit check converts red, green, blue and white to the published OKLCH values.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- The user chose to keep swatch and copy app-side on 2026-12-06, before the parts existed: ask before chunk 2.
- `popup.js:81` `.toFixed` is colour maths, not formatting (scanner noise).

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/ColorPicker.md`.
