# todo: kit adoption report (2026-12-12, kit 1.0.0-alpha)

Summary: the current todo app (the house task list, `todo.bonavulpes.com`, not todo-v2) is already a clean kit user: no own CSS, no overrides, 26 kit parts, kit page-head, sheet, dialog, menu, seg, combo and toasts. It runs a stale unstamped kit copy and none of the 1.x behaviour: no data-view states (a failed or slow load leaves a blank list), hand-built validation, a native `confirm()` for delete, hand-rolled dates, and green "success" badges used for neutral labels.
Effort: **M, low end** (21 small tasks in 2 PR chunks, about half a day to a day for one Sonnet worker). One page (about 430 lines of markup + JS, a 258-line `app.js`) plus the sign-in page; the cost is states, the two forms and keeping the browser e2e green.

## Today

Scanner (`scripts/kit-adoption.py ~/personal/todo`, kit 1.0.0-alpha, run 2026-12-12):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 2 | 26 | 0 | 0 | 1 | 1 | 8 | 0 | 0 | 4 |

- Kit copy: `public/bv/` (`bv.css` 125 KB, `bv.js`, `bv-tokens.css`, `bv-scoped.css`, `flags/`, `fonts/`), committed; loaded by `<script src="/bv/bv.js">` + `<link href="/bv/bv.css">` (`index.html:11-12`, `login.html:10-11`). No `bv.version`, no version header. Git history shows it was re-vendored by hand for a dialog fix (`b94b64d`), so it is somewhat newer than hotdrop's, but I cannot say how far behind (no stamp). No `bv-data.js`.
- Screens: `public/index.html` (the list + two `<dialog>`s: `#sheet` add/edit, `#reply` quick reply) and `public/login.html` (`bv-auth`). All DOM for the list is built in `public/app.js` (258 lines, vanilla module).
- Parts used (26 of 113, top): `bv-choice` 14, `bv-field` 13, `bv-btn` 11, `bv-stack` 7, `bv-badge` 6, `bv-list` 5, `bv-seg`, `bv-combo`, `bv-menu`, `bv-sheet`, `bv-dialog`, `bv-page-head`, `bv-notif`, `bv-disclosure`, `bv-empty`, `bv-prose`, `bv-auth`, `bv-error-text`, `bv-hint`. Toasts: `bvToast` (10 call sites, `app.js:24,119,122,183,184,194,198,199,238,239`).
- Conventions: `app-conventions.py` on the app reports 1477 problems, all but one from the unstamped vendored `bv.css`; the app's own: `index.html:15` `style="position:absolute"` (SVG sprite).
- Checks: `scripts/check.sh` (eslint, tsc, vitest, qa) with no `scripts/check-local.sh`; no kit check runs. `scripts/e2e.sh` is a Playwright test against a running server (never against prod: it leaves `E2E ...` tasks).

Screens looked at: `~/.cache/review/adoption/todo/` (48 PNGs: login, list "For you" and "All", add sheet empty and invalid, reply dialog, edit sheet, "More" menu, error, empty and loading states; phone 390 and desktop 1440, light and dark). Method: `public/` served by a throwaway `python:3.12-slim` container (stopped afterwards) and the API stubbed with Playwright (Firefox) routes, because the real server needs a Durable Object; this is not the real backend, so the data shape is my own seed. What I saw:
- Light and dark render correctly; no sideways scroll at 390 (scrollWidth 390); no console or page errors.
- The list is clear, but area labels ("Security", "UX") and the count next to "Normal"/"Important" are green success badges, same colour as "Done".
- Loading: the page is the header, the filter bar, and an empty beige screen; the only cue is the word "Loading..." in the small summary line. Error (500): the same blank page plus a red toast that disappears; nothing on the page says it failed or lets you retry. Empty: the hand-built `bv-empty` ("All clear") looks fine.
- Phone: the filter block (seg, project select, search) is three stacked full-width controls, about 160 px of an 844 px screen before the first task. The reply dialog's "What to do" is 8 big radio cards; on 390x844 only five fit before the footer, the rest scroll.
- The add sheet is long (13 controls); the invalid state (kit-styled message under the title) looks good.

