# rato: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: Rato is the heaviest kit user of the six (26 distinct parts, a four-tab popup, settings with switches and groups, a confirm dialog, progress bars, stat tiles, an in-page overlay). Its own CSS is 50 lines and mostly game content (item tiles, stage canvas). The gaps are the missing behaviour layer (no `bv.js`, so tabs, dialogs and groups are hand-wired in TypeScript), an own toast in the in-page overlay, 10 hand-written formatters, inline `style=` strings in TS, raw palette in three CSS rules, and a stale kit copy that was hand-cut.
Effort: **M** (14 small tasks in 2 PRs; about half a day to a day). WXT/TypeScript with a `h()` DOM helper means most items are small edits in `src/popup/*.ts`.

## Today

Scanner (`kit-adoption.py`, run 2026-12-11):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 26 | 12 | 3 | 2 | 2 | 11 | 0 | 1 | 4 |

`kit-audit`: 0 overrides / 0 important / 0 inline / 0 colours / 8 hand-built by name (`.panel` 2, `.rt-tile` 5, `.rt-tabs` 1: app parts, not duplicates). `app-conventions.py` in place: 1029 problems, 16 non-vendor: `e2e/fixtures.ts:11-23` (13, test fixture strings with `style=`), `src/popup/gallery-tab.ts:93` (a `setAttribute('style', ...)` with `color-mix` and `drop-shadow`), `src/engine/fx.ts:340` (the scanner reads a code comment that mentions `<img>` as an image without alt: a false positive), and `installed/` (a stale unpacked 0.6.1 build, not skipped by the scanner). Own CSS: `entrypoints/popup/style.css` 49 lines; raw palette `--bv-orange`/`--bv-blue` at `style.css:29` and `:49`; px sizes (`.rt-sub` 10.5px at `:42`, `.rt-cardbox` 12px at `:49`, 24px emoji at `:23`, overlay 14/12/22px in `src/engine/ui.ts:11-20`).

Loading: `import '../../vendor/bv/bv.css'` in `entrypoints/popup/main.ts:14` (bundled by Vite), `bv-tokens.css?inline` re-rooted on `:host` for the in-page overlay (`src/engine/ui.ts:3-6`). No `bv.js` anywhere. `bv-sync.sh:8` deletes `bv.js`, scoped and flags; no `bv.version`. `scripts/test.sh` = strings, tsc, eslint, shellcheck, vitest, e2e; no kit checks. Popup source is TypeScript building DOM with `h()` (`src/popup/dom.ts`), so scanner class counts for it come from `h('..', {class: '...'})` strings.

Kit parts used (26): `bv-popup`, `bv-page-head` (+ title, sub, text), `bv-avatar`, `bv-badge`, `bv-progress` (+ `--sm`), `bv-tabs`/`bv-tab`/`bv-tabpanel`, `bv-banner--page`, `bv-group` (+ `--fill`), `bv-stat`, `bv-card` (+ `--interactive`), `bv-list` (+ item, main, sub), `bv-section-title`, `bv-setting`/`bv-settings`, `bv-switch`, `bv-dialog`, `bv-btn` (many variants), `bv-empty`, `bv-footer`, `bv-split`, `bv-stack`, `bv-cluster`, `bv-num`, `bv-muted`, `data-bv-tip`.

Screens looked at (400 x 580 popup, light and dark; Stats, Gallery with hover tip, Goals, Settings, Calibrate, Reset dialog; `chrome.storage` stubbed with a seeded profile, from the built `.output/chrome-mv3` 0.7.0): `~/.cache/review/adoption/rato/`. It reads as one product with the kit: tab bar, tiles, bars, switches, dialog with orange head and a danger button all render in both themes. Visible issues: the update banner is a full-width blue strip with an underlined link and no dismiss; the tab bar is inset (`.rt-tabs`) while the banner is edge to edge so the two do not line up; locked tiles use a dashed outline with `???` (good); the in-page overlay was not rendered (needs a real page).

## Weaknesses and bad usage

