# tricky-snatchers: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Barely on the kit (4 parts): tokens plus 168 lines of own CSS for chips, seats, slots, toast and confirm. No code change since the first report.

Effort: **M to L: three screens, best burned and rebuilt.**

## Today

Scanned: `bbb2ae2` (2026-11-27). `kit-audit.py` overrides: **3**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 3 | 4 | 90 | 5 | 34 | 3 | 2 | 0 | 2 | 10 |

Kit copy in `static/bv/`: CSS only, unstamped; `bv.js` is not loaded. No kit checks, no CSP, three inline scripts.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `static/common.js:62-76` | Own toast with no live region: screen readers hear nothing. | `bvToast` |
| 2 | `static/phone.html:79` | Accusation uses the native `confirm()`. | `bvConfirm` (in the kit since 2026-12-12) |
| 3 | `static/style.css:117-139` | Own `.tag` and `.chip` families. | `bv-badge`, `bv-chip` |
| 4 | `static/style.css:51`, `52`, `55` | Own banner variants by restyling the kit. | kit banner variants; neutral banner is a gap |
| 5 | `static/style.css:5-6` | Theme colours are single values (dark only) rather than `light-dark()` pairs. | pairs, or state that the game is dark only |
| 6 | `static/host.html:39`, `static/index.html:14-18` | `style=` attributes and markup with styles built in `common.js`. | kit layout classes |

## What the kit lacks for this app

- Countdown timer (also CastleRun, sumoduel).
- Picture choice cards / character picker (also sumoduel).
- Neutral or large static banner.

## Chunks, in order

1. **Vendor with `bv.js`, stamp, gate.** Done when: `bv.version` exists and a `style=` fails the check.
2. **Toast, confirm, chips, banners from the kit.** Done when: `common.js` has no `toast()` of its own, overrides 0, `scripts/e2e.mjs` passes.
3. **Burn and rebuild host, phone and join screens.** Done when: phone and desktop shots; a full match plays in the e2e test.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- Mansion map, cards and doors are game art, kept in the app.
- `host.html` "no h1" is noise: the heading is written by the script.
- Adoption task exists: #155.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/tricky-snatchers.md`.
