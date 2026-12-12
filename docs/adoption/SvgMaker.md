# SvgMaker: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: A dense one-file editor (663 lines, all JS and a 50-line `<style>` inline) that already looks right on desktop and uses the kit for toolbar, buttons, list, dialog, tooltips, theme toggle and toasts. The weak spots are the phone layout (the layers drawer covers its own close button, the header wraps, the toolbar is cut off), 20 inputs without labels, about 50 convention hits (inline `style=` inside SVG and template strings, 9 restyled kit classes), and hand-built pieces the kit now has (sheet, empty/states, validation).
Effort: **M** (15 small tasks in 3 PRs; about one day for one Sonnet worker). The canvas, dots and layers logic are untouched.

## Today

Scanner (`kit-adoption.py`, run 2026-12-11; it also scans `index-v1.html`, which CLAUDE.md says must not be touched):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 8 | 32 | 0 | 49 | 11 | 1 | 2 | 21 | 10 |

Of the 49 conventions problems, `index.html` has 9 overrides, 2 literal-colour rules that are document content (`#paper` `#fff`, `#sizes .light/.dark`), `style=` in the sprite (`index.html:77`, `:106`) and in JS template strings (`:270`, `:292-298`, `:317-318`, `:346`) and 1 `<img>` without alt (`:383`); the rest (about 30) is `index-v1.html`, which is kept on purpose. `kit-audit`: 9 overrides, 10 colours (8 in `index-v1.html`), 2 hand-built (`index-v1.html`). `app-conventions.py` in place: 303 problems; vendored-copy noise included.

Loading: `vendor/bv/bv.css` + `bv.js` (`index.html:12-13`), PWA with `sw.js` caching the vendored files by name; `bv-sync.sh:7` deletes tokens and scoped; no `bv.version`. `scripts/check.sh` = `qa.sh` + `scripts/test.sh` (Playwright smoke: draw, export, save/load, import, undo, circle, PNG). No kit checks; biome does not see inline JS. No CSP.

Kit parts used: `bv-header` (`__logo`, `__spacer`), `bv-toolbar` (`__group`), `bv-btn` (`--icon`, `--sm`, `--ghost`, `--primary`; 35 uses), `bv-list`, `bv-check`, `bv-dialog` (+ parts), `bv-group` with `data-bv-single`, `data-bv-tip` (14), `data-bv-theme-toggle`, toasts via `bvToast`.

Screens looked at (desktop 1440 x 900 and phone 390 x 844, light and dark; rename dialog; new-drawing confirm; phone layers panel; tooltip): `~/.cache/review/adoption/SvgMaker/`. Desktop: clean and consistent in both themes, the Rename dialog is the kit dialog. Phone: the header text wraps to three lines ("by Bona Vulpes . v0.2.0"), the Compare/View toolbar group is clipped at the right edge ("COMP"), and when the layers panel is open the drawer covers the toggle button that closes it.

## Weaknesses and bad usage