## Weaknesses and bad usage

1. **No loading, error or empty-by-cause states.** `load()` (`app.js:19-26`) renders only on success; on failure it shows a toast and leaves the previous (or no) content; there is no skeleton, no "could not load" with a retry, no reference, no distinction between "no tasks", "filter matches nothing" and "failed". `#list` (`index.html:51`) is empty until the first success; the loading cue is the "Loading..." summary text (`index.html:28`). The empty case is hand-built (`app.js:84-90`). Matters: a failed or slow load looks like an empty app; this is the user's most-used page.
2. **Error toast every 90 seconds while offline (inferred, not tested).** The poll (`app.js:257`, every 90 s while visible) calls `load()`, whose catch raises a danger toast (`app.js:24`) each time. A phone on a bad connection gets a stream of toasts; the kit's honest-data cue (`bv-source` Live/Stale/Broken in the page head) is the intended way to show this.
3. **Stale unstamped kit copy; kit checks not wired.** No `bv.version`; no `scripts/check-local.sh`; `app-conventions.py` and `kit-audit.py` run nowhere (scanner section 11). CLAUDE.md promises "kit components only, no app CSS on `.bv-*`" but nothing enforces it. `bv-scoped.css` and `flags/` are unused files in the repo.
4. **Hand-built validation, two forms.** The add/edit form (`index.html:56-100`, `app.js:176-185`) and the reply form (`index.html:111-127`, `app.js:231-244`) have `novalidate` but no `data-bv-validate`; each checks one rule in JS and writes its own message and `aria-invalid` (`app.js:158,179,224,234,249`, and the `-err` paragraphs at `index.html:57,115`). No kit messages, no error summary, no live validation, `maxlength`/`type=url` on Link not validated.
5. **Native `confirm()` for delete.** `app.js:197`: `confirm(\`Delete "${t.title}"?\`)`. An unthemed browser dialog (can be suppressed in installed PWAs and some webviews, assumption), in the one destructive action. The kit dialog exists; the missing piece is a confirm helper (gap G1).
6. **Badge colours say "success" for neutral facts.** `app.js:54` (`bv-badge` for the area), `app.js:96` (count next to each priority heading) use the default badge, which is green (`bv-badge--success`); the kit's neutral chip is `bv-tag` (`site/components/badge.html`: "Status badge colours: success, orange, red, yellow, blue"). Seen in every screenshot: "Security" and "1" read as green status next to the red "due" badge. Only `urgent` gets red (`app.js:96`).
7. **Hand-rolled dates and relative times.** `ago()` (`app.js:29`: "3 d", "10 min", then `ago` + " ago" at `:141,:219`), `day()` (`app.js:30`, `toLocaleDateString("en-GB")` hard-coded), `new Date(e.at).toLocaleString()` (`:141,:219`). The kit has `bvFormat("relative"|"date"|"datetime")` / `data-bv-format` (needs `bv-data.js`). The scanner caught `:30,:141,:219` but not `ago()`. Three more hits it reported are not display code (see "Scanner notes").
8. **Strict-CSP blockers and no CSP.** `index.html:15` inline `style` on the sprite; `login.html:26-31` an inline `<script>` that reads `?wrong` and writes the error (the scanner reports the `style` but not the inline script); `public/_headers:1-3` has no CSP. (Edge: `app.js` is an ES module, fine under `script-src 'self'`.)
9. **Dialogs that break the kit's own "don't".** `docs/components.mjs:53` says no long forms in a dialog; the add/edit sheet has 13 controls plus a timeline (`index.html:54-107`), and the reply dialog stacks a message box and 8 radio cards (`index.html:116-126`). On a phone the user scrolls inside a dialog to reach "Send". Judgement: the sheet works as a side panel on desktop; the reply dialog's action list would be a `bv-seg`/`select` or a menu, not 8 cards.
10. **Filter bar eats the phone screen.** `index.html:41-49`: seg + select + search as three stacked rows (screenshot: first task starts at about y=300 of 844). Judgement; a toolbar or "filters" disclosure would free space (gap G3).
11. **Whole list rebuilt on every poll and keystroke; `aria-live` on the container.** `app.js:82` `list.replaceChildren()` in `render()`, called from the 90 s poll and every `input` in search (`app.js:250`); `#list` has `aria-live="polite"` (`index.html:51`). I have not tested with a screen reader, but a polite live region whose content is replaced every 90 s is a known way to re-announce the whole list (unverified).
12. **No env or version cue.** Dev (`dev.todo.bonavulpes.com`) and prod render identically, and prod data is real (`CLAUDE.md`). The kit's `data-bv-slot="env"` badge (identity slots) would show it; I have not verified it works outside the `bv-app` shell (gap G2). The app shows no version anywhere (`public/version.json` exists).
13. **Row semantics.** `row()` (`app.js:43-61`) builds `div.bv-list__item` with a bare checkbox, a link (`<a href="#id">`, `app.js:48`) that opens the reply dialog through `hashchange` (`app.js:254`), and an actions span. It looks right, but the checkbox is not `bv-check`, the link acts as a button, and nothing in the kit docs shows a leading-checkbox row (gap G4). Low.

