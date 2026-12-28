---
name: build-a-kit-screen
description: Use when building or changing a screen (page, view, form, list, dashboard, settings) in a Bona Vulpes web app, to do it with the UI Kit and pass its checks first time.
---

# Build a screen with the Bona Vulpes UI Kit

`UI=~/personal/ui` below. Read the app's `CLAUDE.md` first. Web apps only (Android: the Compose kit, `$UI/README.md`).
What the screen shows and does is the owner's decision: build what the task says; a missing decision means stop and ask.
Never for FightGrid.

## 1. Has the app got the kit?
Find `bv.version` (`git ls-files | grep bv.version`).
- No, and the app already has screens of its own: stop, adopt first (`$UI/site/adopt.html`).
- No, and it is a new app: step 3 brings the kit in.
- Yes: keep the version it has (updating the kit is a task of its own).

## 2. Pick the closest template
Look in `$UI/site/templates/` (each is `<name>.html` + `<name>.js`; live: ui.bonavulpes.com/page-templates.html).
- records with search or sort: `table` · one record: `detail` · input: `form` · overview numbers: `dashboard`
- settings: `form`, grouped as in the Settings section of `$UI/site/templates.html` (title before the group, not in it) · columns of cards: `board` · dense to-do style: `tasks` · navigation only: `shell` · every state side by side: `states`
- other screens (sign in, settings, chat, 404...): sections of `$UI/site/templates.html`
- nothing fits: compose layout parts (`$UI/site/layouts.html`) and file a kit request (`$UI/docs/KIT-REQUESTS.md`).

## 3. Bring it in
App without this page's kit files yet (`<dir>` = the folder the app serves, `site/` or `public/`):
    $UI/scripts/vendor.sh --template <name> <dir>
It writes the kit, fonts, `<name>.html`, `<name>.js` and `bv-mock.js` (demo data). App with the kit: copy the markup from
`$UI/site/templates/<name>.html` by hand, pointing `../v1/` at the app's copy and dropping `?v=...`.
Then make it yours:
- a new static app must have `<dir>/index.html`: make your page that file and delete the placeholder's `app.js`
- rename to your page (file names, `<script src>`), set `<title>` and a new `<meta name="description">`
- nav: keep only entries that lead to real pages of this app; drop the demo brand, user, "Demo" tag and buttons that do nothing
  (theme and menu buttons work: keep them). Brand = the app's name from its README; pick a nav icon that fits, from the template's symbols
- drop `bv-mock.js`, every `window.bvMock` call and every `data-i18n*` attribute; texts come from the app's i18n if it has one
  (`i18n/strings.csv`, see its CLAUDE.md), else write them in the page. Delete `bv-mock.js`.
- the data then comes from the app's own API; with none yet, a JSON file in `<dir>` read with `fetch`, so that empty and error are real
- keep the `<symbol>` icons you use, delete the rest; the favicon is the demo fox: use the app's own if it has one, else keep it and say so
- keep only the features the task asks for (row selection, bulk bar, pager, sort, header buttons are attributes or
  elements you delete)
- a new kit app's placeholder `style.css` has literal colours: delete those two declarations
  (nothing left in it: delete the file and its link)
- the kit's `bv.js` stays in `<head>`, not deferred; `bv-data.js` is needed for tables, states and formats,
  right after it with `defer blocking="render"` (the page does not jump)

## 4. Rules (the audit enforces most)
- A table gets `bv-table--stack` and a `data-label` on every cell, or it scrolls sideways on phones.
- Kit classes only; read the part's page in `$UI/site/components/` (`index.html` lists them) before writing markup.
- No CSS on `.bv-*`, no `style=`, no `on...=`, no `!important`, no literal colours. App CSS uses tokens (`$UI/site/tokens.html`) and its own class names.
- Never edit the vendored files. No hand-made modal, toast, empty state, tabs, menu or spinner: the kit has them.
- App colours: only theme tokens (`$UI/site/theming.html`). Light and dark come free; do not add your own.
- Layout: `bv-stack`, `bv-cluster`, `bv-grid`, `bv-split`. Dialogs are `<dialog>` opened with `commandfor` and `command`.
- One `<h1>` per page, `alt` on every image, `aria-label` on icon-only buttons. PT is European Portuguese.
- Label demo and generated content (`bv-tag--demo`, `bv-tag--ai`) and show where data comes from and how old it is (`bv-source`).
- Build DOM with `textContent` (the template's `m.esc` goes away with the demo data; the kit has no replacement).

## 5. States (every area that loads data; details `$UI/site/components/state.html`, `$UI/site/states.html`)
Put `data-bv-state="loading|empty|error|noaccess|readonly"` on the area's container; remove it when content is in.
- texts: `data-empty-title|text|action`, `data-error-title|text`; events: `bv:action` (empty button), `bv:retry` (error; your handler
  sets `data-bv-state="loading"` again before it loads). The error state adds a "Reference" code by itself
- markup inserted by script: call `window.bvWire()` after it
- list with search: `.bv-datatable` with `data-filter data-filter-label data-none-label` around the table (`$UI/site/data.html`);
  a search with no match is `data-none-label`; the empty state is for no records at all
- forms: `data-bv-validate novalidate` on `<form>` gives field errors; see `$UI/site/forms.html` and `templates/form.js`
  (your submit handler returns at once when `e.defaultPrevented`: the kit stopped it). A form that loads its values has
  `data-bv-state` on the box around it, and is filled before the attribute is removed
- save that failed: keep what was typed, show `bv-alert bv-alert--danger` (`role="alert"`) or `bvToast(text, {type: "danger"})`
  (`$UI/site/components/alert.html`)

## 6. Done list (all from the app's folder; fix causes, never silence a check)
1. `python3 -I $UI/scripts/kit-audit.py .` shows 0 in every count but "vendored copies" (it always exits 0).
2. `python3 -I <dir>/app-conventions.py .` if that file is there.
3. Copy `responsive-extra.mjs` (beside this file) to `scripts/` and edit `SCREENS`. In `responsive.conf` in the app root
   (create it or add your page), then `~/personal/scripts/heavy.sh scripts/responsive-check.sh`:

       dir site
       page books.html
4. Open the pictures in the folder it names (phone, desktop, light and dark; the empty, error, retried and clicked ones too) and look:
   layout, both themes, nothing cut off.
5. The script clicks every button and presses "Try again", but types nothing: add the typing the screen needs (search, a failed
   save) where its last comment says so.
6. `scripts/check.sh` ends with exit 0 (`~/personal/scripts/heavy.sh scripts/check.sh`).

Report: template used, what each check printed, picture paths, and what you did not try.
