# Extension x UI kit inventory (2026-12-05, read-only)

Kit reference read: ui README, CHANGELOG (0.4/0.5 parts), site/index.html, CLAUDE.md design rules, `site/v1/bv.css` class list.
Key kit parts used below: `bv-btn(--primary/--danger/--icon/--sm/--lg/--quiet)`, `bv-group` (aria-pressed toggle group), `bv-tabs/bv-tab`, `bv-card(--interactive)`, `bv-stat(__label/__value/__delta)`, `bv-list(__item/__main/__sub/__actions)`, `bv-setting(s)` (label+hint+switch row), `bv-switch`, `bv-check`, `bv-field`, `bv-input(-group)`, `bv-stepper`, `bv-choices/bv-choice`, `bv-progress`, `bv-badge(--orange/blue/red/yellow/live)`, `bv-alert`, `bv-banner(--page)`, `bv-toast`/`bvToast`, `bv-dialog`, `bv-empty`, `bv-error-text`, `bv-page-head`, `bv-footer`, `bv-split`, `bv-grid`, `bv-cluster`, `bv-stack`, `data-bv-tip`.
Legend for the "Kit part" column: K = already kit (keep), S = switch to kit part / clean up, G = GAP (kit has nothing), A = app-specific content, keep but tokens only.

Cross-cutting facts
- All 5 kit-using extensions vendor `vendor/bv/bv.css` + `fonts/` only. `diff -q` vs `ui/site/v1/bv.css`: STALE in all 5 (SoundBooster, RedirectBlocker, ColorPicker, MineSweeper, rato); the diff is 1 minified line, visible difference = missing `-webkit-tap-highlight-color:transparent` on html (and possibly more in that line; I did not diff beyond that). F1Lights has no vendored kit.
- `bv.js` is NOT vendored anywhere (vendor dirs hold only `bv.css` + `fonts/`), although ui README says `vendor.sh` copies it. Consequences: no `bvToast`/`bvBanner`, no range fill (SoundBooster sets `--val` by hand in popup.js:~157), no theme toggle, no popover/menu/combobox/carousel JS, no dialog backdrop-close.
- Popup shell: SoundBooster, RedirectBlocker, ColorPicker each hand-roll the same 2 inline-styled lines (`<body style="margin:0;background:var(--bv-panel)">` + `<main class="bv-card" style="inline-size:320px;...border-radius:0;border:0;box-shadow:none;display:grid;gap:...">`): kit-audit lists them as "inline styles on kit elements". This is the documented pattern (CLAUDE.md) but it is an inline hack of `bv-card`, i.e. a kit gap (popup shell).
- No extension has an options page, new-tab page or side panel. Only popups (+ MineSweeper full-size game popup, RedirectBlocker/rato in-page UI).
- No literal colours in the 3 simple popups. Literal colours: F1Lights (all), RedirectBlocker content.js, rato (LOGO art, RARITY_COLOR, stage gradient, card-box, overlay CSS).
- kit-audit cross-check: SoundBooster inline 4 / handbuilt 0; RedirectBlocker inline 6 lines flagged (popup.html 10-19) / handbuilt 0; ColorPicker inline 4; F1Lights 11 literal-colour hits + hand-built button; MineSweeper 5 restyled kit classes (`game.css` 9-17), `!important` x1, hand-built card 32 / button 9 / menu 2 (all tile/readout/header CSS); rato 5 restyled kit classes (style.css 24,31,32,33,69) + literals at 44/48/80 + hand-built card/row/tag.

---