## Kit gaps

- **G1. Confirm dialog helper (shared: tricky `phone.html:79`, todo-v2 device revoke).** Need: a yes/no confirmation for a destructive or irreversible action with a named confirm button. Kit today: `<dialog>` + `commandfor` + `bv:close` with `returnValue`; no `bvConfirm(message, { confirm, danger })` returning a Promise; apps fall back to `confirm()`. Done when `bvConfirm` exists in `bv.js` / `bv.d.ts`, the demo shows a danger variant, and focus returns to the trigger.
- **G2. Env/version slot outside the app shell (shared with todo-v2 K2, tricky `#version`).** Need: dev/prod badge and version text on pages that use `bv-page-head`, not `bv-app`. Kit today: `data-bv-slot="env"` is documented with the shell identity slots. Done when the docs or demo show it in a plain page head and `bvIdentity`'s `env` fills it (or a standalone `bv-env` badge exists).
- **G3. Filter bar (question, one app).** Need: seg + select + search that stay compact on a phone. Kit today: `bv-seg`, `select`, `input type=search`, `bv-toolbar` (icon buttons only). Done when the kit shows a filter row (`bv-datatable` has a filter box) that wraps to one or two rows at 390 px; or the kit owner says the answer is `bv-disclosure`. Decide before filing.
- **G4. Leading-checkbox list row (documentation).** Need: the documented pattern for "checkbox, text, trailing tags/actions" in `bv-list__item` (done/undone). Done when `site/components/list.html` shows it with `bv-check` and a11y notes.

## Changes needed

Each item is one small task for a Sonnet worker. Chunk plan at the end.

### A. Foundation

1. **Vendor the kit the documented way.** `~/personal/ui/scripts/vendor.sh public/bv`. Done when `public/bv/bv.version` exists, `kit-audit.py ~/personal/todo` says `current`, and `scripts/e2e.sh` passes locally.
2. **Add `scripts/vendor-kit.sh`** (one line; remove `bv-scoped.css`, `flags/` after if unused) and a line in `CLAUDE.md`. Done when running it twice changes no file.
3. **Add `scripts/check-local.sh`** running `python3 -I public/bv/app-conventions.py public` (app files, not the copy). Done when `scripts/check.sh` fails after adding one `style=` to `index.html`.
4. **Remove the CSP blockers, then add a CSP.** Sprite `style="position:absolute"` becomes `class="bv-sr-only"` (`index.html:15`); the inline script in `login.html:26-31` moves to `public/login.js` (reads `?wrong`, adds the error through `data-bv-validate`-style markup or the same ids); then `public/_headers` gets `Content-Security-Policy: default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; frame-ancestors 'none'`. Done when both pages load with no CSP console message and e2e (sign-in, wrong password) passes.
5. **Load `bv-data.js`** after `bv.js` on `index.html`. Done when `window.bvFormat` exists on the list page.

