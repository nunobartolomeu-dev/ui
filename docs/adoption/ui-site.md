# ui-site (the kit's own demo site, `~/personal/ui/site/`, ui.bonavulpes.com): kit adoption report (2026-12-12, kit 1.0.0-alpha)

Summary: the demo site already uses every kit part (113 of 113) and all its pages render cleanly in all four modes, but it does not follow the rules it teaches: 6 pages each carry a pasted `<style>` block (the same `.doc-*` rules 4 to 6 times), 80 `style=` attributes, 8 `on*=` handlers, 5 inline `<script>` blocks, one stale page with Google Fonts and non-kit fonts, and no CSP on the site itself (only on `/csp/`). The worst part is that the sprite markup the kit hands to apps (`<svg style="position:absolute">`, `fill` in `style=`) is the same markup that todo-v2, sumoduel and others copied and now fail on.
Effort: **M** (26 small tasks in 3 PR chunks, about one long Sonnet day). Mostly mechanical: one shared demo stylesheet, class names instead of `style=`, scripts moved to files, then a CSP. Four real kit gaps (K1 to K4) and one decision for the user (delete or keep `fonts.html`).

## Today

Scanner (`python3 -I scripts/kit-adoption.py site`, kit 1.0.0-alpha, run 2026-12-12; baseline in `tests/adoption-baseline.json` is exactly these numbers, so the ratchet only stops it getting worse):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 15 | 113 | 39 | 12 | 108 | 1 | 14 | 0 | 5 | 90 |

`app-conventions.py` is not run on `site/` at all (only the ratchet runs, `scripts/check-local.sh`), so "0 style=" is not a rule here yet. The scanner's "screens 15" counts only top level pages; there are 37 HTML files (8 top level pages, `csp/index.html`, 7 in `templates/`, 21 in `components/`), all looked at.

How the 90 gaps and 108 conventions hits split (my tally from the scanner JSON plus greps; "line" = lines with the attribute, so the counts match the scanner):

| Hits | What | Verdict |
|---|---|---|
| 22 | `style=` on SVG: the sprite wrapper (`position:absolute`, 4 pages: `index.html:62`, `layouts.html:75`, `shell.html:14`, `templates.html:46`) and the fox symbol `style="fill:var(--bv-accent)"` in the sprite of 13 pages | **Real, and the worst kind**: apps copy it (see todo-v2 weakness 5). Fix once in the sprite. |
| 5 | `fonts.html` (whole page: Google Fonts, own `.wrap`, `<h1 style>`) | Stale page, decision for the user |
| about 14 | tuning a kit layout primitive with a custom property on the element: `--bv-min` (`index.html:235,256,270,554,564,598`), `--bv-gap` (`index.html:247`, `shell.html:58,87,96`), `--bv-grid-min`/`--bv-aside`/`--bv-switch-at` (`layouts.html:155,156`, `shell.html:65,71`), `--bv-slide` (`index.html:537`) | **Kit gap K1**: the kit's own layout API needs `style=`, which a strict CSP blocks. Demo-only meanwhile. |
| about 12 | demo furniture: `resize`/`max-inline-size` containers (`layouts.html:153,168,177`), fixed widths (`index.html:605,613`), `padding:1rem` on demo `bv-surface` boxes (`index.html:598`, `layouts.html:154-156`) | **Legit demo-only**, but must be classes in the demo stylesheet |
| 3 | decorative demo content: striped card media (`index.html:277`), sunken media (`:606`), popup width/outline (`:626`) | Legit demo-only (classes) |
| 1 (JS-built) | token swatch `<i style="--c:var(--bv-${k})">` (`index.html:694`) | **Legit demo-only** (a swatch shows a token); one class per token instead of `style=` |
| about 12 | real kit-part violations: `<summary style=...>` hand-styling a disclosure (`index.html:164`), 4 `justify-self:start` badges (`:102,271,272`), `rotate:180deg` chevron (`templates.html:212`), `font-size` on a page-head title (`:166`), skeleton sizes (`:243`, `index.html:416`), `grid-column`/`max-inline-size` on a screen (`:294`), page-head padding (`:367`), `<pre style="max-block-size:none">` (`index.html:184`, `layouts.html:126`), sticky header (`templates.html:69`), `flex-grow` (`shell.html:72`) | Mostly real; see gaps K2 to K4 |
| 8 | `onclick=` / `onsubmit="return false"` (`layouts.html:188`, `shell.html:87,115`, `index.html:385,656`, `templates.html:184`) | **Real**: the kit teaches `commandfor`/`command="show-modal"` and `data-bv-validate`, and its own demos use `onclick` and `showModal()` wired by hand (`index.html:733`, `layouts.html:210`, `shell.html:125`) |
| 5 | inline `<script>` blocks (`index.html:685`, `layouts.html:209`, `shell.html:118`, `templates.html:382`, `fonts.html:59`) | Real (blocks CSP); contents are legit demo wiring |
| 2 | literal colours in `style.css:1` | `style.css` is **dead** (no page links it): delete |
| 3 | own tab handler `shell.html:127` (`aria-selected` set by hand) | Demo of nav behaviour; the kit already has `bv:select` |

