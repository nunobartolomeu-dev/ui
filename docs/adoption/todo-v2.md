# todo-v2: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: TODO v2 is already a clean kit user (no own CSS, 0 overrides, 0 literal colours), but it runs a pre-0.8 copy of the kit with no version stamp, no conventions test, no `bv-data.js`, and none of the 1.x behaviour (events, four states, validation, identity slots, honest-data cues). The work is re-vendoring plus moving app.js from hand-built DOM and one-off wiring onto kit parts.
Effort: **M** (32 small tasks in 4 PR chunks, roughly one long day for one Sonnet worker). Small app: 9 HTML pages (about 490 lines), one 471-line app.js, no own CSS. Most cost is the data-view states, the Today row layout and the Compose/native screens.

## Today

Scanner: `scripts/kit-adoption.py` did not exist when this was written, so the table below is `kit-audit.py` + `app-conventions.py` + greps (run 2026-12-11).

| Check | Result |
|---|---|
| kit-audit: overrides / important / inline / colours / handbuilt / compose | 0 / 0 / 0 / 0 / 0 / 0 |
| kit-audit: vendored copies | 2 (`public/bv`, `shell/bv`), both "OUT OF DATE, no version stamp: pre-0.8 copy" |
| app-conventions.py (run on a copy without `bv/`; run in place it also scans `.wrangler/tmp`) | 21 problems: 20 `style=` attributes (the sprite `<svg style="position:absolute">` on lines 12 and 13 of 10 pages), 1 inline `onclick` (`shell/offline.html:10`) |
| Own CSS files | 0 |
| bv- classes used | about 50 distinct, about 330 uses (nav, btn, badge, list, card, dialog, setting, auth, field, switch) |
| Own dialogs / toasts / tabs / spinners | 1 own-built dialog (`app.js:154-229`), 1 static `<dialog>` copied in 3 pages, 0 toasts, 0 tabs, 0 spinners |
| Data views with the four states | 0 of 7 (Today, rooms x2, People, Person, Map, Settings devices) |
| bv.js events (`bv:*`), `commandfor`, `data-bv-validate`, `data-bv-slot`, `bv-source`, `data-bv-format` | 0 uses of any |
| Android | widget uses the kit's `BvWidget*` Glance part; `BvTokens.kt` copy is stale (missing about 30 token fields); 2 native screens are plain Android Views, unthemed |

How the kit is loaded: copied into `public/bv/` (`bv.css`, `bv.js`, `bv-tokens.css`, `bv-scoped.css`, `flags/`, `fonts/`), committed. `<script src="/bv/bv.js">` in `<head>` plus `bv.css`. `shell/bv/` is a gitignored copy made by `cp` in `scripts/apk.sh:17`, `android-test.sh:11`, `signin-test.sh:17` for the offline page. No script runs `ui/scripts/vendor.sh`, so the copy was hand-made and cannot be re-made the documented way. `bv-scoped.css` and `flags/` are shipped but unused.

Screens and the kit parts they use today: all 7 app pages use the `bv-app` shell (sidebar and top bar, `bv-app__main--contained`), `bv-card` + `bv-list` rows built in JS, `bv-badge` for status, `bv-btn--success/--sm` row buttons, one `bv-dialog--center`. Settings uses `bv-settings/bv-setting/bv-switch`. Sign-in, OAuth login, OAuth consent and the Android page use `bv-auth`. `offline.html` uses `bv-status-page` + `bv-empty`.