### B. Task list (`index.html` main, `app.js:19-113`)

6. **Four states on `#list`.** `data-bv-state="loading"` before the first fetch; remove on success; `empty` with `data-empty-title`/`data-empty-text` from the cause ("No tasks for you" vs "Nothing matches your filter", with an action "Add task" / "Clear filter" via `bv:action`); `error` with `data-error-title`, a reference (`e.status` or the message) and `bv:retry` calling `load()`; `noaccess` is not needed (a 401 redirects to `/login`). Delete the hand-built `bv-empty` (`app.js:84-90`). Done when stubbing the API with a 500, `[]`, a filter with no match and a 3-second delay shows the four states, "Try again" reloads, and no page error appears (Playwright, light and dark, 390 and 1440).
7. **Honest "as of" cue instead of toast spam.** Replace the "Loading..." summary (`index.html:28`) with a `bv-source` pill in the page head (`data-source="todo"`, `data-time` = last successful load, `data-stale-after="240"`); on poll failure set `data-state="broken"` and do not raise a toast for background polls (keep the toast for user-triggered Refresh). Done when going offline for two polls shows "Broken" once, no toasts pile up, and coming back shows "Live".
8. **Neutral tags for neutral facts.** Area (`app.js:54`) and the count by each priority heading (`app.js:96`) become `bv-tag` (urgent count keeps `bv-badge--red`). Done when only status (due, in progress, waiting, stopped) is a coloured badge and screenshots show no green badge next to an open task.
9. **Dates and times through the kit.** `day()` and `ago()` and the two `toLocaleString()` calls (`app.js:29-31,141,219`) become `<time data-bv-format="date|relative|datetime" datetime=...>` or `bvFormat(...)`; keep `today()` as is (it is a key, not display). Done when the list shows "9 Dec" and "10 minutes ago" from `bvFormat`, `app.js` has no `toLocale*` and no `Math.round(... / 60000)`, and e2e's row checks (`#num`, area badge, kind) still pass.
10. **Stop rebuilding the whole list for nothing.** Only `replaceChildren` when the rendered signature changed (a JSON string of the visible rows), and drop `aria-live` from `#list` (announce changes with the toast and the `bv-source` pill instead). Done when a poll that returns identical data leaves the DOM nodes untouched (test: keep a reference to the first `li`, poll, assert same node) and the list keeps focus and scroll.
11. **Leading checkbox row.** Use `bv-check` for the done checkbox if G4 confirms the pattern; otherwise leave it and add `// kit: G4`. Done when the row keeps the same look in screenshots and the checkbox has its label (`Done: <title>`).
12. **Phone filter bar.** Wait for G3. Interim: put project select and search in one `bv-cluster` row so they share a line at 390 px if the control widths allow. Done when the first task starts above y=250 at 390x844 and nothing wraps badly at 320 px.

### C. Add / edit sheet (`index.html:54-107`, `app.js:128-200`)

13. **Kit validation.** Add `data-bv-validate` to `#form`; title `required maxlength=200`, link `type=url`; delete the `-err` paragraphs, `aria-invalid` handling and the manual check (`app.js:158,179,249`). Done when an empty title shows the kit message and error summary, a bad URL shows the kit message, and the server error still shows as a toast. e2e line "empty title is refused" is updated to assert the kit's message (`scripts/e2e.mjs`, check on `#f-title-err` text) in the same commit.
14. **Delete asks with a kit dialog** (needs G1; until then add `// kit: G1` and keep `confirm()`). Done when Delete opens the kit confirm, Cancel keeps the task, Confirm deletes it and shows the toast; no `confirm(` remains in `app.js`.
15. **Open and close through the kit.** Replace `sheet.addEventListener("close", ...)` (`app.js:168`) and the reply one (`:229`) with `bv:close`, and the Add button with `commandfor`/`command="show-modal"` where it does not need JS state (the edit path keeps `showModal()` after filling fields). Done when closing by Esc, backdrop and the X all reset the URL hash and `state.editing`, and e2e passes.
16. **"Who does it" as a two-option segment.** `fieldset.bv-choices` with 2 large cards (`index.html:77-81`) becomes `bv-seg` (radiogroup) with the hints as `bv-hint`. Done when the sheet is at least 80 px shorter at 390 px and keyboard arrows still switch.

