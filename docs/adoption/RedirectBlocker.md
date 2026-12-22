# RedirectBlocker: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: The popup is fine. The in-page half is broken before the kit matters (#342): `content.js` throws early, so the hand-built toast never shows.

Effort: **S for the kit; the blocking itself is #342.**

## Today

Scanned: `94dedca` (2026-12-06, unchanged). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 10 | 0 | 0 | 0 | 2 | 1 | 0 | 0 | 2 |

Kit copy in `vendor/bv/`: no `bv.version`, no version header, differs from the current kit. No check script runs `app-conventions.py` or `kit-audit.py` (`scripts/check.sh` is `qa.sh`, plus the app's own tests where it has any).

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `content.js:18-19` | `Object.defineProperty(window, 'location', ...)`: `location` is not configurable in Chromium, so the script stops here and `window.open`, the observer and the `onMessage` listener (`:108`) are never set up. Known: task #342. | not a kit item |
| 2 | `content.js:68-105` | Hand-built kit alert in a shadow root: fetches `bv-scoped.css`, rewrites `:root` to `:host`, builds close button and timer itself. | kit gap (in-page toast); `bvToast` needs the page document |
| 3 | `scripts/bv-sync.sh:8` | Deletes `bv.js` and `bv-tokens.css` after copying. | `vendor.sh --only` |

## What the kit lacks for this app

- A toast that works inside a shadow root in a content script (also rato). The user left the in-page toast app-side on 2026-12-06, so ask before building it.

## Chunks, in order

1. **Re-vendor, stamp, gate.** Done when: `bv-sync.sh` calls `vendor.sh --only <the files it ships>` with no `rm` afterwards, `vendor/bv/bv.version` exists, `check.sh` runs `app-conventions.py`, and adding one `style=` fails the check.
2. **Fix blocking (#342), then check the toast.** Done when: a test page that redirects is blocked and the toast appears in light and dark.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- Finding 1 comes from reading the code and #342; it was not re-run in a browser.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/RedirectBlocker.md`.
