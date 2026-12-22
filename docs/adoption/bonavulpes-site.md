# bonavulpes-site (bonavulpes.com): kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Mostly a parody operating system: nearly all 1120 lines of CSS are content art. The kit work is narrow: stamp the copy, a few overrides, the OS chrome.

Effort: **S to M for the chrome; a full "remove every hand-built hit" would be L and would damage the site's look.**

## Today

Scanned: `origin/main` `52cd269` (2026-12-22). `kit-audit.py` overrides: **6**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 4 | 16 | 537 | 0 | 233 | 12 | 32 | 9 | 6 | 13 |

Kit copy in `app/src/styles/bv/`: `bv-scoped.css` only, unstamped, imported at `app/src/main.tsx:4`. No kit checks. CSP present and strict.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `app/src/styles/bv`, `scripts/check.sh` | No version stamp and nothing runs the kit checks. | `vendor.sh --only bv-scoped.css,fonts`; `.kit-adoption.json` to ignore the parody apps |
| 2 | `app/src/core/os/Toasts.tsx:3-10` | Own toast list around kit classes; each toast is a button, so it has no separate action. | `bvToast` with `action` needs `bv.js`: decide |
| 3 | `app/src/phone/phone.css:54`, `secrets/ai-fox/ai-fox.css:9`, `secrets/classified/classified.css:4` | Restyles `.bv-label` and `.bv-input`. | themed tokens on the wrapper |
| 4 | `app/src/apps/browser/Browser.tsx:88`, `268` | Own closable, draggable tabs (`role=tab`, no panel). | kit gap, likely stays in the app |
| 5 | `app/src/styles/base.css:30-31` | Global `button` and `a` rules. | scope them |

## What the kit lacks for this app

- Closable, draggable tabs (ask first).
- A way to mark whole folders as content art for `kit-audit.py` (it has no ignore list; `app-conventions.py` does).

## Chunks, in order

1. **Stamp and gate, ignoring art folders.** Done when: `bv.version` exists and a `style=` in the OS chrome fails the check.
2. **Overrides to tokens.** Done when: `kit-audit.py` overrides 0 or each one listed with its reason.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- 224 literal colours and 121 "hand-built" hits are mostly the fake sites, secrets and games.
- `Browser.tsx:255`, `311` click handlers on containers are delegation, not buttons.
- Adoption task exists: #147.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/bonavulpes-site.md`.