Own CSS (scanner section 4: 253 lines, 226 rules, 65 own classes) is **not 253 lines of design, it is 5 copies of the same 40**: `index`, `layouts`, `charts`, `data`, `templates` each paste `.doc-main`, `.doc-section`, `.doc-section > h2::before`, `.doc-demo`, `.doc-links`, `.doc-theme [data-i]`, `.doc-sticky` (compare `index.html:20-52`, `layouts.html:20-52`, `charts.html:15-37`, `data.html:15-37`, `templates.html:15-37`). `theme.css` (40 lines, `.tb-*` theme builder) and `components/doc.css` (7 lines) are separate again. The 16 "restyles kit class" hits are 5 distinct causes: `.ic-img .bv-badge`, `.ic-stats .bv-stat(__value)` (twice each, index and layouts), `.doc-charts > .bv-card`, `.cand .bv-btn` (fonts page), and `.fx` selectors; only the `.ic-stats` and `.cand` ones really restyle a kit part.

Raw palette (12 hits): `.ic-img--a/--b` use `--bv-yellow/--bv-blue/--bv-green` (`index.html:35-36`, `layouts.html:35-36`) to paint a mock photo; the kit forbids this in kit CSS, and a demo painting an image is the one place it is arguably fine, but it should still go through tokens (`--bv-accent`, `--bv-success`, `--bv-info`).

Screens looked at (all 37 pages, phone 390x844 and desktop 1440x900, light and dark = 148 shots, Chromium in Docker, audio muted, Playwright from `~/.cache/adoption-run/`): `~/.cache/review/adoption/ui-site/` (`sheets/<page>.png` has the four modes side by side). Programmatic per page: no console errors, no failed requests, no horizontal overflow (scrollWidth is 12 px below the viewport everywhere: the scrollbar), no image without `alt`, no unlabeled button or link. What I saw:
- Index, layouts, data, charts, theme, templates and the 7 page templates look right in both schemes. Dark mode has black outlines and neutral surfaces as specified. No page looks broken.
- **Component reference pages (21, generated by `scripts/gen-components.mjs`) are the weakest screens.** They have no kit shell: a bare row of underlined links (`gen-components.mjs:39`, `.doc-top`) instead of the `bv-header` the other pages use; on phone that row wraps over 3 lines of plain links with a "Theme" text button. The single-line example in `components/shell.html` renders as a rounded pill with the code cut off at 390 px. The "Parts and modifiers" list is a wall of 30 to 60 `<code>` chips (readable but dense on phone).
- `charts.html` and `data.html` start straight at an `h2` ("Trends over time", "Format"): no page title, no hero, no `h1` (the scanner does not report a missing h1, only extra ones).
- Phone dashboard template: each row's "Review" button drops under the text (known gap "dense rows"); the fixed bottom bar overlaps the content in full-page shots (screenshot artefact).
- `fonts.html` is a leftover decision page ("Pick a heading font", Bricolage Grotesque "My pick", Fredoka, Rubik, Outfit). The kit decided on Fredoka long ago (CLAUDE.md design rules). It loads Google Fonts from the internet (`fonts.html:7-9`), the only external request on the whole site, and nothing links to it (only `tests/gate.mjs:35` mentions it, to work around its network use).

