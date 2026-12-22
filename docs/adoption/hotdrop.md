# hotdrop: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: A one-page install site: tiny, no own CSS. Stale copy, install commands without a copy button, one misused class, no CSP.

Effort: **S (one PR).**

## Today

Scanned: `f94a81e` (2026-12-17). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 1 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 |

Kit copy in `public/bv/`: four files, unstamped, loaded from `public/index.html:9-10`. No kit checks.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `public/index.html:21`, `26` | The two install commands cannot be copied with a tap. | `bv-code` with `data-bv-copy` (in the kit since 2026-12-12) |
| 2 | `public/index.html:15` | `bv-empty` used as the page hero and `bv-empty__title` as the `<h1>`. | `bv-page-head` or the kit landing layout |
| 3 | `public/_headers` | No Content-Security-Policy. The page has no inline script or style, so a strict one should be free. | - |

## What the kit lacks for this app

- A landing / install page template (hero, steps with a command, footer).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `public/bv/bv.version` exists and `check.sh` fails on a `style=`.
2. **Copy buttons, heading, CSP.** Done when: each command copies with a toast at 390 px and desktop, light and dark; no CSP violation.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/hotdrop.md`.