Screenshots (390 and 1440, light and dark, 14 pages plus the add dialog) are in `~/.cache/review/adoption/todo-v2/` (made by the app's own `scripts/ui-check.sh`, Playwright Firefox in Docker; its 58 click checks all pass). What I saw: the shell and cards render correctly in both themes; Today rows crowd badge plus two buttons on phone (badge, Done, Not done wrap onto a second line); the phone bottom bar shows six items with the Map badge covering the Map icon; sign-in is the plain `bv-auth` template with a hand-drawn Google button; the Settings page is a plain `bv-settings` list with a bare input inside a setting row. (Full-page phone shots show the fixed bottom bar mid-page: a screenshot artefact, not a bug.)

## Weaknesses and bad usage

1. **Stale, unstamped kit copy, hand-vendored, no conventions test.** `public/bv/bv.css` has no `/* Bona Vulpes UI <version> */` header and there is no `bv.version` or `app-conventions.py`; `scripts/check-local.sh:11-16` runs only `kit-audit.py`, and skips it in CI (`CI=true`), so the kit rules are not enforced anywhere CI runs. Nobody can tell if the copy was edited. Upkeep and consistency.
2. **Six items in the phone nav, no More.** All 6 nav items sit directly in `<nav class="bv-app__nav">` (`index.html:27-32` and the 6 other pages) with no `bv-app__nav-more` wrapper and no `data-bv-more` button, and the kit shows only 4 items in the bar. Seen in the screenshots: 6 tabs squeezed, Map badge on top of the icon. Fix: Today, Home, Health, People in the bar, Map and Settings in More.
3. **Zero data-view states.** Every `show*()` in `app.js` (231-349) renders into an empty container, so the user sees a blank page while loading. Failure goes to one generic `fail("Something went wrong. Reload the page.")` (`app.js:469-472`) with no retry, no reference and no distinction between "empty" and "failed". Empty cases are ad-hoc `<p class="bv-muted">` text (`app.js:135`, `284`, `305`, `314`, `319`). A 401 redirects but a 403 or network error looks the same as success with no data. This is the kit's first rule for data views.
4. **Hand-built dialog and form** (`app.js:154-229`): about 75 lines building a `<dialog>` with createElement, `showModal()` by click listener, own `err` line, own `form.reset()`. No `data-bv-validate` (so no kit messages, no error summary), no `commandfor`, no `bv:close`. Same applies to the 3 copies of the static "Not done" dialog (`index.html:44-50`, `home.html:43-49`, `health.html:43-49`), each with `id`s wired by hand (`app.js:86-97`). The markup is copied into 3 pages instead of being one kit-shaped dialog.
5. **Inline `style=` on every page** (the SVG sprite) and an inline handler in `offline.html:10`. Blocks a strict CSP (`public/_headers` has no CSP at all). The kit's own pages use `class="bv-sr-only"` on the sprite.
6. **Status shown with a badge plus a button, in a hand-made row.** `row()` (`app.js:100-110`) builds `bv-list__item` > `bv-list__main` + `bv-list__actions`; Today puts "Not answered" (yellow) plus Done plus Not done in every row (`app.js:240`). On phone this wraps to 2 lines per row and the yellow word repeats 8 times, so it is noise, not information. "Not answered" is the default state; a badge is only useful for the exception. Also "All ticks today" (`app.js:247`) repeats the same ticks a second time.
7. **Settings abuse of `bv-setting`.** The device name field is a bare `<input>` inside a `label.bv-setting` (`settings.html:49`), "Add device" is a `button.bv-setting` row (`:50`), and the one-time key is a `bv-alert--success` with `<code>` and no copy button (`:52`, `app.js:406`). The key is shown once and the user has to select and copy it by hand on a phone. Errors from this page go to the shared `#error` line at the bottom, far from the field.
8. **Own error/feedback line instead of kit feedback.** `<p class="bv-error-text" id="error" hidden>` with an icon, repeated on 9 pages, driven by `fail()`. A save failure ("Could not save that. Try again.", `app.js:82`) should be a toast (`bvToast`) and nothing in the app confirms a save: tapping Done just redraws. No toast anywhere.
9. **No identity slots.** The sidebar has no `bv-app__nav-footer` with `data-bv-slot="name|email|avatar"`; `/api/me` exists (`app.js:424`) and could feed `bvIdentity`. No env badge on dev (`data-bv-slot="env"`), so dev and prod look identical. The sidebar also lacks the collapse button (`data-bv-nav-toggle`) that the kit shell has.
10. **Version stamp is hand-wired.** Settings builds the version text itself from `/version.json` (`app.js:362-364`). It works, but the kit's shell has no version slot yet (see gap K2), and `public/version.json` is `0.0.0`, so the user sees "Version 0.0.0" in Settings (seen in the screenshot).
11. **Hand-drawn Google button** in `signin.html:25` and `oauth/login.html:25` (inline SVG G, `bv-btn`) instead of `bv-provider` (Google branding rules, dark/light fill). The kit scanner cannot see this one.
12. **Sprite duplicated in 10 pages** (9 icons x 10 pages; about 2.5 KB each) and `home.html` / `health.html` / `index.html` differ only by title and `aria-current`. Not a kit issue, but every nav change must be made in 7 places (the `aria-current` markup). `kit-audit` reports it as clean because the markup is kit classes.
13. **Dead weight in the copy**: `bv-scoped.css` (110 KB), `flags/`, the unused data parts. Not served to users unless referenced; `flags/` and `bv-scoped.css` are never loaded. Just clutter and repo size.
14. **Android: stale Compose tokens, two unthemed native screens.** `android/app/src/main/java/com/bonavulpes/ui/BvTokens.kt` is the pre-1.0 generated file (the kit's has `tintAccent`, `linkShade`, `shadeSuccess`... that this copy lacks) and `ui/widget/BvWidget.kt` differs from the kit's. `AddActivity.kt:18-47` and `SetupActivity.kt:30-65` are plain `EditText`/`Button`/`LinearLayout` screens with Android default look: the widget's Add button leads to an unthemed Android form. The widget itself is fine (kit `BvWidgetContainer/Header/TickRow/AddButton`), though `TodoWidget.kt:67-95` uses `Text("Not set up yet")` etc. with `BvWidget.body` styling, which is the sanctioned way.
15. **`kit-audit.py` and `app-conventions.py` miss things here.** kit-audit says `inline 0` while 20 `style=` exist; neither tool sees the hand-built add dialog, the hand-built Google button, or missing states. The adoption scanner should count these (see Kit gaps K6).

## Kit gaps

Each one is a candidate request (`docs/KIT-REQUESTS.md`), one task each. Not asking for anything app-specific.

- **K1. Copy-to-clipboard for a one-time secret.** Settings shows a device key once (`settings.html:52`); the user must copy it into the Android app by hand. Kit today: `bv-alert` plus `<code>`; no copy button or "shown once" part. Done when: a `bv-secret` (or `bv-code` + copy button) part with a `bv:copy` event and a toast "Copied" exists in the demo.
- **K2. Version stamp slot in the shell.** Every app shows "Version x.y.z, sha, built" somewhere. Kit today: nothing; apps hand-build it (todo-v2 `app.js:362`). Done when: `data-bv-slot="version"` (filled from `/version.json`, with `data-bv-version-src`) or a `bv-app__nav-footer` variant ships, and the shell demo shows it. Also the Capacitor "app version" row.
- **K3. A "state" for a list row action pattern: item row with status and quick actions.** Today needs "title, subtitle, optional status badge, then 1-2 buttons" on one row that stays on one line on a 390 px phone. Kit today: `bv-list__item` + `bv-list__actions`, which wraps. Done when: the list demo has a row with trailing icon buttons (check, not-done) that fits at 390 px with 2 lines of text. (Could be icon-only `bv-btn--icon` with `aria-label` and tooltip, which exists; so the real gap may only be a documented, tested row example. Ask the user.)
- **K4. Compose twin: text field and a form screen.** `AddActivity` and `SetupActivity` need a text input, multi-line input and primary button. Kit today: `BvButton` exists, "Field, input, hint" is "planned" in the parity table. Done when: `BvTextField` exists in `compose/` and previews in `compose-preview.sh`.
- **K5. Compose twin for a plain Activity/AppCompat theme.** The two native screens are Android Views. Either they become Compose (uses `BvTheme`) or the kit ships an XML theme (`Theme.Bv`) generated from tokens. Done when one of them exists and the app's two Activities can use it with no custom colours.
- **K6. `kit-adoption.py` should count what `kit-audit.py` misses**: `style=` attributes, hand-built dialogs (`createElement("dialog")`), lists without the four states, missing `bv.version`, hand-drawn provider buttons, nav with more than 4 items and no `data-bv-more`. (Tooling request for the scanner being written.)
- **K7 (question, not a request yet): a Today-style "one main thing" card.** The app has a "Main thing" section and a "Bad night" mode. Probably plain `bv-card` plus `bv-section-title` is enough. Do not build; ask the user only if the result looks poor after adoption.
- **K8 (idea, optional): `bv-source` cue for "as of" data.** Today shows "2026-12-11: 8 not answered, 1 not done" (`app.js:238`). A `bv-source` pill (Live / Stale) would show when the data came from the offline queue. Kit has it already; just a candidate use, not a gap.

## Changes needed

Grouped by screen. Each is one small task for a Sonnet worker. "Done when" is a check someone can run or see. Chunk plan at the end of the section.

### A. Foundation (every page)

1. **Vendor the kit the documented way.** Run `~/personal/ui/scripts/vendor.sh public/bv` (adds `bv.version`, `app-conventions.py`, `bv.mjs`, `bv.d.ts`, `bv-data.js`); delete the unused `bv-scoped.css` and `flags/` unless the vendor script puts them back; replace the `cp` lines in `scripts/apk.sh:17`, `android-test.sh:11`, `signin-test.sh:17` with a copy of just `bv.css`, `fonts/` (still gitignored). Done when `kit-audit.py ~/personal/todo-v2` says "current" for both copies and the first line of `bv.css` is `/* Bona Vulpes UI 1.0.0-alpha ...`.
2. **Add `scripts/vendor-kit.sh` to the repo** (one line calling `ui/scripts/vendor.sh public/bv`, per the "script what repeats" rule) and mention it in CLAUDE.md. Done when running it twice changes no file.
3. **Wire the conventions test in `scripts/check-local.sh`**: `python3 -I public/bv/app-conventions.py .` (not skipped in CI; it is vendored, so it runs there). Exclude `.wrangler` (add to the script's skip list or run it on `public shell`). Done when `scripts/check.sh` fails if one `style=` is added.
4. **Replace the sprite's `style="position:absolute"` with `class="bv-sr-only"`** on the 10 pages and `onclick` in `shell/offline.html:10` with an `addEventListener` in a tiny `offline.js`. Done when `app-conventions.py` prints `ok`.
5. **Add a strict CSP in `public/_headers`** (`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'`), after 4. Check Google sign-in still works (the redirect is a navigation, not a fetch). Done when every page loads with no CSP violation in the console (ui-check run) and sign-in still redirects. User check: Google sign-in on dev.
6. **Share the sprite and the shell.** Put the sprite in one `public/icons.svg` and use `<use href="/icons.svg#i-home">` (external `use` works for same-origin files) or generate the 7 shell pages from one template with a small script. Keep it simple: pick the first. Done when no page has an inline `<symbol>`, the pages render the same icons (ui-check screenshots unchanged apart from nothing), and page HTML shrinks by about 2 KB each. (Optional; skip if the worker finds it fiddly.)
7. **Fix the nav for phone**: wrap Map and Settings in `<div class="bv-app__nav-more">`, add the `data-bv-more` button, add the collapse button `data-bv-nav-toggle`, on all 7 app pages (copy from `shell.html`). Keep the Map badge but it must show in the More sheet and on the More button. Done when at 390 px the bar shows Today, Home, Health, People, More; Map and Settings are in More; the Map badge is not over an icon; click every nav item.
8. **Identity slots in the sidebar**: add `bv-app__nav-footer` with `data-bv-slot="avatar|name|email"` and a `<div data-bv-identity="/api/me" data-bv-identity-adapter="me">`; add `data-bv-slot="env"` badge in the top bar actions. Needs `bv-data.js` loaded after `bv.js` on all app pages. Check `/api/me` returns `name`/`email` (if not, add fields in `src/api.ts`: a backend change, ask first). Done when the sidebar shows the owner's name and email and the dev site shows an env badge.
9. **Load `bv-data.js`** on the pages that use data parts (Today, rooms, People, Person, Map, Settings): `<script src="/bv/bv-data.js">` after `bv.js`. Done when `window.bvFormat` exists on those pages.

### B. Today (`index.html`, `app.js:231-248`)

10. **Four states for Today.** Put `data-bv-state="loading"` on `#sections` before the fetch; on success remove it; on empty (no sections) set `empty` with `data-empty-title="Nothing due today"`; on a fetch error set `error` with a reference and listen for `bv:retry`; 403 uses `noaccess`. Done when each state shows with the API stubbed (throw 500, return empty, return 403) and "Try again" reloads.
11. **Drop the "Not answered" badge from rows that have Done/Not done buttons** (`app.js:240`) and the repeated "All ticks today" list: replace with one `bv-progress` ("3 of 9 done", `data-value`) in the summary or a `bv-stat` row (done, not done, not answered) with `data-trend`/`data-judgement` neutral. Keep "Not done" red and "Done" green badges only where the tick has an answer. Done when a phone shot of Today (390) shows each tick row on one line plus subtitle, and no yellow badge repeats. User check: this changes what Today shows; the user decides the look (CLAUDE.md rule 8, visual choices are the user's), so make before/after shots and hand them over.
12. **Row buttons**: if the user agrees with K3, use icon buttons (`bv-btn--icon`, `aria-label`, `data-bv-tip`) for Done and Not done; otherwise keep text buttons and put them under the text on phone using the existing wrap. Done when a 390 px shot shows no clipped or overlapping buttons.
13. **Summary line** (`index.html:42`, `app.js:238`) becomes a `bv-hint`-free `bv-stat` row or a `bv-section-title` + `bv-source` pill with `data-source="TODO" data-time=<last sync>`. Keep this one small; skip if the stat row from 11 covers it. Done when the date and counts are readable at 390 px.
14. **Toast on save and on failure**: in `logEntry` (`app.js:79-83`) call `bvToast("Saved")` / `bvToast("Could not save that. Try again.", { type: "error" })`; remove the `fail()` for those. Done when tapping Done shows a toast and a stubbed 500 shows the error toast; no page errors.

### C. Add dialog and Not-done dialog (Today, Home, Health)

15. **Move the Add form to static markup with `commandfor`** (one `<dialog class="bv-dialog bv-dialog--center" id="add-dialog">` per page that has it, or one template cloned by JS): trigger `<button commandfor="add-dialog" command="show-modal">`. Fields `bv-field` with `required`, `maxlength`, form has `data-bv-validate novalidate`. Delete the createElement block (`app.js:154-229`) and `setupAdd`'s element-building. Done when `app.js` has no `createElement("dialog")`, an empty title shows the kit's "Fill in this field." message and the error summary, and a valid save posts and redraws.
16. **Server errors in the Add dialog** go to a toast, not a custom `err` paragraph. Done when a stubbed 500 keeps the dialog open and shows a toast.
17. **One "Not done" dialog**: keep the static markup but listen for `bv:close` (detail `returnValue`) instead of `dlg.addEventListener("close")` (`app.js:91`) and open it with `showModal()` after setting the title (a `commandfor` can't carry the item). Dedupe the 3 copies via the shared template from item 6 if done. Done when Not done with a note logs the note and Cancel logs nothing (the ui-check test passes).

### D. Home and Health (`home.html`, `health.html`, `app.js:250-285`)

18. **Four states for rooms** (same as item 10) with empty text "Nothing here yet. Ask Claude to add the first item." (replaces `app.js:284`) and a loading state while two fetches run. Done when all four states are reachable by stubbing.
19. **Group sections as one `bv-card` with `bv-section-title` + `bv-list`** (already the case); replace per-section empty `<p class="bv-muted">` with the empty state on that card. Done when no `bv-muted` paragraph is used as an empty message.

### E. People and Person (`people.html`, `person.html`, `app.js:287-323`)

20. **Four states** for People (empty = "Nobody yet. Ask Claude to save the people you want to remember.") and Person (the "not found" case becomes `noaccess` or `empty` with an action "All people"; the `back` link becomes a `bv-app__back` button in the top bar with `aria-label="Back"` instead of a button at the bottom, `app.js:320-322`). Done when `/person?id=bad` shows an empty state with a working "All people" action.
21. **People rows as links with avatars**: use `bv-avatar` (initials) in the row and `bv-list__main` as the `<a>` (already allowed by the kit: "a link or button used as bv-list__main reads as text"). Birthdays as `data-bv-format="date"` instead of the raw ISO string (`app.js:287`, `317`). Done when each row shows initials and a localised birthday.

### F. Map (`map.html`, `app.js:325-349`)

22. **Four states for Map** and `bv-section-title` instead of `h2.bv-card__title` for consistency with the other pages (this page is the only one using `bv-card__title`; the others use `bv-section-title`). Done when all pages use the same heading class and the map shows loading/empty/error.

### G. Settings (`settings.html`, `app.js:351-412`)

23. **Device name as a real field**: move the input out of the `label.bv-setting` into a `bv-field` in a small form (`data-bv-validate`, `required`, `maxlength=40`) with an "Add device" `bv-btn--primary` submit; show errors with the kit (no `fail("Give the device a name first.")`). Done when an empty name shows the kit's required message and a valid name adds the device.
24. **Device key with a copy button** (needs K1; until then add `// kit: #<task>` and keep `bv-alert`): shown once, copy, then toast "Copied". Done when the key can be copied with one tap on a phone.
25. **Devices list states**: empty ("No devices yet"), error with retry (`app.js:383` `fail("Could not load your devices.")`), and a confirmation `bv-dialog` before "Sign out" of a device (today it revokes immediately, `app.js:393-396`). Done when revoking asks first and the empty and error states show.
26. **Version row** uses the kit slot once K2 ships; until then keep it but make `public/version.json` carry the real version at deploy (it says `0.0.0`; `scripts/deploy.sh` stamps sha and built, but VERSION is `0.0.0` too, so check with the user whether TODO v2 has a first tag). Done when Settings shows a non-zero version on dev.

### H. Sign-in, OAuth, Android, offline pages

27. **Use `bv-provider`** for the Google button on `signin.html:25` and `oauth/login.html:25` (`<button class="bv-provider" data-bv-provider="google" data-intent="signin">`), delete the inline SVG. Done when the button looks like the kit demo in light and dark and the click test ("Continue with Google asks the server for the Google URL") passes.
28. **Sign-in as an identity-gate state**: after sign-in failures (`fail("Google sign-in is not available...")`) use the kit's error text inside the card. Already the case with `bv-error-text`; only check it stays inside `bv-auth__card`. Done when the error shows in the card at 390 px. (Small; can fold into 27.)
29. **Android page and consent page**: consent has two bare buttons stacked (`oauth/consent.html:25-26`); use `bv-btn--block`, primary Allow first and Deny as ghost, or a `bv-actionbar`. `android.html` is already a clean `bv-auth` card; add the sprite-free brand line. Done when the Allow/Deny buttons are full width on phone.
30. **Offline page**: add `bv-empty` icon and keep the reload button; no inline handler (done in item 4). Done when the page renders in the emulator offline test.

### I. Android native (widget and two Activities)

31. **Re-vendor the widget part**: run `scripts/vendor-widget.sh` after the kit's `compose/` is current; confirm both `BvTokens.kt` and `BvWidget.kt` match the kit (diff). Done when `diff` against the kit shows no change and `scripts/widget-test.sh` passes.
32. **Theme `AddActivity` and `SetupActivity`** once K4/K5 exist (Compose with `BvTheme` + `BvButton` + `BvTextField`); until then leave them and add a comment `// kit: #<task>`. Done when the two screens use kit colours and the widget Add button opens a kit-styled box (emulator screenshot, light and dark).

### Order and chunks (one PR each)

| Chunk | Items | Notes |
|---|---|---|
| 1 Foundation | 1-5, 7, 9 | Re-vendor, conventions test, CSP, nav. Must go first; ui-check run plus click every nav item. |
| 2 Data views | 10, 14, 18-22 | Four states on every page, toasts. |
| 3 Forms, settings, auth | 15-17, 23-25, 27-30, 8 | Dialogs, validation, provider button, identity. |
| 4 Today layout | 11-13 | The user decides the look; before/after shots to the user. |
| later | 6, 26, 31, 32 | 6 optional; 26 needs a version decision; 31-32 wait for kit gaps. |

## Risks

- **User decision needed (look):** items 11-13 change what Today looks like (fewer badges, maybe a progress or stat row, maybe icon buttons). CLAUDE.md rule 8: visual choices are the user's, so show shots next to the kit demo first. CLAUDE.md also says "TODO adopts the kit only when the user says so" (DECISIONS 2026-12-10): this report is a pre-report; do not start without his yes.
- **CSP (item 5)** could break Google sign-in or Capacitor's WebView (the Capacitor bridge injects scripts); test in the emulator (`scripts/android-test.sh`) and on the phone, not just in Firefox.
- **Nav change (item 7)** changes where Map and Settings live on phone; the user may prefer another order (the Map inbox badge matters to him). Ask.
- **Identity slots (item 8)** need `/api/me` to return name/email; today it is only used as a signed-in check (`app.js:424`). That is a backend change; the app's rule says only adopt wiring, so ask first.
- **Version (item 26)**: `VERSION` and `public/version.json` are `0.0.0`; "live version equals tag" is a CLAUDE.md rule, so deciding the first version is the user's.
- **Widget and native screens depend on kit requests K4/K5** and on the Compose twin being current; those two items can slip without blocking the web work.
- **Strict states can hide real bugs**: today a failed fetch leaves the page blank; with states it shows an error. The existing ui-check (58 checks) should keep passing; add one stubbed-500 check per page.
- **Not checked:** the deployed dev site (behind a password gate, not public); the Android emulator; the widget on a device; the connector (`/mcp`) and Claude-side behaviour; keyboard and screen-reader use of the app; `kit-adoption.py` (not present yet); Safari and WebKit. Screenshots were Firefox only. I did not open the PT translations (the app is English only; `kit` answers say `en,pt` but no PT strings exist in `public/`: if the user wants PT, that is another change, not counted here).