Kit copy: `site/v1/` is the build output (current); it has no `bv.version` because `build.sh` writes the stamp into the CSS header only. Fine, but the scanner flags it ("cannot verify") on the one repo where it cannot be wrong.

## Weaknesses and bad usage

Worst first.

1. **The sprite the kit hands out breaks the kit's own rules, and apps copy it.** `<svg width="0" height="0" style="position:absolute">` (`index.html:62`, `layouts.html:75`, `shell.html:14`, `templates.html:46`; `theme.html` already uses `.doc-sprite` (`components/doc.css:3`, `theme.css`), so there are two ways to hide a sprite and a migration was started) and `<path style="fill:var(--bv-accent)">` in the fox symbol of 13 pages (e.g. `index.html:69`, `charts.html:42`). todo-v2 (weakness 5), sumoduel and cookbook copied exactly this. Teaching the violation is worse than having it.
2. **No CSP on the demo site, while a CSP page exists to prove the kit works under one.** `site/_headers:10` sets CSP only on `/csp/*`. The kit claims "no inline styles, strict CSP"; its own main site cannot ship one (80 `style=`, 5 inline scripts, 6 `<style>` blocks, 8 `on*=`).
3. **Copy-pasted `<style>` blocks, 5 times.** About 40 identical lines in 5 pages plus 7 and 40 lines in two more stylesheets. A change to the page layout (e.g. the `.doc-links` pill nav) needs 5 edits; the pages have already drifted (`.doc-sticky` uses `top:0` in three pages and `inset-block-start:0` in two; `.doc-code` is `max-block-size:16rem` in one and `20rem` in another).
4. **Hand-built kit parts in demo chrome.** `.doc-links` is a pill nav with `border-radius:99px` (`index.html:53-55`, 5 copies) where `bv-header__nav` or `bv-tabs` exist; `.doc-list` is a custom bullet list (`layouts.html:67-69`); `.doc-tint` is a tinted panel (`layouts.html`, kit has the tinted card); `.doc-pair > details > summary` is a hand-styled disclosure (`index.html:24`, `:164`; the kit's `bv-disclosure` is used elsewhere on the same page, `:528`) where `bv-disclosure` exists; `.doc-demo` is a card-like box with its own radius, border and padding.
5. **`on*` handlers and `showModal()` wired by hand** in the page that documents `commandfor`/`command="show-modal"` (`layouts.html:188,210`, `shell.html:115,125`, `index.html:733`). Also `data-bv-validate` is documented but three demos use `onsubmit="return false"` instead (`shell.html:87`, `index.html:656`, `templates.html:184`).
6. **`.ic-*` mock app restyles kit parts** (`index.html:38-43`, same in `layouts.html`): `.ic-stats .bv-stat { padding }`, `.ic-stats .bv-stat__value { font-size:1.5rem }` and a phone variant that turns stats into a flex row. That is a missing compact stat (gap K2), not a theme choice.
7. **Component reference pages are not kit pages.** Bare link row instead of `bv-header` (`scripts/gen-components.mjs:39`), `bv-container bv-stack bv-gap-3 doc-ref`, no skip link, no theme icon button; `.doc-live` hand-rolled flex (`components/doc.css:4-7`). They are the pages new app authors read most.
8. **`charts.html` and `data.html` have no `h1`, `templates.html` has 9, `index.html` 2, `fonts.html` 5, `components/shell.html` 2** (scanner section 10 lists the 4 with extras). The template page's `h1`s are inside the sample screens (right for the sample, wrong for the page); wrap samples in `role="img"` frames or use `h2` outside the real template.
9. **`fonts.html` (stale, external fonts, off-brand).** See above; also its `<style>` uses `body{margin:0}` and unlayered `.wrap/.top/.cand` classes that fight the kit reset.
10. **`site/style.css` is dead** (`body{background:#fff8ee;color:#2b1d10}`, 2 literal colours that the scanner reports) and `site/app.js` (5 lines, version badge) is used only by `csp/index.html`; `charts.js`, `data.js`, `forms.js`, `shell.js`, `theme.js` are per page and fine.
11. **Layout demos mutate the DOM with `style.cssText`** (`layouts.html:220`). That is allowed by CSP (CSSOM, not an attribute) and legit for a device frame, but the same demo could set `--s` via `setProperty` only.
12. **Scanner false positives to ignore** (so nobody chases them): `bv-data` and `bv-hide` "not defined by the kit" (they are prose in the demo text, not classes); "app-conventions / kit-audit not run by any check script" (the ratchet is run by `check-local.sh`; the conventions test really is not, which is item 22 below).

## Kit gaps

Each is a candidate request (`docs/KIT-REQUESTS.md`), one task each.

- **K1. Tuning a layout primitive without `style=`.** `--bv-min`, `--bv-grid-min`, `--bv-gap`, `--bv-aside`, `--bv-switch-at`, `--bv-slide` are set on the element in 14 places on the kit's own pages, and every app that needs a different column width will do the same and fail the conventions test. Kit today: `bv-gap-1..4` for gap only; `data-value` is the only attribute that becomes a custom property. Done when: either size steps exist for grid min and aside (`bv-grid--sm/--lg`, `bv-split--aside-sm`), or a documented `data-bv-<name>` attribute that bv.js turns into the custom property (CSSOM, so CSP-safe), and the layouts page uses it with no `style=`.
- **K2. Compact stat** (`bv-stat--sm` or container-query step). The mock app on the index shrinks stats by hand (`index.html:40-43`). Done when the index "Image compare" demo has no `.ic-stats` rules.
- **K3. Self-alignment utilities** for one child (`bv-self-start`, `bv-self-center`): 4 badges use `style="justify-self:start"` (`index.html:102,271,272`, plus `templates.html:243`). Done when no page uses `justify-self` inline.
- **K4. Skeleton block sizes** (`bv-skeleton--line`, `--title`, width steps): `templates.html:243` and `index.html:416` set `block-size`/`inline-size` inline. Done when the states template and spinner demo have no `style=`.
- **K5 (small, optional). Sprite helper**: ship `bv-sprite` (visually hidden, `<svg class="bv-sprite">`) so the copy-paste sprite is conventions-clean; `bv-sr-only` already exists and todo-v2 used it. Probably no new class needed: just change the sprite in templates and docs to use `bv-sr-only` and `fill="var(--bv-accent)"` as an attribute, or `class="bv-accent-fill"`. Done when the README sprite snippet, `templates.html` and `shell.html` carry no `style=`.
- **K6. The generated component page needs the kit shell**; that is a generator change, not a kit part (item 11 below).

## Legit demo-only (what a demo stylesheet may hold)

Rule proposed for task #503: **one file, `site/doc.css`, loaded by every page, tokens only.** Allowed: classes named `.doc-*` that arrange demos (frames, the phone/desktop preview stage `.pv-*`, resizable containers, a swatch per token, striped placeholder media, the theme-builder's `.tb-*` controls), written with `var(--bv-*)` values only; custom properties only from tokens; no literal colours, no `!important`, no px radius (use `--bv-radius*`), no selector that targets a `.bv-*` class (an app would be told off for that), no `style=` and no `<style>` in HTML, size knobs as modifier classes (`.doc-w-17`, `.doc-min-8`, `.doc-resize`), per-token swatches as `.doc-swatch--bg`... generated by the same script that lists the tokens. Not allowed: anything a kit part does (nav, list, disclosure, tinted card, code block, stat). A device frame or a mock photo is content; a pill nav is not.

## Changes needed

Grouped by page or area; each is one small task for a Sonnet worker. Keep the `.doc-*` class names (`tests/behaviour.mjs:179,472`, `scripts/charts-shots.mjs:15` select on `.doc-demo`/`.doc-grid`) unless the task also updates them.

### A. Foundation (every page)

1. **One demo stylesheet.** Merge the 5 pasted `<style>` blocks, `theme.css` and `components/doc.css` into `site/doc.css` (`@layer app`), deduplicate (`.doc-sticky`, `.doc-code`, `.doc-links` once), link it from all 37 pages, delete the blocks. Done when no HTML file contains `<style>` and `kit-adoption.py site` section 4 shows 1 own CSS file and fewer than 120 lines of rules (visual diff review of `tests/visual` shows no change).
2. **Delete dead files**: `site/style.css`. Done when nothing references it and the scan loses its 2 colour hits.
3. **Fix the sprite everywhere**: `<svg class="bv-sr-only" aria-hidden="true">` on the 4 pages with `style="position:absolute"` (and `theme.html`, which uses `.doc-sprite`; pick one way), and `fill="var(--bv-accent)"` (attribute) or a `.doc-fox` class on the fox symbol in all 13 pages; the same in the README sprite snippet and in `scripts/gen-components.mjs`/`docs/components.mjs` markup if present. Done when `grep -rn 'style=' site --include=*.html` finds nothing on any `<svg>`, `<path>` or `<symbol>`.
4. **Move inline scripts to files.** `index.html:685` to `site/index.js`, `layouts.html:209`, `shell.html:118` (merge with `shell.js`), `templates.html:382` (to `forms.js`), `fonts.html:59` (only if the page stays). Done when no HTML has an inline `<script>`.
5. **Replace `on*=` and hand-wired `showModal()`** with `commandfor`/`command="show-modal"` and a `<button commandfor="dlg" command="close">`, and `data-bv-validate novalidate` plus `bv:continue` for the 3 `onsubmit="return false"` forms. Done when `app-conventions.py` finds no `on*=` and the dialog, sheet and form demos still open, close and validate (`tests/behaviour.mjs` passes, plus a click on every dialog trigger on these pages).
6. **Wire the conventions test on `site/`** in `scripts/check-local.sh`: `python3 -I scripts/app-conventions.py site` (vendored `v1/` excluded). Initially allow the remaining findings through the existing ratchet; at the end of chunk 2 make it a hard 0. Done when adding one `style=` to any page fails `scripts/check.sh`.
7. **Ratchet to zero.** After the chunks below, `python3 -I scripts/kit-adoption.py site --ratchet tests/adoption-baseline.json --update` so sections 4, 5, 6, 11 are 0 (except the one allowed demo stylesheet and the token swatches). Done when `tests/adoption-baseline.json` shows 0 for those and CI is green.
8. **Add a CSP to the whole site**: `_headers` `/*` gets `default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'` (same as `/csp/*`), only after 1 to 5. Done when every page loads with zero CSP violations in the console (extend `scripts/states.mjs` or the gate to fail on a `securitypolicyviolation` event) and the theme builder, charts and bvLangPicker demos still work. Note `index.html:9` has a data-URI favicon (`img-src data:` covers it) and the page-index `<iframe>`s of `layouts.html` are same-origin (add `frame-src 'self'`).

### B. Index (`index.html`)

9. **Disclosure and nav with kit parts**: the "Install" `<details><summary style=...>` (`:164`) and each demo's generated "Show code" details become `bv-disclosure`; `.doc-links` pill nav becomes `bv-header__nav` links (or `bv-tabs`). Done when `index.html` has no `.doc-pair > details > summary` or `.doc-links` rules and both look right at 390 and 1440.
10. **Layout tuning without `style=`**: until K1 ships, give each demo a modifier class in `doc.css` (`.doc-min-8`, `.doc-min-14`, `.doc-min-15`, `.doc-gap-5`, `.doc-w-17`, `.doc-maxw-20`, `.doc-slide-22`) and use it; leave a `<!-- kit: #K1 -->` comment. Done when `grep -c 'style=' index.html` is 0 and the grid, cluster, card and carousel demos look identical (visual diff).
11. **Token swatch via class**: replace the JS-built `style="--c:..."` (`:694`) with `.doc-swatch--<token>` classes generated from the token list (or set the property via `style.setProperty` in JS, which CSP allows). Done when no JS-built `style=` string remains and the Tokens section is unchanged.
12. **Mock app "Image compare"**: `.ic-img` gradients use `--bv-accent`, `--bv-success`, `--bv-info` instead of the raw palette (`:35-36`); `.ic-stats` rules move to K2 (compact stat) or, until then, to `doc.css` as `.doc-compact-stats` without targeting `.bv-stat`. Done when the section has 0 raw-palette and 0 "restyles kit class" hits.
13. **Badges and skeleton**: `justify-self:start` (`:102,271,272`) and spinner/skeleton sizes (`:416`) per K3/K4 (class in `doc.css` meanwhile). Done when none of these has `style=`.
14. **`h1` count**: the hero is the only `h1`; the demo `h1` inside the Image compare window becomes `h2` or a `div` with `role="heading" aria-level="2"` (scanner "2 h1"). Done when `h1` count is 1.

### C. Layouts, shell, templates, theme

15. **`layouts.html`**: the resize containers (`:153,168,177`) become `.doc-resize` (+ width modifier), surfaces `padding:1rem` become `.doc-box`, `--bv-grid-min`, `--bv-aside` per item 10; `.doc-list` becomes a plain `<ul>` (kit list markers are already orange) and `.doc-tint` the kit's tinted card; the `.pv-*` device-frame rules stay in `doc.css` but with token radii (`--bv-radius-lg`, not `2rem`/`6px`). Done when `layouts.html` has 0 `style=`, 0 `.doc-list/.doc-tint` rules and the phone/desktop preview still scales (resize the window and click Both/Phone/Desktop).
16. **`shell.html`**: custom properties on layout parts (`:58,65,71,72,87,96`) per item 10; the nav and tab click handlers (`:118-131`) move to `shell.js` using `bv:select` if the kit fires it for these parts. Done when `shell.html` has 0 `style=`, 0 inline scripts, and every nav item, tab and the dialog still work.
17. **`templates.html`**: `rotate:180deg` chevron (`:212`) as a `.doc-flip` class or an icon variant; `font-size` on the page-head title (`:166`) removed (use the kit's size) or K2-style modifier; skeleton sizes (K4); `grid-column`, `max-inline-size`, page-head padding (`:294,367`) as `.doc-*` classes; the sticky wrapper (`:69`) uses `.doc-sticky` (exists). The 9 sample `h1`s stay inside frames but each frame gets `role="group"` plus a visible `h2` caption, and the page has one `h1`. Done when `templates.html` has 0 `style=` and one `h1`.
18. **`templates/*.html` (7 pages)**: sprite fix (item 3 covers it); no other `style=`. Done when `app-conventions.py site/templates` prints ok and the 7 pages show no change (visual diff). Also give `dashboard.html` rows a one-line layout on phone once the "dense rows" kit gap is decided.
19. **`theme.html` + `theme.css`**: fold `.tb-*` into `doc.css`; replace literal sizes with tokens (`.tb-swatch` 3rem, `border-radius: calc(var(--bv-radius-sm) * .6)` are fine as calculations on tokens); `.tb-probe` stays. Done when `theme.css` is gone and `tests/theme-gate.mjs` (gate mode `theme`) passes.

### D. Data, charts, CSP page

20. **`data.html` and `charts.html`**: add a page header (`h1` plus one lede, as the other pages) and use the shared `.doc-*` layout classes; sprite fix. Done when both have exactly one `h1` and no `<style>`.
21. **`csp/index.html`** is already the model (own `app.js`, strict CSP); only add a note linking it from the README as "how to ship strict CSP", and make its `toast` demo carry `role="status"` (scanner 10: `csp/index.html:60`; the kit's `bvToast` already has a live region, so this may be a false positive: check first). Done when the scanner section 10 has no toast entry or the finding is explained.

### E. Component reference pages (21, generated)

22. **Give the generator the kit shell**: in `scripts/gen-components.mjs:39` replace the `.doc-top` link row by the same `bv-header` + `bv-header__nav` + theme icon button as `index.html`, add the skip link, regenerate. Done when all 21 pages show the header at 390 and 1440 in both schemes (no 3-line link wall) and `scripts/gen-components.mjs` output passes `app-conventions.py`.
23. **Example code blocks**: single-line examples (e.g. `components/shell.html`) render as a clipped pill; wrap long lines or let `pre.bv-code` scroll with a visible edge. Done when the shell page's example is readable at 390 (or it is a kit bug: file one).
24. **Parts and modifiers lists**: render them as a compact `bv-tag` row or a two-column `dl`, not 60 inline `<code>` chips. Done when `components/button.html` at 390 shows the list without a wall (judgement: show the user a shot).

### F. fonts.html

25. **Decision, then act.** Recommended: delete `site/fonts.html` (stale decision page, Google Fonts, non-kit fonts, linked from nowhere) and the `tests/gate.mjs:35` workaround. Done when the file is gone and `scripts/check.sh` is green. If the user wants to keep it as history, move it to `docs/decisions/` as a note with screenshots and remove it from `site/`.

### G. Kit gaps to file (one task each, in project `ui`)

26. **K1 to K5** above, each with a screenshot and "done when". Do K1 first: it removes 14 `style=` and unblocks every app.

Chunk plan:

| Chunk | Items | Notes |
|---|---|---|
| 1 Dedupe and CSP | 1, 2, 3, 4, 5, 6, 8, 25 | Mechanical; full check once; visual diffs for review |
| 2 Kit parts in the pages | 9 to 21 | One PR; click every dialog, sheet, tab, nav item, toast and banner |
| 3 Generator and gaps | 22 to 24, 26, 7 | Regenerate 21 pages; end with the ratchet at 0 |

## Risks

- **The kit's own pages are the test fixtures.** `tests/behaviour.mjs`, `states.mjs`, `gate.mjs`, `charts-shots.mjs` and `examples.mjs` select on ids and `.doc-*` classes; renames break the gate. Keep names; run `check.sh` once per chunk.
- **A CSP on the site can silently break a demo** (theme preview injects a `<style>` element from JS: `index.html:724` `presetStyle.textContent`, which `style-src 'self'` blocks; it needs `adoptedStyleSheets` / `CSSStyleSheet.replaceSync`, or the presets moved into `doc.css` as `:root[data-preset=...]` rules). I did not find the same in `theme.js`. Check before item 8.
- **Visual changes on the kit's front door.** Replacing the pill nav, the disclosure and the component page header changes what the user knows; show before/after shots (not a decision about the kit's look, but the user should see them).
- **`fonts.html`** may be something the user wants to keep as the record of the Fredoka choice. Ask.
- **Not checked:** the deployed ui.bonavulpes.com (local files only), hover, focus and pressed states on every page (only `scripts/states.sh` covers them; not rerun), Firefox and Safari (Chromium only), screen-reader use, the printed pages, keyboard operation of the dialogs after the `commandfor` change (must be re-tested), `tests/visual` image diffs (not run). I did not run `scripts/check.sh` (read-only task).