### D. Reply dialog (`index.html:109-132`, `app.js:202-244`)

17. **Kit validation for the message** (same as 13): `#r-msg` required only for note/claude/waiting/cancelled, so set `required` dynamically when the action changes (`hintReply`) and drop the manual `r-err` code (`app.js:224,228,234`). Done when "Hand to Claude" with no message shows the kit message and "Done" with no message submits.
18. **Shorten the action list.** Replace the 8 `bv-choice` cards (`index.html:116-126`) with a `select` (or a `bv-seg` for the 3 common ones plus a `select` for "More...") so Send is visible at 390x844 without scrolling. Done when the reply dialog's footer is visible with the keyboard closed and e2e's reply tests pass. User decides the look (see Risks).

### E. Sign-in (`login.html`)

19. **Sign-in error without inline script**: show the error from a tiny external script or server-rendered attribute, inside `bv-auth__card` with `role="alert"`, using the kit's field error pattern. Done when `?wrong` shows "Wrong password." with `aria-invalid` and no inline `<script>` remains (covered by item 4 if done together).

### F. Polish

20. **Env and version cue** (after G2): `data-bv-slot="env"` badge in the page head on non-prod, and the version from `/version.json` in the "More" menu. Done when dev shows "dev" and prod shows nothing, and the menu shows the version.
21. **Extend the e2e for the new states**: a stubbed 500, `[]`, and an offline poll, each looked at in the four themes/sizes, plus "no console errors". Done when `scripts/e2e.sh` prints ok for them and the existing checks still pass.

### Order and chunks (one PR each)

| Chunk | Items | Notes |
|---|---|---|
| 1 Foundation and data states | 1-10 | Re-vendor first; states, tags, dates, CSP. Check with e2e and screenshots light/dark, 390/1440. |
| 2 Forms and dialogs | 11-19, 21 | Validation, reply dialog, segment, confirm; user looks at 16 and 18 on a phone. |
| later | 12, 14, 20 | Wait for kit gaps G1-G3. |

## Risks

- **The browser e2e is the safety net and also a contract.** `scripts/e2e.mjs` relies on ids and classes (`#add`, `#f-save`, `#f-title-err`, `#who [data-value]`, `#reply`, `.bv-list__item`, `.bv-muted`). Items 6, 8, 13 and 17 change some of them; update the test in the same commit. Never run it against prod (it leaves `E2E ...` tasks, `CLAUDE.md`).
- **Real data.** The app holds the user's real list. Test only against the local stub or dev; the deploy is on every push to `main` (dev) and release-please merge (prod).
- **Visual calls for the user:** items 16 and 18 (segment instead of cards, select instead of 8 cards) and 12 (filter bar). Show before/after shots, phone first.
- **States can expose bugs that are invisible today:** a failed fetch is currently a blank page; with the error state it becomes visible. Keep the stubbed-500 check.
- **CSP (item 4)** could break the PWA install or the manifest if `manifest-src`/`img-src` are wrong; test the install prompt and the icon on the phone, not only in Firefox.
- **Scanner notes (for the scanner owner, not app tasks):** see the final report. In short: `own modal/dialog code: openSheet(` (`app.js:149`) is a false positive (it is native `<dialog>.showModal()` on static markup); 3 of the 7 "own formatting" hits are server code (`src/logic.ts:100,219,278`, ISO strings for storage); `ago()` (`app.js:29`), the inline script (`login.html:26`) and `confirm()` (`app.js:197`) are not detected.
- **Not checked:** the real backend (Durable Object, auth cookie, bearer agents: API stubbed); the deployed dev and prod sites (dev is behind a password gate); the installed PWA and the phone; screen-reader behaviour (items 10-11 are inferences); Safari/WebKit (Firefox only); `scripts/e2e.sh` against a real local server (not run: needs `wrangler dev` and the `.dev.vars` secrets).