1. **Phone drawer cannot be closed from where it was opened.** `index.html:70-72` shows `aside` as `position: fixed; right: 0; width: min(320px, 92vw)` with `z-index: 20`, and `#bPanel` (`:121`, toggled at `:657`) sits at the top right of the header, which the drawer covers at 390 px. There is no scrim, no close button, no Escape, no focus trap. Seen in `phone-light-panel.png`. The kit's `bv-sheet` is exactly this part (bottom sheet on phones, side panel on wide screens, backdrop click, Esc, focus).
2. **20 inputs without a label.** The property rows are `<div class="prop"><span>Fill</span><input ...>` (`index.html:177-190`) so Name, Fill, Outline, Width, Size (x2), Layer, Layer clip, PNG size, the colour inputs and the `At` select have no programmatic label (scanner section 10). The checkboxes inside `bv-check` are fine. a11y.
3. **`style=` and inline handlers' cousins everywhere.** SVG sprite `style="position:absolute"` (`:77`), `style="fill:var(--bv-accent)"` in the fox symbol (`:106`), and `style="..."` strings generated in JS for stroke colours, swatches and pointer-events (`:270`, `:292-298`, `:317-318`, `:346`); plus about 25 `el.style.*` writes (`:278-281`, `:355`, `:377-395`). The CSSOM writes are fine under a strict CSP; the markup `style=` is not. Blocks `style-src 'self'`.
4. **9 kit classes restyled in the page `<style>`** (scanner "overrides"): `header.bv-header, #bar, footer` (`:18`, `:65`), `#tools .bv-btn` (`:25`, sets `--_h`, a kit-private variable), `.bv-list` (`:39`), `aside .bv-check` (`:41`), `.bv-list__item` (`:42`, `:43`), `.bv-list__main` (`:44`), `.bv-btn svg` (`:59`). This is the "apps never restyle `.bv-*`" rule broken in 9 places; some are real kit gaps (dense list rows, 44 px tool buttons, ellipsis on list text), some are layout that can move to `bv-stack`/`bv-split` or a wrapper class.
5. **Hand-built drawer and tool/props layout** (`index.html:15-72`, 50 lines of grid CSS) instead of the kit shell: a 3-column body grid with `#tools`, `#stage`, `aside`, a `#bar` toolbar that scrolls sideways on phone with no cue (`:66`), and a footer status line (`:57`). `kit-adoption` "own bar/shell" (2). The kit has `bv-app` (sidebar, top bar, bottom bar) and `bv-split`; an editor workspace is a gap (K1).
6. **`ask()` rebuilds a dialog from strings each time** (`index.html:229-241`): `innerHTML` with fields, a promise around `close`, no `data-bv-validate`, no `required`. It works and uses `bv-dialog`, but the input labels, escaping (`esc`) and focus are hand-wired, and there is no way to show a validation message for an empty layer name.
7. **Own empty and error states.** `renderLayers/renderShapes` leave an empty `<ul>` when there are no shapes; load failures from JSON/SVG import go to a toast. A bad project file has no `bv-error-text`/error state in the open flow. Four-states rule (small here: no data fetch, so empty + error only).
8. **Selected-item highlight and row actions hand-built** (`:329-348`): `bv-list__item` rows built with `createElement` plus `innerHTML` strings; `aria-current` for selection (fine), `d.onclick` on the row instead of a button or link as `bv-list__main`, so rows are not keyboard-reachable. The row buttons (eye, lock) are real buttons.
9. **Fixed px in the page CSS and JS-driven tooltips only partly kit.** The tool column buttons use `title=` (about 10 uses, `:150-154` tools and `:169-175` panel buttons), not the kit tooltip, so the long hints ("Move (V): drag dots...") show as slow browser tooltips and not at all on touch. The toolbar uses `data-bv-tip` (14). Inconsistent.
10. **Phone header wraps** (`:116-118`): the version line is a `span.bv-muted` in the header flex row; at 390 px it breaks into three lines and pushes the undo/redo group. Seen in the shot.
11. **Theme-colour meta is fixed** (`<meta name="theme-color" content="#17171a">`, `:8`): a literal colour in markup that is dark even in light mode (the scanner does not look at meta). Minor consistency.
12. **Kit copy unstamped, partly deleted** (`scripts/bv-sync.sh:7`), and `sw.js:2` lists the vendored files by name, so a re-vendor that adds or renames a file silently leaves it out of the offline cache. Version of cache is bumped by hand (`sw.js:1`).
13. **Scanner noise from `index-v1.html`** (49 problems, about 30 of them in the old file the user wants kept). The conventions test cannot skip a file (K3).
14. **Kit checks not wired**; the existing smoke test does not run at phone width at all.
15. **`<img>` without alt** in the generated size previews (`index.html:383`) and a `<select>` and range in the toolbar that rely on `aria-label` only in part (`:136`, `:143` have a wrapping label, fine).

## Kit gaps

- **K1. Editor workspace shell** (tool rail + canvas + inspector + status bar, collapsing to a sheet on phone). Kit today: `bv-app` is a navigation shell, not a tool shell; `bv-sheet` exists for the drawer. Done when `templates.html` has an "editor" template with the three regions, a phone inspector sheet and a status line, tested at 390 and 1440.
- **K2. Compact list rows** (dense `bv-list` variant, row with leading icon buttons and trailing small text, ellipsis on the main text, selected row). Seen here (`:39-44`) and in todo-v2 (K3 there). Done when the list component page has a dense example at 300 px wide.
- **K3. Conventions ignore list**, and **K4. partial vendoring** (see RedirectBlocker report): needed here for `index-v1.html` and for the `rm` in `bv-sync.sh`.
- **K5. Property row** (label + control on one line, 64 px label column, units): a `bv-prop` / `bv-form-row` that labels the control. Done when the form component page shows label+number+unit rows and the scanner counts the label.
- **K6. Large-icon tool button** (44 px square icon button): `--_h` is private; a `bv-btn--lg` icon size or token. Done when `#tools .bv-btn` can be removed.
- **K7. Tooltips on touch** (long-press or tap on `data-bv-tip`) are not documented; ask before relying on them for tool hints.