1. **No `bv.js`, so behaviour is hand-written.** Tabs are a `bv-tabs` `role="tablist"` with `onclick` re-render (`entrypoints/popup/main.ts:72`): no arrow-key navigation, no roving tabindex, no `bv:select`. Segmented groups (`src/popup/stats-tab.ts:15-16`, `settings-tab.ts:17`, `gallery-tab.ts:83`) set `aria-pressed` by re-rendering instead of `data-bv-single`. The reset dialog calls `dlg.showModal()` (`settings-tab.ts:45`) with an `onclick` on a confirm button that also posts a message (`:44`), instead of `commandfor` and `bv:close`. Consistency and keyboard behaviour.
2. **Own toast in the in-page overlay.** `src/engine/ui.ts:11-17,60-80` has its own `.toast` CSS (px fonts 14/12/22, `animation`, left 8 px edge, `box-shadow`) and `Overlay.toast()`. Scanner "own toast". It copies the kit's alert look through tokens but drifts (no `bv:dismiss`, no kit motion token, no reduced-motion parity other than a manual media query). Same need as RedirectBlocker; needs a kit part first (K1).
3. **Inline `style=` built in TypeScript** at `stats-tab.ts:46` (bar heights as `style="height:N%"`), `gallery-tab.ts:85` and `:96` (`--r:` colours), `gallery-tab.ts:93` (`setAttribute('style', color-mix(...) drop-shadow(...))`), `settings-tab.ts:29` (`style="width:..;height:.."` on the calibration box). Under a strict CSP these fail; today the extension CSP allows them, but the kit says `data-value`/custom properties through the CSSOM. The 14-day bars are a chart: the kit has `bv-chart` (K2).
4. **Hand-written number and date formatting** (scanner: 10 hits): `src/format.ts:4-9`, `stats-tab.ts:11,23,29,53`, `goals-tab.ts:7,18`, `main.ts:58`. Kit `bvFormat` covers compact numbers, percent, relative time in en/pt; but the strings are PT/EN with the app's own `i18n/strings.csv`, so replacing them also changes where locale logic lives. Judgement call, not a defect.
5. **Raw palette in app CSS** (`style.css:29` `--bv-orange` mixed into the stage gradient; `:49` `--bv-blue`/`--bv-orange` gradient on the calibration card). Kit tiers say semantic tokens only (`--bv-accent`, status tokens, chart tokens); a gradient between blue and orange is content (a "bank card"), so use `--bv-chart-*` or `bv-conventions-ok` with a reason.
6. **Literal colours in TS** that the scanner does not see: `LOGO` SVG with `#1d1a16` and other hex (`main.ts:25`), `'#ff6bd6'` for rainbow (`gallery-tab.ts:60`), emoji as UI (`rt-cmp-e` comparison emoji from the catalogue, `stats-tab.ts:28`; `ui.ts` toast icons are emoji text). Content, but the logo should come from the vendored icon asset, not a string.
7. **px sizes and fonts** in app CSS (`style.css:23` 24px, `:42` 10.5px, `:49` 12px) and in the overlay (`ui.ts:11-20`: 14/12/22 px). Below the kit's smallest size (`--bv-text-sm`); 10.5px text is hard to read at 400 px.
8. **Update banner** (`main.ts:73`): a blue `bv-banner--page` with a bare link, not dismissible, shows on every popup open until the update is installed; the kit pattern is a dismissible banner with an action button and `bv:dismiss`. It also sits between the header and the tabs with different insets (seen).
9. **No states.** Popup reads `chrome.storage.local` once and renders (`main.ts:35-44`); if the background is stale or storage empty it shows zeros, no empty state ("Nothing yet: use your mouse a bit") for the Stats tab except a `bv-empty` paragraph in two places (`stats-tab.ts:30,55`). Catalogue/version fetch results (`background.ts:48`) have no visible loading/error: the update banner is the only signal. Honest-data cue missing: `Today`/`All time` has no "as of" (`bv-source`).
10. **Dialog built by `h()` for each render** (scanner: 39 lines, `settings-tab.ts:22-60`): the dialog is recreated on every render and never removed, and its confirm handler runs from a `click` on the button. Static markup in `index.html` plus `commandfor` would be shorter and has Esc/backdrop for free (`bv.js`).
11. **Kit copy unstamped, hand-cut** (`scripts/bv-sync.sh:8`): `bv.js`, scoped and flags deleted, tokens kept for the overlay; `bv.version` would list files that are missing, so the conventions test cannot be turned on as is.
12. **Kit checks not wired** (`scripts/test.sh` has eslint/tsc but neither kit check), and the scanner finds `e2e/fixtures.ts` and `installed/` as problems.
13. **Stale `installed/`** (0.6.1) lives in the repo tree; it is ignored by git but not by the scanner.
14. **Scanner false positive** at `src/engine/fx.ts:340`: the match is a comment (`// not an <img>: page CSP...`); no real image lacks alt. Report to the scanner owner; nothing to change in the app.

## Kit gaps

- **K1. In-page toast/overlay recipe** (a kit toast that runs in a shadow root with `:host` tokens, font and colour-scheme set). Seen in RedirectBlocker (`content.js:63-105`) and here (`ui.ts`). Done when the kit ships it with a demo on a foreign page (see RedirectBlocker K1).
- **K2. Bar chart from a plain array with no table** (14 daily bars, one highlighted): `bv-chart` is a table-first part with a "view as table" toggle, which is heavy for a 400 px popup tile. Kit today: `figure.bv-chart[data-type=bar]`. Done when a compact `data-type="bars"` (or `bv-spark` with `data-highlight`) fits in 380 x 56 px and sets heights without `style=`. Ask first: the existing chart may already do it; I did not test it at this size.
- **K3. Tab bar behaviour for frameworks that re-render** (keyboard arrows without `bv.js` owning state): document how to use `bv.js` tabs when the app re-renders the panel (`bv:select` plus app render), or add `data-bv-tabs="controlled"`. Done when the README shows the pattern and an example keeps focus after `rerender()`.
- **K4. Calibrated/colour gradient token for "content" art** (the card box): not a kit part; keep in the app with `bv-conventions-ok`.
- **K5. Conventions ignore list** (for `e2e/`, `installed/`, test fixtures) and **K6. partial vendoring** (see RedirectBlocker report).
- **K7. A popup template** with tabs + banner + progress header at 400 px, light and dark.

