# sumoduel: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Uses many kit parts (43) on top of a light-only game theme and 850 lines of own CSS; `game.js` is 3655 lines, which makes any screen rebuild risky.

Effort: **L to XL: split `game.js` first (#598), then screen by screen.**

## Today

Scanned: `a73d0db` (2026-12-19, five commits since the first report). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 4 | 43 | 133 | 15 | 64 | 5 | 75 | 0 | 9 | 22 |

Kit copy in `public/kit/`: unstamped, differs from the kit. No kit checks, no CSP.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `public/game.js:3090` | Retiring a career uses the native `confirm()`. | `bvConfirm` with `danger` |
| 2 | `public/theme.css:3-22` | Light theme forced by copying the kit's derived token formulas and the switch tokens. | try `color-scheme: light` alone and drop the copies |
| 3 | `public/theme.css:24-25` | Base font tokens overridden. | allowed theming: list it in the app's CLAUDE.md |
| 4 | `public/app.css:19-42` | Global `h1`, `small`, `button` rules restyle kit parts. | scope them to game classes |
| 5 | `public/app.css:466-483` | Own `.card` class beside the kit (the rikishi cards are art; the name collides with kit wording). | rename, or `bv-card` where it is plain UI |
| 6 | `public/index.html:114`, `474-475`, `public/game.js:3039`, `3236` | Tabs switched by hand, no `aria-controls` panels. | kit tabs behaviour |

## What the kit lacks for this app

- Countdown timer.
- Picture choice cards (dressing room).
- Wrapping or vertical tab rail; current table row (#326 is the user's pick list).

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv.version` exists, `npm test` passes, `check.sh` runs `app-conventions.py` with a ratchet (`kit-adoption.py --ratchet`) so the count cannot rise.
2. **Confirm, tabs, theme.** Done when: no native dialog, tabs work by keyboard, light theme unchanged on a dark-mode phone.
3. **Screen by screen, after #598.** Done when: each rebuilt screen has 0 overrides and before/after shots.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- That `color-scheme: light` alone would now be enough is untested.
- `accounts.js:560` `removeFriend` is server code; the 72 `.toFixed` hits are game maths.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/sumoduel.md`.