## 1. SoundBooster (`popup.html`, `popup.js`, 13 elements: 4 K / 6 S / 3 G / 0 A)
Surfaces: popup only (320px). No empty/error state shown (injection failures are only `console.log`, popup.js:~140-150; unsupported pages like chrome:// just do nothing; not verified in a browser).

| Element | Now | Kit part | Change |
|---|---|---|---|
| body, popup.html:9 | inline `margin:0;background:var(--bv-panel)` | G popup shell | kit part for popup page; remove inline |
| main card, popup.html:10 | `bv-card` + inline flatten (radius 0, no border/shadow, width 320, grid gap) | G popup shell | same; drop inline style |
| header row, :11 | `bv-cluster` + inline justify | S `bv-split` (or `bv-page-head` without back) | remove inline |
| title h1 "Sound Booster", :12 | bare h1 + inline margin/font-size | S `bv-page-head__title` | remove inline |
| volume badge `#volumeBadge`, :14 | `bv-badge--orange`, toggled to `--red` when muted (popup.js:165) | K `bv-badge` | keep |
| mute button, :15 | `bv-btn bv-btn--icon bv-btn--sm`, aria-pressed | K | keep |
| mute tooltip, :15 | native `title` | S `data-bv-tip` | switch (kit tooltip) |
| mute icons (2 inline SVG, :16-17), speaker icon | hand SVG | G icon set | wait for kit icons |
| Volume field + label, :21-22 | `bv-field` | K | keep |
| range slider `#volumeSlider`, :23 | kit-styled range; fill via manual `--val` in JS | S needs `bv.js` (auto fill) | vendor bv.js, delete manual `--val` line |
| 0% / 1000% labels, :24 | `bv-cluster bv-muted` + inline justify/font-size | S `bv-split` + `bv-hint` | remove inline |
| preset grid, :26 | div with inline 4-col grid | S `bv-grid` (`--bv-grid-min`) or full-width `bv-group` | remove inline |
| 4 preset buttons, :27-30 | `bv-btn bv-btn--sm` | K | keep |
| vendored kit | stale, no bv.js | S | `scripts/bv-sync.sh` |

## 2. RedirectBlocker (`popup.html`, `popup.js`, `content.js`, 10 elements: 1 K / 5 S / 4 G / 0 A)
Surfaces: popup (320px) + in-page notification (content.js) when a redirect/new tab is blocked. No options page.

| Element | Now | Kit part | Change |
|---|---|---|---|
| body / main card, :9-10 | same inline shell as SoundBooster | G popup shell | see above |
| header row, :11-12 | `bv-cluster` + inline | S `bv-page-head` / `bv-split` | remove inline |
| shield icon, :13 | inline SVG | G icon set | wait for icons |
| title h1, :14 | inline nowrap/font-size | S `bv-page-head__title` | remove inline |
| status badge `#status`, :16; popup.js:4-7 | `bv-badge--orange` is toggled ON when blocking is OFF (looks inverted) + inline nowrap | S `bv-badge--live` (On) / plain `bv-badge` (Off) | fix class logic, remove inline |
| "Block Redirects" switch row, :18 | `bv-check` + `bv-switch` + inline justify | K control, S row -> `bv-setting` (label + hint + switch) | one `bv-setting` row |
| description `<p>`, :19 | `bv-muted` + inline | S `bv-setting__hint` (merged into the row above) | remove inline |
| in-page blocked notice, content.js:64-97 | hand-built div, literal `#ff4444`, white, rgba shadow, system-ui, px sizes, `@keyframes` injected into the host page | G in-page toast (kit `bv-toast` via `bv-scoped.css`, needs a Shadow-DOM/content-script recipe) | rebuild on kit toast; no literal colours; use a shadow root so page CSS can't leak |
| empty/error states | none | - | none needed |
| vendored kit | stale, no bv.js | S | `scripts/bv-sync.sh` |

## 3. ColorPicker (`popup.html`, `popup.js`, 13 elements: 3 K / 5 S / 5 G / 0 A)
Surfaces: popup (320px) only.

| Element | Now | Kit part | Change |
|---|---|---|---|
| body / main card, :9-10 | inline shell | G popup shell | see above |
| title h1, :11 | inline | S `bv-page-head__title` | remove inline |
| mode row, :12 | `bv-cluster` + inline nowrap | S `bv-cluster` / `bv-input-group` | remove inline |
| format select `#modeSelect`, :13 | bare select (kit styles it) + inline width/flex | K | remove inline |
| Pick Color button, :26 | `bv-btn--primary` + inline flex/nowrap | K | remove inline |
| eyedropper icon, :27 | inline SVG | G icon set | |
| swatch `#swatch`, :31 | div built with kit tokens inline (border, radius, shadow); colour set by JS (popup.js:55) | G swatch (`bv-swatch`) | add kit part |
| output field `#output`, :33 | `bv-input` readonly + inline mono/size/padding | S (needs mono-input variant or `bv-code`) | remove inline; gap if no variant |
| copy button in `bv-input-group`, :34 | `bv-btn` + aria-label + native title | K | `data-bv-tip` instead of title |
| copy icon, :35 | inline SVG | G icon set | |
| copy feedback (popup.js:58-61) | none, clipboard write silent | S `bvToast("Copied")` (needs bv.js) | add |
| EyeDropper unsupported/cancelled state (popup.js:14-20) | silent catch, no UI | S `bv-error-text` or `bv-banner` | add |
| placeholder "No color selected" | input placeholder | K | keep |

## 4. F1Lights (`popup.html`, `styles.css`, `popup.js`, 8 elements: 0 K / 5 S / 0 G / 3 A)
Surfaces: popup (300px) only. Not on the kit at all: no vendored copy, own `styles.css` (177 lines, 11 literal-colour hits, hand-built button, Arial, no `color-scheme`, no light mode). Needs the full adoption.

| Element | Now | Kit part | Change |
|---|---|---|---|
| body / page, styles.css:7-22 | fixed 300px, `#15151e` + striped gradient, white text | S popup shell (kit `--bv-panel`) | vendor kit, drop dark-only bg; red as `--bv-accent` override (#E10600) |
| F1 logo svg, popup.html:13-15 | inline SVG fill `#E10600` | A brand art | keep, colour via `var(--bv-accent)` / currentColor |
| title "Shootout Training", :18 | h1 uppercase hand style | S `bv-page-head__title` | drop `.title` |
| lights container, :20 + css:59 | hand-built dark panel with rgba | A game element | use `--bv-sunken`/`--bv-border-soft`/`--bv-radius` tokens |
| 20 lights `.light`/`.light.on`, :22-49 + css:75-95 | hand circles, literal `#1a1a1a/#E10600/#ff8800`, glow shadows | A game element | off = `--bv-sunken`+`--bv-line`, on = `--bv-danger`/`--bv-accent`, no literals |
| START / STOP! / TRY AGAIN button `#actionBtn`, :53 | hand-built `.action-button` (gradient, own hover/active) | S `bv-btn bv-btn--primary bv-btn--lg` (full width needs a `block` modifier, see gaps) | replace class, delete CSS 100-132; popup.js:100,126,144 text stays |
| result line `#result`, :55 + popup.js:101-151 | innerHTML spans with colour classes (`.time-result`, `.dsq`, `.placeholder-time`) | S `bv-stat` (value `bv-num`) or `bv-alert` for jumpstart; `--bv-danger-ink` for DSQ | replace classes/literals |
| challenge text, :57 | hand `.challenge-text`, `#999`, strong `#E10600` | S `bv-muted` + `bv-badge`/accent text | drop CSS |

## 5. MineSweeper (`popup.html`, `game.css`, `popup.js`, 19 elements: 2 K / 9 S / 3 G / 5 A)
Surfaces: one 780x560 popup with 2 screens (menu, game). No dialogs/toasts; win/lose shown only by fox face + sound. User loves the square tiles; hexes must remain a 1:1 translation (CLAUDE.md), so board CSS stays.

| Element | Now | Kit part | Change |
|---|---|---|---|
| html/body, game.css:2-6 | bg panel, 780x560, `.container/.screen` | S popup shell / `bv-center` | use kit shell + `bv-center` |
| h1 "Minesweeper", game.css:8 | bare h1 restyled (font, size) | S `bv-page-head__title` | drop override |
| Game Mode group, html:18-24 | `bv-field` > `bv-group` of 2 `bv-btn`, uses BOTH `.active` class and aria-pressed (popup.js:47-48); css 13-14 overrides `.bv-group` display + `.bv-btn` flex | S `bv-choices`/`bv-choice` (radio) or `bv-group` with fill modifier | remove `.mode-selector` overrides; drop `.active` class |
| field label restyle, game.css:10 | overrides `.bv-field > label` (display font, large) | S plain `bv-field` / heading | delete override |
| Difficulty (4 buttons), html:26-33 | vertical stack of toggle buttons, css 11-12 | S `bv-choices` > `label.bv-choice` (`__title` "Easy", `__hint` "8x8, 10 bombs") | convert to radio choice cards |
| custom size sliders (3), html:36-48 | `bv-field input-group` ranges, grid + span restyle css 15-18 (overrides `.bv-field`) | S `bv-form-row` (label + range + `bv-num`) or `bv-stepper` | delete override |
| custom panel hide, `.hidden{display:none !important}` css:4 | helper with !important | S `hidden` attribute / `bv-disclosure` | remove class |
| Start Game, html:51 | `bv-btn--primary bv-btn--lg` | K | keep (`start-btn` class unused) |
| game header bar, html:58 + css:22-23 | hand-built raised bar (bg/border/radius/shadow) | S `bv-card` + `bv-split`/`bv-grid` 3 cols | replace |
| back/menu button, html:60 | `bv-btn--icon` + `data-bv-tip` | K | keep |
| mines-left readout, html:63 + css:26-29 | hand `.readout` (sunken box, icon + 3-digit number) | G readout (`bv-readout`) | add kit part |
| timer readout, html:70 | same | G readout | |
| fox reset button, html:68 + css:30-39 | `bv-btn` sized 44px + img state art + emoji fallback badge (face-emoji, content `✖ ★ !`) | A mascot; fallback emoji code S | art exists in `assets/fox-*.png`, so fallback is dead weight; keep test hooks `#reset-btn[data-face]` |
| board container `.game-board`, css:42-47 | sunken bg + border tokens | A game board | keep |
| square tile `.tile`, css:74-80 | hand tile from tokens, divs | A game cell | keep (user's reference). Divs with click/contextmenu only: keyboard access not verified |
| hex tile `.hex-tile`, css:82-104 | clip-path hex, tokens | A game cell | keep |
| tile glyphs `💣 🚩` (popup.js:325,333) | emoji text | G icon set | later swap to kit icons / art (brand rule: emojis -> real art) |
| number colours `--n1..n8`, css:54-71 | `color-mix` of kit status tokens | A | keep |
| win/lose feedback, popup.js:454-470 | fox face + sound only | S `bvToast` or `bv-dialog` ("You win, 42 s, Play again") | add (needs bv.js) |
| vendored kit | stale, no bv.js | S | `scripts/bv-sync.sh` |

## 6. rato (WXT; `entrypoints/popup`, `src/popup/*.ts`, `src/engine/ui.ts`, 33 elements: 9 K / 10 S / 9 G / 5 A)
Surfaces: popup (400x580, 4 tabs: stats, gallery, goals, settings) + in-page overlay (closed shadow root: toasts, combo, loot orb, canvases). No options page. Popup already on kit and mostly clean ("layout only" css); `.bv-*` overrides at style.css:24,31,32,33,69.

| Element | Now | Kit part | Change |
|---|---|---|---|
| body shell, style.css:18-19 | 400x580, bg panel, flex column | K / G popup shell | keep; moves to kit shell when it exists |
| brand header (logo + "Rato" + "Bona Vulpes"), main.ts:52 + css 26-31 | hand `.brand/.logo/.name/.tag`, LOGO svg with literal hex | S `bv-page-head` (`__title`,`__sub`) + `bv-avatar` for the logo | replace; logo art stays (A) |
| level badge + xp text, main.ts:54 | `bv-badge--orange` + `bv-muted bv-num` | K | keep |
| xp bar, main.ts:55 | `bv-progress` | K | keep |
| tab bar, main.ts:65 | `bv-tabs/bv-tab` with icon + label, css 33 overrides `.bv-tab` (flex 1, centred) | G `bv-tabs--fill` | add kit modifier, delete override; add `aria-controls`/`bv-tabpanel` |
| update strip, main.ts:66 | `bv-btn--primary` link styled `.update` | S `bv-banner--page` (kit rule for notices) | replace |
| full-width button groups (stats scope stats-tab:72, gallery categories gallery-tab:82, settings segmented settings-tab:170) | `bv-group` + css `.panel > .bv-group{display:flex}`, `.bv-group > .bv-btn{flex:1}`, `.cats .bv-btn` | G `bv-group--fill` | add modifier, delete overrides |
| stat tiles (6) + chips (3), stats-tab:71-94 | `bv-stat` with css overrides (padding, value size, ellipsis) | G `bv-stat--compact` | add modifier, delete overrides 31-33 |
| comparison card, stats-tab:85 | `bv-card cmp` + emoji from data | K | keep |
| 14-day bar chart, stats-tab:103 + css 52-54 | hand `.bars i` in a card | G mini bar chart (`bv-bars`) | add part |
| top sites rows, stats-tab:107-109 + css 55-58 | hand grid `.site` (name, `bv-progress`, count) | S `bv-list__item` + `bv-progress` (small, see gap) | replace |
| section headings (`h3` uppercase muted), css:20 | bare h3 overridden | G section title (`bv-section-title`) | add part |
| empty states ("no data"), stats-tab:87,109 | plain muted div | S `bv-empty` | replace |
| gallery stage (canvas preview), gallery-tab:21-55 + css 61-63 | dark canvas, literal `#3a2616/#150e09` | A content canvas | keep; literals acceptable as content |
| gallery item tiles (cursor/trail/click/drag, locked, rarity), gallery-tab:84-104 + css 67-77 | `bv-card--interactive` + heavy custom CSS (`.card`, aria-pressed inset bar, `.locked` dashed) | G selectable item tile (`bv-tile` with locked + rarity) | add part, delete css 67-77 |
| lock badge `.lockb` + rarity labels, gallery-tab:102-104, view.ts:21 | hand round badge; RARITY_COLOR literals `#9aa5b1 #3db9f0 #b66dff #ffb703` | S `bv-badge` (--blue/--orange/--yellow; no purple) | map rarities to kit badge/tokens |
| gallery count "x / y", :108 | `bv-muted bv-num` | K | keep |
| quest cards, goals-tab:132 | `bv-card goal` + small padding css | K | keep |
| xp badge (pending / done check), goals-tab:121 | `bv-badge--orange` / plain badge with check icon | G success badge variant | `bv-badge--success` (or `--live`) |
| achievements list, goals-tab:144-152 | `bv-list` > `bv-list__item/main/sub` + progress | K | keep (progress size override css:84 -> small progress, see gaps) |
| icons (stats, gallery, goals, settings, lock, check, trail, click, drag, none, flame) | inline SVG via `icon()` (dom.ts) | G icon set | |
| settings toggle rows (3), settings-tab:164-166 + css 87-92 | `label.bv-check.row` in `bv-card.group` with border hacks | S `bv-settings` > `bv-setting` (label/hint/switch) | replace, delete `.group/.row` css |
| settings segmented rows (intensity, language), :168-171 | `.row.col` + `bv-group` | S `bv-setting` + `bv-group` | replace |
| calibration range, :183 | kit range | K | keep |
| calibration card box, :182 + css:96 | gradient `#5b8def/#8e5bef` imitating a bank card | A content | keep |
| Save/Cancel/Calibrate/Reset buttons | `bv-btn`, `--primary`, `--danger` | K | keep |
| reset confirm, settings-tab:192-197 | inline p + danger/cancel buttons swapped in place | S `bv-dialog` (works inside popup) | replace |
| version footer `.ver`, :208 | muted centred div | S `bv-footer` | replace |
| tooltips (gallery cards `title=`, bars `title=`) | native title | S `data-bv-tip` | switch |
| in-page toasts, ui.ts:7-17,63-75 | hand CSS in shadow root: gradient bg, literal `#fff4e6/#ff7a1a`, glow | G in-page toast (kit `bv-toast` + `bv-scoped.css` in shadow root) | rebuild on kit toast, keep colour per item as token |
| combo "x N" text, ui.ts:18-20,78-92 | hand text, colour from catalog | A effect | keep |
| loot orb button, ui.ts:21-26,95-120 | hand glowing orb | A game object | keep (has aria-label) |
| effects + warp canvases, ui.ts:6 | canvases | A | keep |
| vendored kit | stale, no bv.js (popup is TS, imports `vendor/bv/bv.css`) | S | `scripts/bv-sync.sh` |

---

## Kit gaps (what the kit should provide; extensions needing it)
1. Popup shell: panel-background page, fixed width (320/300/400), flat card (no outline/shadow at the edge), optional header row. Replaces the inline hack. SoundBooster, RedirectBlocker, ColorPicker, F1Lights, rato (+ MineSweeper page).
2. Icon set / `bv-icon` sizing (shield, speaker, eyedropper, copy, lock, check, trail...): all six; MineSweeper also needs bomb/flag glyphs instead of emoji.
3. Full-width modifiers: `bv-group--fill`, `bv-tabs--fill`, `bv-btn--block` (full-width button): rato (3 places + tabs), MineSweeper (mode group, difficulty), SoundBooster presets, F1Lights main button.
4. `bv-stat--compact` (small padding/value) and `bv-readout` (inline icon + tabular number in a sunken box, for counters/timers): rato (tiles, chips), MineSweeper (mines left, timer).
5. `bv-swatch` (colour preview box): ColorPicker.
6. In-page / content-script toast + notice that works without page CSS (documented `bv-scoped.css` inside a shadow root, fonts, per-toast accent colour): RedirectBlocker, rato overlay.
7. Selectable item tile with locked state and rarity accent (thumbnail grid): rato gallery.
8. Mini bar chart / sparkline (`bv-bars`): rato stats.
9. `bv-progress--sm` (thin progress): rato (3 places, `progress.sm`, `.site-b`).
10. Section title (small uppercase muted heading) `bv-section-title`: rato.
11. Success badge variant (`bv-badge--success`/green): rato xp done; RedirectBlocker "On" could use `--live` instead.
12. Monospace readonly value field (`bv-input--mono` or copy-field with built-in copy feedback): ColorPicker.

Process fixes (not kit gaps): re-sync all 5 vendored copies and also vendor `bv.js` (`scripts/bv-sync.sh` / `ui/scripts/vendor.sh`); F1Lights needs full kit adoption (vendor, popup shell, remove `styles.css` literals).