## Changes needed

### A. Foundation (PR 1)

1. **Re-vendor** with `vendor.sh` (keep `bv.js` and tokens; stop deleting files); update `scripts/bv-sync.sh` and the WXT imports. Done when `vendor/bv/bv.version` exists, `kit-audit.py` says "current", `scripts/build.sh` still builds, and the Chrome and Firefox zips are the same size class as before (note the size change in the PR).
2. **Wire the conventions test** into `scripts/test.sh` and exclude `e2e/`, `installed/`, `test-results/` (K5, or run it on `src entrypoints` only). Done when it prints `ok` and fails if a `style=` is added in `src/popup`.
3. **Remove `installed/` from the scan** by deleting the stale folder (git ignores it) or moving it outside the repo. Done when the scanner no longer lists it. (The user installs from it into Brave; ask first.)
4. **Scanner alt hit** at `src/engine/fx.ts:340` is a comment: reword the comment (drop the literal `<img>`) so the scanner is clean. Done when the alt count is 0.

### B. Popup behaviour (PR 1)

5. **Load `bv.js` in the popup** (import `vendor/bv/bv.mjs` in `main.ts`) and use its tabs: keep the `render()` flow but let `bv:select` set the tab. Done when arrow keys move between tabs, the shot looks the same and the e2e popup test passes.
6. **Segmented groups with `data-bv-single`** (stats scope, gallery kinds, settings intensity/language): drop the manual `aria-pressed` toggling where the group state is only used for display; keep the saved value through `bv:select`. Done when each group changes value by click and keyboard and the saved setting is correct.
7. **Reset dialog as static markup with `commandfor` and `bv:close`** (`returnValue === 'ok'` sends the reset message); delete the `h('dialog', ...)` block in `settings-tab.ts`. Done when Reset opens the dialog, Cancel does nothing, "Yes - erase" resets, Esc cancels, and the dialog does not accumulate across renders.
8. **Dismissible update banner:** `bv-banner--page` with a dismiss (`bv:dismiss` stores the dismissed version) and align it with the tab inset. Done when the banner can be closed and stays closed until the next version.

### C. Styling and conventions (PR 2)

9. **Remove inline `style=` from TS:** bars via the kit chart (K2) or a `data-value`-style custom property set with `style.setProperty`; `--r` through a class per rarity (`.rt-r-common` ...) using chart/status tokens; the calibration box through `style.setProperty('--w', ...)` and `width: var(--w)` in CSS. Done when `app-conventions.py` reports no inline problems in `src/popup` and the popup shots are unchanged.
10. **Replace raw palette** in `style.css:29,49` with semantic/chart tokens, or mark the card gradient `bv-conventions-ok` with a one-line reason. Done when scanner section 5 shows 0.
11. **Raise the 10.5 px and 12 px texts** to `var(--bv-text-sm)`/`--bv-text-xs` (check names), allow the `.rt-sub` two-line clamp to grow. Done when no px font size is left in `style.css` and the Gallery tiles still fit three per row at 400 px.
12. **Overlay toast on the kit recipe** once K1 ships; until then replace the px sizes in `ui.ts` with `--bv-text-*` tokens only. Done when `ui.ts` has no px font sizes and a toast in the e2e shot looks the same.

### D. States (PR 2)

13. **Empty state for Stats** ("No clicks yet: move your mouse and click on a page") using `data-bv-state="empty"` with `data-empty-*` instead of the plain `bv-empty` paragraphs, and `bv-source` on Today/All time ("Updated every 2 s"). Done when a fresh profile shows the empty panel and the seeded profile does not (both shots).
14. **Visible failure when the daily catalogue/version fetch fails** is not needed for the user (it is allowed to 404 per the README); skip unless the user wants a "last checked" line in Settings. Done when the owner says yes or no (question, not work).

## Risks

- Loading `bv.js` adds JS to a popup that has run without it; check it does not rebind tabs while `render()` replaces the DOM (the kit says it wires new markup with a `MutationObserver`, so tabs should survive; test it).
- The extension has perf and "never in the way" rules (CLAUDE.md): none of these changes touch the content script or the canvas loop except item 12.
- User decisions: item 8 (dismiss behaviour), item 3 (the `installed/` folder is how the user loads it into Brave).
- Not checked: the in-page overlay (toast, orb, combo) and the content script on a real page, Firefox build, the PT strings (popup shots are English because the stub language is `auto` with an English test browser), real browser popup scrolling at 580 px, screen-reader use, the e2e suite. The popup HTML came from the existing `.output/chrome-mv3` 0.7.0 build (matches HEAD), with `chrome.*` stubbed.
