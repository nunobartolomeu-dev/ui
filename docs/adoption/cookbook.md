# cookbook (Receitas Oliveira): kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Real kit user (40 parts) with a gold/olive theme, but the Book has its own UI system (engine.js, book.css) and pages lack loading and error states.

Effort: **L (many PRs).**

## Today

Scanned: `origin/main` `1323ce3` (2026-12-16: Supabase removal landed after the first report). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 32 | 40 | 431 | 11 | 189 | 10 | 81 | 6 | 19 | 23 |

Kit copy in `src/styles/bv/` and `static/bv/`: unstamped, differs from the kit. No kit checks, no CSP.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `src/routes/book/[id]/+page.svelte:23`, `books/+page.svelte:42`, `search/+page.svelte:77` (8 pages) | Loading is a line of text; no error or retry state. | `data-bv-state`, `bv:retry` |
| 2 | `src/lib/book/Social.svelte:83` | Report reason asked with the native `prompt()`. | `bvConfirm` with `reason` (in the kit since 2026-12-12) |
| 3 | `src/lib/book/engine.js:1366-1372` | Own toast with an action. | `bvToast(msg, {action, key})` |
| 4 | `src/lib/book/engine.js:1009-1020`, `ImportDialog.svelte:76`, `admin/+page.svelte:62` | Own tab/list selection; `role=tab` without panels. | kit tabs behaviour |
| 5 | `src/routes/login/+page.svelte:51` | Hand-drawn Google button (native app branch). | `bv-provider` |
| 6 | `src/lib/book/book.css` | 617 lines with most of the 142 literal colours and the px sizes. | Book art stays; its buttons and fields (`:27-38`) move to kit parts |
| 7 | `static/_headers` | No Content-Security-Policy. | - |

## What the kit lacks for this app

- Media card (image, tag, action).
- Sheet header with close without JS.
- A recipe for `data-bv-state` in Svelte.

## Chunks, in order

1. **Re-vendor, stamp, gate with a ratchet.** Done when: `bv.version` exists and the check fails when a finding count rises.
2. **States on every data page.** Done when: no `<p>` loading text left; error and Retry shown with the API stubbed.
3. **Confirm, toast, Google button, tabs.** Done when: no `prompt()`, one toast path, `bv-provider` on login, e2e passes.
4. **The Book's controls onto kit parts (ask first: it changes its look).** Done when: `book.css` styles paper and layout only.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- Danger shown as near-black is deliberate (`src/app.css:14-17`: no orange, red or blue; user's palette).
- The `sanitize.check.ts` `img` hits are test strings.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/cookbook.md`.
