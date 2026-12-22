# CastleRun_v2: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: The play screens use the kit; the older map-generator panel switches tabs and panels by hand and its fields have no labels.

Effort: **M (two or three PRs).**

## Today

Scanned: `3e42e06` (2026-12-17, one docs commit since the first report). `kit-audit.py` overrides: **4**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 22 | 21 | 1 | 45 | 31 | 11 | 0 | 37 | 17 |

Kit copy in `src/clients/web/vendor/bv/`: unstamped, differs from the kit. No kit checks, no CSP.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `src/clients/web/index.html:61-66` and the rest of the config grid | `<label>` without `for`: 16 labels not tied to their inputs. | `for=` inside `bv-field` |
| 2 | `src/clients/web/index.html:46-49`, `ui/module-switcher.js:27-42` | Tabs without `aria-controls` or panels; four panel groups toggled by class `active`. | kit tabs with `aria-controls` panels |
| 3 | `src/clients/web/styles.css:106-110` | Own result badges with three literal colours. | `bv-badge` / `bv-card` with `--bv-success`, `--bv-danger`, `--bv-warning` |
| 4 | `src/clients/web/styles.css:22`, `29` | Restyles `.bv-tabs` and `.bv-field`. | `bv-tabs--fill`; grid `min-width` in an own wrapper class |
| 5 | `src/clients/web/index.html:232` onwards | Legend colours as `style=` attributes. | `bv-swatch` with `data-color` |

## What the kit lacks for this app

- Countdown ring or timer (own SVG, `styles.css` `#p-ring`).
- A non-modal docked sheet (`styles.css:129` restyles the dialog; `play.ts:492-495`).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv.version` exists, `kit-audit.py` says current, a `style=` fails the check.
2. **Generator panel on kit tabs and fields.** Done when: module switching works by keyboard, every input has a label, overrides 0.
3. **Badges and legend on tokens.** Done when: no literal colour in `styles.css` except the map canvas; play-screen shots light and dark.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- The dark map canvas literal (`styles.css:11`) is content.
- Adoption task exists: #152.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/CastleRun_v2.md`.
