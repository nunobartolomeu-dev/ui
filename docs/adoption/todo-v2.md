# todo-v2: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: The first report's work is largely done: no own overrides, conventions gated, CSP, phone More menu, themed native screens. Left: the four data states, one-off forms and dialogs, small shell parts.

Effort: **S to M (three small PRs).**

## Today

Scanned: `origin/main` `726246d` (2026-12-22, 1.0.0-alpha.9). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 | 17 | 36 | 0 | 0 | 0 | 1 | 10 | 0 | 2 | 12 |

Kit copy in `public/bv/` with `bv.version`: identical to kit `e52461e`, one commit behind (#723 adopts the newer parts). Compose copy is current. `public/app.css` is 28 lines, tokens and placement only.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `public/js/`, `public/*.html` | No `data-bv-state` anywhere: views are blank while loading and there is no retry. | `data-bv-state` loading / empty / error, `bv:retry` |
| 2 | `public/js/main.js:52` | A failed page start shows "Something went wrong. Reload the page." | `data-bv-state="error"` with retry |
| 3 | `public/js/bubble.js:9-44`, `public/map.html:71-81` | Dialogs with own error `<p>` lines; the add dialog is an HTML string in JS and 7 pages repeat the same dialog head. | `data-bv-validate`, `bvToast` for server errors, one shared dialog |
| 4 | `public/settings.html:66-69` | Device name is a bare input inside `label.bv-setting`; the one-time key has no copy button (#408). | `bv-field`; `bv-code` with `data-bv-copy` |
| 5 | `public/js/settings.js:52` | Own date formatting for "Last used". | `bvFormat` relative |
| 6 | `scripts/check-local.sh:9-11` | `kit-audit` is skipped in CI (the ui repo is not there). `app-conventions.py` does run. | accepted gap, or vendor `kit-audit.py` |

## What the kit lacks for this app

- Floating add button (`public/app.css` says the kit has none).

## Chunks, in order

1. **Adopt the newer dense parts (#723, exists).** Done when: as written in #723.
2. **Four states on every data view.** Done when: with the API stubbed to fail, every page shows the error state and Retry works; a slow response shows loading.
3. **Forms, device key, dates.** Done when: no hand-made error line in dialogs, the key copies with a toast, `scripts/check.sh` passes.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- `map.html:81` "icon button without aria-label" is set from `js/map.js:40`; `js/local.js:58` `clearCopy` is a local cache reset; `spike/664` is not app UI.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/todo-v2.md`.
