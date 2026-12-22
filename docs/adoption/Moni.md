# Moni (RealBudget): kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Kit classes on a Tailwind/React app (1983 utilities): loads only `bv.css`, so it has its own behaviour, theming, states and shell.

Effort: **L (burn and rebuild screen by screen). Parked project: do the two cheap fixes only if it is kept.**

## Today

Scanned: `805070f` (2026-12-02, unchanged). Only `RealBudget/frontend` is the live UI. `kit-audit.py` overrides: **4**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 32 | 23 | 65 | 6 | 93 | 5 | 36 | 2 | 33 | 405 |

Kit copy in `RealBudget/frontend/public/bv/`: `bv.css` only, unstamped. No `bv.js`. CSP present with `style-src 'unsafe-inline'`.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `src/components/ui/FormField.tsx:16` | The shared field renders a `<label>` with no `htmlFor`: every form using it has unlabelled inputs. One-file fix. | `for`/`id` via `useId` inside `bv-field` |
| 2 | `src/pages/accounts/AccountDetailPage.tsx:253-257` and 14 more | Clickable `div` rows, not reachable by keyboard. | `bv-list--dense` rows as links |
| 3 | `src/pages/accounts/AccountsListPage.tsx:169`, `206` (12 pages) | Loading is a line of text; errors have no retry. | `data-bv-state` / `bv-skeleton` |
| 4 | `src/index.css:34-39` | Restyles `.bv-btn`, `.bv-input`, `.bv-stat`, `.bv-card` and all inputs on phones. | kit sizes; report any kit part under 44 px |
| 5 | `src/pages/auth/LoginPage.tsx:77-83` | Google button marked "visual only": it does nothing. | `bv-provider`, or remove (user's call) |
| 6 | `src/lib/theme.ts:65-68` | Gemstone themes set tokens from script. | `:root[data-theme]` blocks |
| 7 | `src/pages/notifications/NotificationsListPage.tsx:16-22` | Own "5m ago". | `bvFormat` relative |

## What the kit lacks for this app

- A documented way to use `bv.js` behaviour and `data-bv-state` from React.
- Money input.

## Chunks, in order

1. **Labels (one file).** Done when: every `FormField` input is named; frontend tests pass.
2. **Re-vendor, stamp, gate with a ratchet.** Done when: `bv.version` exists and the check fails when a count rises.
3. **Shell, states and rows, screen by screen.** Done when: each screen: kit shell, four states, keyboard rows, phone and desktop shots.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- 394 `style=` hits are React style objects (allowed by its CSP).
- The app has its own `ConfirmDialog` in `components/ui/Modal.tsx`; it was not reviewed.
- Adoption task exists: #157.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/Moni.md`.