## Changes needed

### A. Foundation (PR 1)

1. **Re-vendor** with `vendor.sh`; remove the `rm` in `scripts/bv-sync.sh`; add the vendored file list to `sw.js` from the copy, bump the cache name. Done when `kit-audit.py` says "current" and the offline cache includes every file `index.html` loads.
2. **Wire `app-conventions.py`** into `scripts/check.sh` and exclude `index-v1.html` (K3, or run it on `index.html` only through a small copy step). Done when it prints `ok` for `index.html` and fails when a `style=` is added.
3. **Remove the sprite and fox `style=`** (`:77` use `class="bv-sr-only"`; `:106` use `fill` presentation attributes or a class in the page CSS). Done when `:77` and `:106` have no `style=`.
4. **Replace `style=` in JS template strings** with presentation attributes (`stroke="var(--bv-accent)"` works as an SVG attribute) or classes, and `pointer-events` with an attribute; keep CSSOM writes. Done when `index.html` has no `style=` text (grep) and the smoke test still passes.
5. **Add `alt`** to the size preview image (`:383`). Done when the scanner's alt count is 0.

### B. Labels and a11y (PR 2)

6. **Label every input:** turn `.prop > span` into `<label for=...>` (or wrap), labelling the two Size inputs "Width"/"Height". Done when scanner section 10 shows 0 inputs without a label and the layout looks the same.
7. **Use the kit tooltip for tool hints** (`data-bv-tip` replacing `title` on `#tools` and panel buttons, keep `aria-label`). Done when hovering a tool shows the kit tip and no `title=` remains on buttons.
8. **Make rows reachable by keyboard:** layer and shape rows use a `button` as `bv-list__main` (kit allows it) with `aria-current` for selection; Enter selects; double-click rename stays and also gets a rename icon button. Done when Tab reaches each row and a Playwright key test selects a shape.
9. **Error and empty text:** "No shapes in this layer" with `bv-empty` and a visible `bv-error-text`/toast message for an unreadable project or SVG (already a toast: keep) plus the filename. Done when importing a broken file shows a message naming the file and an empty layer shows the empty text.

### C. Layout and phone (PR 3)

10. **Replace the hand-built drawer with `bv-sheet`** (`<dialog class="bv-sheet">`, trigger `commandfor`/`command="show-modal"`), moving `aside` content into it on phone and keeping the right column on desktop (needs K1 or a duplicate render; the least-bad option is to move the one `aside` node into the dialog below 760 px). Done when at 390 px the panel opens, closes with backdrop, Esc and a close button, focus returns to the toggle, and desktop is unchanged.
11. **Fix the phone header and toolbar:** move the version into the footer or About, keep icon-only actions in the header; add the kit's overflow handling or split the toolbar into two rows. Done when at 390 px the header is one line and every toolbar group is reachable without hidden clipping.
12. **Remove or replace the 9 overrides** one by one: use `bv-split`/`bv-stack` wrappers for layout; for the kit-private `--_h` and the list tweaks file the kit requests (K2, K6) and leave `// kit: #<task>`. Done when `kit-audit.py` says 0 overrides (or only requests listed).
13. **`bv-dialog` for `ask()` with static markup and `data-bv-validate`**: one `<dialog>` per prompt type (confirm; rename with two fields), `required` on the layer name. Done when an empty name shows the kit's message and the smoke test still passes.
14. **Phone smoke test:** run `scripts/test.mjs` at 390 px too (draw with touch events, open/close the sheet). Done when the test runs both viewports in `scripts/test.sh`.
15. **`theme-color` per scheme** (two `<meta>` with `media`). Done when the meta follows light and dark.

## Risks

- Item 10 changes the phone UI the user may have tuned; show before/after shots at 390 (light and dark) before merging. The desktop layout is working and the user's note says "equal not similar": do not touch the desktop look.
- The canvas pointer handling (`:417-490`) uses `touch-action`/pointer events; moving `aside` into a dialog must not change stage sizing (`fit()` at `:419`).
- The service worker caches by name; re-vendoring without item 1 can leave users on an old CSS while `index.html` is new.
- Not checked: touch drawing on a real phone, pinch zoom, undo/redo through the UI at phone width, file open/save dialogs, PNG export quality, PWA install, screen-reader use. Phone shots are Chromium at 390 px, not a device. I did not open `index-v1.html`.
