# Bona Vulpes UI

Shared CSS design system for every Bona Vulpes app, site and extension: chunky 2px outlines, hard offset shadows,
cream (day) / neutral dark grey with black outlines (night), orange primary, Fredoka display font. Plain CSS, no framework, no runtime dependencies. Live docs and demo:
`ui.bonavulpes.com` (`site/index.html`, generated: see `docs/site.mjs`).

Made for the Bona Vulpes apps. If you use the code, it is at your own risk: there is no guarantee and no support, and changes can break your page without notice. Tell the owner first and they can explain how it works.

## Use
```html
<link rel="stylesheet" href="https://ui.bonavulpes.com/v1/bv.css">
<script src="https://ui.bonavulpes.com/v1/bv.js"></script>  <!-- optional: theme toggle, put in <head> -->
<script src="https://ui.bonavulpes.com/v1/bv-data.js" defer blocking="render"></script>  <!-- only for data parts (see "Data module"), after bv.js -->
```
Apps that keep their own components and only want the palette/type: `v1/bv-tokens.css` (tokens + Fredoka, no reset/base/components; the bonavulpes.com fox OS uses it).
Extensions (MV3 can't load remote CSS) and offline apps: `scripts/vendor.sh [--template <name>] [--mock] <dest-dir>` copies `bv.css`, `bv.js`, `bv.mjs`, `bv.d.ts` and `fonts/` (Fredoka, SIL OFL; keep `fonts/` next to `bv.css`).
Every built kit file starts with `/* Bona Vulpes UI <version> <file> */`; `vendor.sh` also writes `bv.version` (version, then `commit <short id>` of the kit, then sha256 per file; `unknown` outside git; uncommitted kit changes are refused, or stamped `-dirty` with `BV_ALLOW_DIRTY=1`) and `app-conventions.py` next to the copy; `kit-audit.py` reports how far behind a vendored copy is.

**Conventions test (one line in an app's `scripts/check.sh`):** `python3 -I <vendor-dir>/app-conventions.py .` prints one `file:line: rule: message` per problem and exits 1 when: a vendored kit file was edited (hash vs `bv.version`), markup or app JS has `style=` / `on*=`, app CSS has a literal colour outside a `--custom-property` or restyles a `.bv-*` class, or an `<img>` has no `alt`. A deliberate exception: `bv-conventions-ok` in a comment on that line.
- `bv.js` also does toggle groups (`data-bv-toggle` / `data-bv-single`), dismissible banners/alerts (`.bv-close`) and `bvToast(msg, {title, type, timeout})`.

- Classes are `bv-*` (`.bv-btn.bv-btn--primary`), tokens `--bv-*`; bare elements (headings, links, inputs, tables) are styled too.
- Theme follows the system (`light-dark()`); force with `data-theme="light|dark"` on `<html>`. Toggle: any element with `data-bv-theme-toggle` (needs `bv.js`; cycles system/light/dark, saved in localStorage).
- Cascade layers `reset, tokens, base, components, utilities`: your unlayered CSS always wins. Override tokens on `:root` or any container.
- Needs modern browsers, see [Browser support](#browser-support).

## Responsive: desktop + phone
One markup, two screens. Breakpoints: phone < 768, tablet 768-1023 (icon rail), desktop >= 1024; touch is detected by `(pointer: coarse)` / `(hover: none)`, not by width. Components adapt to their container (`@container`, intrinsic flex), only the app shell, dialogs and hide helpers use viewport media. Live: `ui.bonavulpes.com/layouts.html` (phone and desktop side by side), example page `shell.html`.
- **Shell:** `.bv-app` > `.bv-app__nav` (`__brand`, `__nav-item`, `__nav-more` wrapper for overflow items, `__more-btn[data-bv-more]`, `__nav-footer`) + `.bv-app__body` > `.bv-app__top` (`__back`, `__title`, `__actions`) + `.bv-app__main` (`--contained`, `--bv-main-max`). Sticky sidebar / icon rail / fixed bottom tab bar (4 items + More sheet). The page scrolls, not `__main`.
- **Layout:** `bv-stack`, `bv-cluster`, `bv-grid` (`--bv-grid-min`, or `data-min="12rem"`; also on `bv-switcher` and `bv-split--aside`), `bv-switcher` (`--bv-switch-at`), `bv-split--aside` (`--bv-aside`), `bv-scroll-x`, `bv-actionbar`, `bv-hide-phone|tablet|desktop`, `bv-only-touch|mouse`.
- **Reflow:** `bv-table--stack` (+ `data-label`, inside `bv-table-wrap`), dialog = bottom sheet on phones (`bv-dialog--center` opts out), `bv-card--bleed`, tabs / `bv-toolbar--scroll` / `bv-group--scroll` scroll + fade, tabs snap.
- **Free in the base:** 16px fields on touch (no iOS zoom), 44px controls and list/menu rows on coarse pointers *and* phone widths (`--bv-control*` tokens), phone card/stat padding (`--bv-card-pad`), hover only under `(hover: hover)` (`scripts/hover-gate.mjs` in the build), `min-width: 0` in kit layouts, `overflow-wrap: anywhere`, media `max-inline-size: 100%`, no `100vw`, `text-size-adjust`, no tap highlight, `touch-action: manipulation`, `overscroll-behavior: contain`, `scrollbar-gutter: stable` (desktop), safe-area insets, `100dvh`, tab bar hides while typing, reduced motion.
- Viewport meta for apps: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">`.

### Port a desktop page to phone in 5 minutes
1. Put the page inside `.bv-app` (nav, top bar, main) and set the viewport meta above.
2. List nav items in order; the first 4 stay in the tab bar, put the rest inside `.bv-app__nav-more` and add the `data-bv-more` button (needs `bv.js`).
3. Replace fixed columns with `bv-grid` / `bv-switcher` / `bv-split--aside`.
4. Tables: wrap in `bv-table-wrap`, add `bv-table--stack` and `data-label` on every cell.
5. Wide toolbars/tab rows get `--scroll`; dialogs need nothing.
6. Run `scripts/responsive-check.sh` (390x844, 768x1024, 1440x900, light+dark; fails on any overflow) and look at the shots in `~/.cache/review/ui-responsive/`.

## App parts and templates (0.4)
From `docs/APP-SURVEY.md`. Demo: `index.html#app`, `#feedback` (sheet) and `templates.html`.
- **Sheet:** `<dialog class="bv-sheet">` + the dialog's `__head/__body/__foot`: side panel on wide screens, bottom sheet on phones. Open with `<button commandfor="id" command="show-modal">` (bv.js fallback for older browsers).
- **Dialogs/sheets close on a backdrop click** (bv.js; `closedby="none"` opts out). **Scrim** for non-`<dialog>` modals: `.bv-scrim` / `--bv-scrim`.
- **Page header:** `bv-page-head` > `__back` (a ghost icon `bv-btn`), `__text` (`__title`, `__sub`), `__actions`.
- **Avatar:** `bv-avatar` (`--sm`, `--lg`; initials or `<img>`), `bv-avatar-stack`.
- **Menu:** `<button popovertarget="m" aria-haspopup="menu">` + `<div class="bv-menu" id="m" popover role="menu">`; bv.js places it, arrow keys, closes on pick. `bv-menu__danger` item.
- **Floating button:** `<div class="bv-fab">` around a round icon button and its `bv-menu`: bottom corner, above the phone bottom bar, room kept under the page, hidden while you type on a phone. One menu item = no menu, the button runs it (`bv:select` fires either way). Tokens `--bv-fab-inset`, `--bv-fab-room`.
- **Empty state:** `bv-empty` > `__icon`, `__title`, `p`, action. **Error line:** `bv-error-text` (hidden when empty).
- **Templates:** auth `bv-auth` > `bv-card bv-auth__card` (`__brand`, `__title`, `__sub`, `__links`) + `bv-divider` ("or"); settings `bv-settings` > `__title` + `__group` > `bv-setting` (`__text`, `__label`, `__hint`, control; `--danger`; can be `a`/`button`); chat `bv-chat` > `__list` (`__day`, `bv-msg`/`bv-msg--mine` > `__name`, `__bubble`, `__meta`) + `__composer`.

- **0.5:** choice cards `bv-choices` > `label.bv-choice` (`__text`, `__title`, `__hint`); leaderboard `bv-rank` (`__pos`, `__name`, `__score`, `li[aria-current]` = you) and `bv-podium` (`__name`, `__score`, `__step`; list 1st, 2nd, 3rd in order); `bv-stepper` (`button[data-bv-step]` + number input); `details.bv-disclosure` (+ `__body`, consecutive ones join); `bv-combo` combobox (`data-empty`, event `bv-combo-change`); `bv-carousel[data-bv-carousel]` > `__track` (`--bv-slide` width, dots added by bv.js). Medal tokens `--bv-gold/silver/bronze/on-medal`.
- **Free:** print hides the chrome (`.bv-no-print` for anything else); a 3-part `bv-footer` centres its middle part; `bv-check` stays a row inside forms; chat lists open at the newest message.
- **Extension popup:** `<body class="bv-popup">` (the page is the panel: `--bv-panel` background, no edge outline/shadow, 320px, set `--bv-popup-width` to change) + optional `bv-popup__head` (title left, actions right).
- **Full-width:** `bv-btn--block`, `bv-group--fill` (buttons share the width), `bv-tabs--fill`.
- **Badges:** `bv-badge--success` (green, the default), `--orange`, `--yellow`, `--red`, `--blue`, `--live`.
- **Thin progress:** add `bv-progress--sm` to `<progress>`/`.bv-progress`.
- **Section title:** `bv-section-title` (small uppercase muted heading above a group of rows or fields).
- **Already there, often missed:** toasts `bvToast("Saved", { type })`, page banners `bvBanner()`, tooltips `data-bv-tip="..."`, skeletons `bv-skeleton`, the range slider is styled (orange fill via bv.js).

## Compose Multiplatform
`compose/` is the Kotlin twin (package `com.bonavulpes.ui`): `BvTheme { }` (light/dark from the system, MaterialTheme mapping), `BvButton`, `BvCard`, `BvSwitch`, `BvSlider`, `BvBadge`, plus `BvSheet`/`BvSheetContent`, `BvAvatar`, `BvPageHead`, `BvEmpty`, `BvErrorText`, `BvDivider`, `BvSettingsGroup`/`BvSettingRow` (`BvAppParts.kt`), `BvChoice`, `BvRankRow`, `BvPodium`, `BvStepper` (`BvGameParts.kt`), `BvPanel`, `BvTile`, `BvChip`, `BvToolButton`, `BvRadioDot`, `BvDialog` (`BvSurfaceParts.kt`), `BvSeg`, `BvTextField`, `BvProgress`, `BvSpinner`, `BvGoogleButton` (`BvFormParts.kt`). Fredoka is a variable font: register each weight with `FontVariation.weight(...)` (see `BvTheme`). `BvTokens.kt` is generated from `src/tokens.css` (`scripts/gen-compose-tokens.mjs`, run by `scripts/build.sh`), so CSS and Kotlin cannot drift. Use: `scripts/vendor-compose.sh <app>/src/commonMain/kotlin/com/bonavulpes/ui [fonts-dir]` (needs `compose.material3`; Fredoka.ttf in `compose/fonts/`, pass it as `BvTheme(fonts = BvFonts(display = ...))`). Preview PNGs: `scripts/compose-preview.sh`. Native Activities: `compose/res/values{,-night}/bv_theme.xml` is the generated Android XML theme `Theme.Bv` (window background, status/nav bars, text and accent colours, splash background), copied by `scripts/vendor-compose.sh <dest> <fonts-dir> <app>/src/main/res`; use `android:theme="@style/Theme.Bv"` and no colours of your own.

Data parts (`BvDataParts.kt`): `BvStat` (label, value, delta with trend glyph, judgement, verdict), `BvTag` (plain, demo, AI), the four states `BvLoadingState` / `BvEmpty` / `BvErrorState` / `BvNoAccessState`, `BvReadOnlyNote`, `BvSkeleton`. `scripts/compose-preview.sh` renders `components`, `parts`, `games` and `data` sheets (light + dark).

**Parity table** (web part -> Compose twin; "planned" = wanted, not built; "web-only" = no native equivalent intended, the platform has its own):

| Web part | Compose | | Web part | Compose |
|---|---|---|---|---|
| Button (`bv-btn`) | twin `BvButton` | | Menu, popup | web-only (use the platform menu) |
| Card, surface | twin `BvCard` | | Dialog | web-only (system dialog); sheet: twin `BvSheet` |
| Badge | twin `BvBadge` | | Disclosure, carousel | planned |
| Tag, demo/AI cues | twin `BvTag` | | Tabs, segmented, group | twin `BvSeg` (tabs or single choice); button group planned |
| Alert, banner, toast | planned | | Combobox | web-only (use the platform picker) |
| Field, input, hint | twin `BvTextField` | | List, table, data table | planned (list row: `BvSettingRow`); data table web-only |
| Switch | twin `BvSwitch` | | Stat card (`bv-stat`) | twin `BvStat` |
| Slider | twin `BvSlider` | | Spark, charts | planned |
| Choice (radio/check card) | twin `BvChoice` | | Four states | twin `BvLoadingState`, `BvEmpty`, `BvErrorState`, `BvNoAccessState`, `BvReadOnlyNote` |
| Stepper | twin `BvStepper` | | Avatar, rank, podium | twin `BvAvatar`, `BvRankRow`, `BvPodium` |
| Settings rows | twin `BvSettingsGroup`, `BvSettingRow` | | Language picker, flag | twin `BvLanguagePicker`, `BvFlag` |
| Page head, empty, error text, divider | twin `BvPageHead`, `BvEmpty`, `BvErrorText`, `BvDivider` | | App shell, toolbar, window | web-only (the app's own navigation) |
| Chat, seats, lobby, profile, notif | planned | | Layout and text helpers, utilities | web-only (Compose layouts) |
| Progress, spinner | twin `BvProgress`, `BvSpinner` | | Provider sign-in (Google) | twin `BvGoogleButton` |
| Colour swatch, identity dot | twin `BvSwatch`, `BvDot` | | Confirm (`bvConfirm`), toast action/key, version slot | web-only (system dialog / snackbar; the build stamp is the app's) |
| Dense / media list rows | planned (compose with `BvSettingRow`) | | Popup template (320 / 400 px) | web-only (extension popups) |


## Theming
Every colour and style choice is a token. An app overrides them on `:root` **after** `bv.css` (unlayered CSS beats the kit's layers); everything else derives from them, so overriding only `--bv-accent` already re-colours buttons, focus rings, tabs, sliders, bullets, selections and the soft tints. 

**A theme = the base colours, given for light and dark:** `--bv-bg, --bv-panel, --bv-ink, --bv-muted, --bv-line` (each `light-dark(day, night)`; the same value twice is fine), `--bv-accent` + `--bv-on-accent`, and the status colours (one value). Scheme-dependent choices live only in that base block (`--bv-raised`, `--bv-tint-accent/-warning` and the `--bv-*-shade` tokens included: in dark, accent/warning washes stay neutral and the colour shows as a bar/stripe, never a brown wash). Every derived token (hover, link, focus, soft tints, status ink, switch) has one formula that mixes the base colours, so an app can define a whole theme through the base set alone. `scripts/kit-audit.py` warns when an app sets bg/panel/ink/muted/line as one plain value.

**Named themes:** one block per theme, switched by an attribute (light/dark stays `data-theme` / bv.js).
```css
:root[data-app-theme="olive"] {
  --bv-bg: light-dark(#f3f0df, #151713);  --bv-panel: light-dark(#fbf9ee, #23251e);
  --bv-ink: light-dark(#262a1b, #ecefe2); --bv-muted: light-dark(#575c47, #a5aa96);
  --bv-line: light-dark(#262a1b, #000);   --bv-accent: #7f9d3f;  --bv-on-accent: #141a08;
}
```
`document.documentElement.dataset.appTheme = "olive"` (empty = the kit's own look). Live presets with snippets: the "Theming" section of the demo.

**Token tiers** (all defined in `src/tokens.css`, listed below; nothing renamed, old names stay as aliases):
1. **Base**: raw values (brand palette, `--bv-scale`/`--bv-u`, font stacks). Components never use the palette (`--bv-orange`...): stylelint fails on it.
2. **Semantic**: what a value means (`--bv-bg`, `--bv-ink`, `--bv-accent`, status, shape, space, radius...). This is the theme contract apps override on `:root`.
3. **Component**: sizes/colours of one part (`--bv-switch-*`, `--bv-control*`, `--bv-popup-width`...), built from semantic tokens.

The table is generated from `src/tokens.css` by `scripts/gen-token-docs.mjs` (run by `scripts/build.sh`; edit the CSS comments, not the table). The theme builder (`site/theme.html`) produces a ready-to-paste `:root` block.

<!-- tokens:start (generated from src/tokens.css by scripts/gen-token-docs.mjs: do not edit) -->

**Base tier: raw palette, scale and font stacks (never used by components directly)**

| Token | Default | Note |
|---|---|---|
| `--bv-orange` | `#ffa649` | brand palette: the defaults of the accent and status tokens |
| `--bv-yellow` | `#ffe44a` | brand palette: the defaults of the accent and status tokens |
| `--bv-green` | `#73da8c` | brand palette: the defaults of the accent and status tokens |
| `--bv-red` | `#ff7a70` | brand palette: the defaults of the accent and status tokens |
| `--bv-blue` | `#7ab8ff` | brand palette: the defaults of the accent and status tokens |
| `--bv-scale` | `1` | SIZE KNOB: --bv-scale (unitless, 1 = as designed) rescales every size. |
| `--bv-u` | `calc(1px * var(--bv-scale))` | one scaled pixel; write px as calc(N * var(--bv-u)) |
| `--bv-font-body` | `ui-rounded, "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | type stacks: self-host the files, swap the two families to re-font the kit |
| `--bv-font-display` | `"Fredoka", "Fredoka Fallback", "Fredoka Fallback Roboto", var(--bv-font-body)` | headings, titles, big numbers; self-hosted in fonts/, the fallbacks are local fonts at its widths |
| `--bv-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` | type stacks: self-host the files, swap the two families to re-font the kit |

**Semantic tier: the theme contract (colours as light-dark(day, night)), shape, space, type sizes, motion**

| Token | Default | Note |
|---|---|---|
| `--bv-bg` | `light-dark(#fff1d6, #17171a)` | page background |
| `--bv-panel` | `light-dark(#fffaf0, #26272b)` | card / panel surface |
| `--bv-ink` | `light-dark(#1d1a16, #f1f0ec)` | text |
| `--bv-muted` | `light-dark(#5b5348, #a6a7ad)` | secondary text |
| `--bv-line` | `light-dark(#1d1a16, #000)` | outlines, hard shadow colour, text-on-accent borders |
| `--bv-raised` | `light-dark(var(--bv-panel), color-mix(in oklab, var(--bv-ink) 6%, var(--bv-panel)))` | menus, popovers: the panel in light, a neutral lift in dark |
| `--bv-sunken` | `color-mix(in oklab, var(--bv-ink) 7%, var(--bv-panel))` | wells, code, inactive segments |
| `--bv-accent` | `var(--bv-orange)` | brand colour: buttons, focus, selection, markers, slider fill |
| `--bv-on-accent` | `#1d1a16` | text on the accent (needs AA contrast) |
| `--bv-tint-accent` | `light-dark(var(--bv-accent), var(--bv-raised))` | what accent/warning washes tint a surface with: the colour itself in light, nothing in dark (a tint of orange/yellow on dark surfaces turns brown; there the colour shows as a bar/stripe and the surfac |
| `--bv-tint-warning` | `light-dark(var(--bv-warning), var(--bv-raised))` | what accent/warning washes tint a surface with: the colour itself in light, nothing in dark (a tint of orange/yellow on dark surfaces turns brown; there the colour shows as a bar/stripe and the surfac |
| `--bv-link-shade` | `light-dark(var(--bv-ink), color-mix(in oklab, var(--bv-accent) 27%, var(--bv-ink)))` | what accents/status colours are pulled toward to become readable text or a 3:1 ring: ink in light, (almost) themselves in dark |
| `--bv-focus-shade` | `light-dark(var(--bv-line), var(--bv-accent))` | what accents/status colours are pulled toward to become readable text or a 3:1 ring: ink in light, (almost) themselves in dark |
| `--bv-shade-success` | `light-dark(var(--bv-ink), var(--bv-success))` | what accents/status colours are pulled toward to become readable text or a 3:1 ring: ink in light, (almost) themselves in dark |
| `--bv-shade-danger` | `light-dark(var(--bv-ink), var(--bv-danger))` | what accents/status colours are pulled toward to become readable text or a 3:1 ring: ink in light, (almost) themselves in dark |
| `--bv-success` | `var(--bv-green)` | status colours (same in both themes) and the text that sits on them |
| `--bv-warning` | `var(--bv-yellow)` | status colours (same in both themes) and the text that sits on them |
| `--bv-danger` | `var(--bv-red)` | status colours (same in both themes) and the text that sits on them |
| `--bv-info` | `var(--bv-blue)` | status colours (same in both themes) and the text that sits on them |
| `--bv-on-status` | `#1d1a16` | status colours (same in both themes) and the text that sits on them |
| `--bv-chart-1` | `light-dark(#6aa3ee, #6ea8f0)` | blue |
| `--bv-chart-1-line` | `light-dark(#1f56a8, #2a5fae)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-1-mark` | `light-dark(#1f56a8, #6ea8f0)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-2` | `light-dark(#ee7db8, #f080bd)` | pink |
| `--bv-chart-2-line` | `light-dark(#a3226b, #a3306f)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-2-mark` | `light-dark(#a3226b, #f080bd)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-3` | `light-dark(#3fbfae, #45c8b6)` | teal |
| `--bv-chart-3-line` | `light-dark(#0d6b5f, #14776a)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-3-mark` | `light-dark(#0d6b5f, #45c8b6)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-4` | `light-dark(#9b86e8, #a690ee)` | purple |
| `--bv-chart-4-line` | `light-dark(#5638b0, #5a43b2)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-4-mark` | `light-dark(#5638b0, #a690ee)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-5` | `light-dark(#e3b32e, #e8be3c)` | gold |
| `--bv-chart-5-line` | `light-dark(#7d5a00, #85650a)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-5-mark` | `light-dark(#7d5a00, #e8be3c)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-6` | `light-dark(#8b97a8, #98a3b3)` | slate |
| `--bv-chart-6-line` | `light-dark(#3c4757, #485365)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-6-mark` | `light-dark(#3c4757, #98a3b3)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-good` | `light-dark(#4cc27f, #52ca88)` | green |
| `--bv-chart-good-line` | `light-dark(#17703f, #1d7845)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-good-mark` | `light-dark(#17703f, #52ca88)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-progress` | `light-dark(#f0b84a, #f2c050)` | amber |
| `--bv-chart-progress-line` | `light-dark(#85580a, #8c5f12)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-progress-mark` | `light-dark(#85580a, #f2c050)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-bad` | `light-dark(#ec6a62, #f0746c)` | red |
| `--bv-chart-bad-line` | `light-dark(#a82a22, #ae3128)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-bad-mark` | `light-dark(#a82a22, #f0746c)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-neutral` | `var(--bv-chart-6)` | a single series, or "Other" |
| `--bv-chart-neutral-line` | `var(--bv-chart-6-line)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-neutral-mark` | `var(--bv-chart-6-mark)` | chart palette (separate from the accent; used by .bv-chart, see README "Charts") ============ Categorical series 1-6 and status good/progress/bad. |
| `--bv-chart-grid` | `color-mix(in oklab, var(--bv-ink) 18%, transparent)` | gridlines, axes baseline |
| `--bv-gold` | `#ffd34d` | medals (leaderboards / podium): fills under dark ink, same in light and dark |
| `--bv-silver` | `#d3d8df` | medals (leaderboards / podium): fills under dark ink, same in light and dark |
| `--bv-bronze` | `#e0a272` | medals (leaderboards / podium): fills under dark ink, same in light and dark |
| `--bv-on-medal` | `#1d1a16` | medals (leaderboards / podium): fills under dark ink, same in light and dark |
| `--bv-border-width` | `calc(2 * var(--bv-u))` | chunky outline on pressable things; 1px for a thin look |
| `--bv-border-width-soft` | `calc(1.5 * var(--bv-u))` | passive things (cards, inputs, tables) |
| `--bv-shadow-offset` | `calc(3 * var(--bv-u))` | hard shadow size; 0px = flat |
| `--bv-radius-base` | `.75rem` | one knob: xs/sm/lg radii derive from it |
| `--bv-radius-pill` | `calc(999 * var(--bv-u))` | pills: badges, switches, header nav; set to var(--bv-radius) for no pills |
| `--bv-edge` | `var(--bv-line)` | strong outline on neutral surfaces: pressable things |
| `--bv-shadow-color` | `var(--bv-line)` |  |
| `--bv-scrim` | `color-mix(in oklch, var(--bv-shadow-color) 70%, transparent)` | dialog/sheet backdrop, .bv-scrim |
| `--bv-soft-line` | `color-mix(in oklab, var(--bv-ink) 24%, transparent)` |  |
| `--bv-hover` | `color-mix(in oklab, var(--bv-ink) 9%, var(--bv-panel))` |  |
| `--bv-hover-strong` | `color-mix(in oklab, var(--bv-ink) 17%, var(--bv-panel))` |  |
| `--bv-disabled` | `color-mix(in oklab, var(--bv-ink) 22%, var(--bv-panel))` | neutral grey, never accent-tinted |
| `--bv-disabled-surface` | `color-mix(in oklab, var(--bv-ink) 3%, var(--bv-panel))` |  |
| `--bv-link` | `color-mix(in oklab, var(--bv-accent) 38%, var(--bv-link-shade))` |  |
| `--bv-away` | `oklch(from var(--bv-on-accent) clamp(0, calc(1.5 - 2 * l), 1) none none)` | hover/pressed shift the accent's LIGHTNESS only (hue and chroma stay: no muddy tan), away from the text on it (--bv-away = lightness pole opposite --bv-on-accent, hue/chroma left to the accent), so co |
| `--bv-accent-hover` | `color-mix(in oklch, var(--bv-accent) 85%, var(--bv-away))` | hover/pressed shift the accent's LIGHTNESS only (hue and chroma stay: no muddy tan), away from the text on it (--bv-away = lightness pole opposite --bv-on-accent, hue/chroma left to the accent), so co |
| `--bv-accent-pressed` | `color-mix(in oklch, var(--bv-accent) 70%, var(--bv-away))` | hover/pressed shift the accent's LIGHTNESS only (hue and chroma stay: no muddy tan), away from the text on it (--bv-away = lightness pole opposite --bv-on-accent, hue/chroma left to the accent), so co |
| `--bv-focus` | `color-mix(in oklab, var(--bv-accent) 65%, var(--bv-focus-shade))` | focus ring: always the accent in dark, pulled toward line in light for 3:1 |
| `--bv-cream` | `color-mix(in oklab, var(--bv-accent) 14%, white)` | the white-ish partner of the accent (stripes) |
| `--bv-accent-soft` | `color-mix(in oklab, var(--bv-tint-accent) 30%, var(--bv-raised))` | soft tints (accent/warning: neutral in dark via --bv-tint-*, never a brown wash) |
| `--bv-warning-soft` | `color-mix(in oklab, var(--bv-tint-warning) 35%, var(--bv-raised))` | soft tints (accent/warning: neutral in dark via --bv-tint-*, never a brown wash) |
| `--bv-success-soft` | `color-mix(in oklab, var(--bv-success) 24%, var(--bv-panel))` | soft tints (accent/warning: neutral in dark via --bv-tint-*, never a brown wash) |
| `--bv-danger-soft` | `color-mix(in oklab, var(--bv-danger) 24%, var(--bv-panel))` | soft tints (accent/warning: neutral in dark via --bv-tint-*, never a brown wash) |
| `--bv-info-soft` | `color-mix(in oklab, var(--bv-info) 24%, var(--bv-panel))` | soft tints (accent/warning: neutral in dark via --bv-tint-*, never a brown wash) |
| `--bv-success-ink` | `color-mix(in oklab, var(--bv-success) 50%, var(--bv-shade-success))` | readable status text on panels (AA) |
| `--bv-danger-ink` | `color-mix(in oklab, var(--bv-danger) 50%, var(--bv-shade-danger))` | readable status text on panels (AA) |
| `--bv-border` | `var(--bv-border-width) solid var(--bv-edge)` | shape scale |
| `--bv-border-soft` | `var(--bv-border-width-soft) solid var(--bv-soft-line)` | shape scale |
| `--bv-radius-xs` | `calc(var(--bv-radius-base) * .4)` | shape scale |
| `--bv-radius-sm` | `calc(var(--bv-radius-base) * .67)` | shape scale |
| `--bv-radius` | `var(--bv-radius-base)` | shape scale |
| `--bv-radius-lg` | `calc(var(--bv-radius-base) * 1.5)` | shape scale |
| `--bv-shadow-sm` | `calc(var(--bv-shadow-offset) * .67) calc(var(--bv-shadow-offset) * .67) 0 var(--bv-shadow-color)` | shape scale |
| `--bv-shadow` | `var(--bv-shadow-offset) var(--bv-shadow-offset) 0 var(--bv-shadow-color)` | shape scale |
| `--bv-shadow-lg` | `calc(var(--bv-shadow-offset) * 2) calc(var(--bv-shadow-offset) * 2) 0 var(--bv-shadow-color)` | shape scale |
| `--bv-shadow-hover` | `calc(var(--bv-shadow-offset) + var(--bv-u)) calc(var(--bv-shadow-offset) + var(--bv-u)) 0 var(--bv-shadow-color)` | shape scale |
| `--bv-lift` | `calc(var(--bv-shadow-offset) * -.34)` | hover nudge |
| `--bv-press` | `var(--bv-shadow-offset)` | pressed: sinks into the shadow |
| `--bv-space-1` | `.25rem` | space scale: rem, so --bv-scale reaches it through the root font size |
| `--bv-space-2` | `.5rem` | space scale: rem, so --bv-scale reaches it through the root font size |
| `--bv-space-3` | `1rem` | space scale: rem, so --bv-scale reaches it through the root font size |
| `--bv-space-4` | `1.5rem` | space scale: rem, so --bv-scale reaches it through the root font size |
| `--bv-space-5` | `3rem` | space scale: rem, so --bv-scale reaches it through the root font size |
| `--bv-text-sm` | `.875rem` | type sizes |
| `--bv-text` | `1rem` | type sizes |
| `--bv-text-lg` | `1.125rem` | type sizes |
| `--bv-font` | `var(--bv-font-body)` | alias, kept for existing apps |
| `--bv-orange-soft` | `var(--bv-accent-soft)` | aliases kept for apps that used the old names |
| `--bv-yellow-soft` | `var(--bv-warning-soft)` | aliases kept for apps that used the old names |
| `--bv-green-soft` | `var(--bv-success-soft)` | aliases kept for apps that used the old names |
| `--bv-red-soft` | `var(--bv-danger-soft)` | aliases kept for apps that used the old names |
| `--bv-blue-soft` | `var(--bv-info-soft)` | aliases kept for apps that used the old names |
| `--bv-ease` | `var(--ease-out-3)` | motion |
| `--bv-ease-spring` | `var(--ease-spring-3, cubic-bezier(.5, 1.5, .5, 1))` | motion |
| `--bv-fast` | `120ms` | motion |
| `--bv-med` | `220ms` | motion |

**Component tier: sizes and colours of single parts, built from semantic tokens (the touch block below resizes the controls)**

| Token | Default | Note |
|---|---|---|
| `--bv-btn-bg` | `initial` | a button's own colours. |
| `--bv-btn-fg` | `initial` | a button's own colours. |
| `--bv-control-sm` | `2rem` | controls (buttons, inputs, selects, list rows, tabs, menu items) |
| `--bv-control` | `2.5rem` | controls (buttons, inputs, selects, list rows, tabs, menu items) |
| `--bv-control-lg` | `3.125rem` | controls (buttons, inputs, selects, list rows, tabs, menu items) |
| `--bv-card-pad` | `var(--bv-space-4)` | .bv-card / .bv-stat inner padding (smaller on phones) |
| `--bv-list-lead` | `2.5rem` | .bv-list--dense: leading icon / chip / thumbnail box |
| `--bv-identity` | `var(--bv-accent)` | one player / seat / member colour: .bv-dot, .bv-avatar[data-color], inherited; set by data-color (bv.js, CSSOM) or on any element |
| `--bv-swatch-size` | `var(--bv-control)` | .bv-swatch (colour chip) |
| `--bv-popup-width` | `calc(320 * var(--bv-u))` | .bv-popup (extension popups); bv-popup--wide = --bv-popup-width-wide |
| `--bv-popup-width-wide` | `calc(400 * var(--bv-u))` | .bv-popup--wide |
| `--bv-popup-height` | `calc(600 * var(--bv-u))` | tallest popup Chrome and Firefox show (they scroll past it): .bv-popup max-block-size; size content to fit |
| `--bv-datatable-check` | `2.75rem` | data table checkbox column (reserved in CSS before bv.js adds it) |
| `--bv-provider-fill` | `light-dark(#fff, #131314)` | provider sign-in button (Google's three themes: light in a light page, dark in a dark one) |
| `--bv-provider-stroke` | `light-dark(#747775, #8e918f)` | provider sign-in button (Google's three themes: light in a light page, dark in a dark one) |
| `--bv-provider-ink` | `light-dark(#1f1f1f, #e3e3e3)` | provider sign-in button (Google's three themes: light in a light page, dark in a dark one) |
| `--bv-provider-font` | `"Google Sans", Roboto, var(--bv-font-body)` | provider sign-in button (Google's three themes: light in a light page, dark in a dark one) |
| `--bv-switch-track` | `color-mix(in oklab, var(--bv-ink) 8%, var(--bv-raised))` | switch |
| `--bv-switch-track-hover` | `color-mix(in oklab, var(--bv-ink) 17%, var(--bv-raised))` | switch |
| `--bv-switch-on` | `var(--bv-success)` | switch |
| `--bv-switch-knob` | `color-mix(in oklab, white 80%, var(--bv-raised))` | near-white on any track |
| `--bv-switch-knob-on` | `color-mix(in oklab, white 90%, var(--bv-raised))` | switch |

<!-- tokens:end -->

**One button's own colours:** set both `--bv-btn-bg` and `--bv-btn-fg` on a `.bv-btn` or on a parent, e.g. `.btn-ink { --bv-btn-bg: var(--bv-ink); --bv-btn-fg: var(--bv-bg); }`. Shape, outline, shadow and behaviour stay the kit's; hover lifts as always (in a group or stepper the fill also moves a little away from the text colour, so contrast never drops; next to black or white it barely shows), toggled on swaps the two, disabled is the usual grey. One alone does nothing; `--ghost`, `--quiet` and forced colours ignore them; on `--primary`, `--success`, `--danger` and `--secondary` the pair wins. `kit-audit.py` warns under 4.5 to 1 in light or dark. Never set the private `--_bg` / `--_fg` (the audit lists them).

**Swapping fonts = two tokens** (self-host the files, copy `@font-face` + the two lines; `scripts/vendor.sh` ships Fredoka as the example):
```css
@font-face { font-family: "Inter"; src: url("/fonts/Inter.woff2") format("woff2"); font-weight: 300 800; font-display: swap; }
:root { --bv-font-display: "Inter", system-ui, sans-serif; --bv-font-body: "Inter", system-ui, sans-serif; }
```
Nothing else names a font family. Compose reads the same two tokens: `BvTokens.kt` carries them as `BvFontStacks.fontDisplay/fontBody` (regenerated by `scripts/build.sh` from `src/tokens.css`), and `BvTheme(fonts = BvFonts(display = ..., body = ...))` takes the bundled font files. The demo's Olive and Mono presets swap both.

Derived (override only for fine control): `--bv-accent-hover/-pressed/-soft`, `--bv-focus`, `--bv-link`, `--bv-cream`, `--bv-{success,warning,danger,info}-soft`, `--bv-{success,danger}-ink`, `--bv-switch-*`, `--bv-hover`, `--bv-soft-line`, `--bv-disabled`. Components never contain literal colours or px sizes (stylelint fails on one outside `src/tokens.css`; write px as `calc(N * var(--bv-u))`).
```css
/* app.css, loaded after bv.css: Receitas-like olive */
:root {
  --bv-accent: #7f9d3f;  --bv-on-accent: #141a08;
  --bv-bg: light-dark(#f3f0df, #151713);
  --bv-font-display: Georgia, serif;
  --bv-radius-base: 1.1rem;
}
```
Not adjustable by token: icon artwork, animation shapes, the selectable `bv-card--yellow/green/blue` names (they map to warning/success/info; `--orange` maps to the accent).

## Platform behaviour (gate-tested)
- **Layers:** `reset < tokens < base < components < utilities`; every kit rule is inside one, so plain app CSS wins without `!important` (gate: `scripts/gate-browser.sh layers`).
- **Forced colors** (Windows high contrast): `src/forced.css` gives selected/pressed/checked/disabled/focus a system-colour form (`gate-browser.sh forced`).
- **Reduced motion:** transitions go to 0ms via the `--bv-fast/--bv-med` tokens; skeleton, stripes and live pulse stop; busy spinners keep a slow turn (`gate-browser.sh motion`).
- **RTL:** logical properties only (stylelint bans `left/right/margin-left/...`, `text-align: left|right`); `gate-browser.sh rtl` mirrors every demo page and writes screenshots to `~/.cache/review/ui-gate/rtl-*.png`. Hard shadows keep their direction.
- **Menus** (`bv-menu`, language picker) use native CSS anchor positioning (`position-area` + `position-try`) where supported (Chromium 125+; Safari/Firefox fall back): bv.js names the invoker, the browser places and flips the list. Elsewhere bv.js places it by hand. **Tooltips** stay CSS + a bv.js edge clamp: an `::after` pseudo cannot take its own element as anchor in Chromium (tried, measured). The select list is already native (`appearance: base-select`, `anchor-size()`).
- **Container queries:** cards, the wide card (its parent becomes the container) and stat tiles answer to their own width, so they reflow in a 280px sidebar (`gate-browser.sh anchor`, demo "Narrow slot").

## Browser support
Evergreen browsers only, tested on every check (a11y, keyboard, interactive states, default theme) in **Chromium, Firefox and WebKit** (Playwright image; the extra theme presets run on Chromium only); visual baselines are Chromium-only.
- Chrome / Edge **123+** (light-dark, container queries, @starting-style; relative colour syntax needs 119+)
- Firefox **128+** (relative colour syntax is the newest requirement; light-dark needs 120+)
- Safari / iOS Safari **17.5+** (light-dark, @starting-style; relative colour syntax needs 16.4+)
- Progressive enhancement: `appearance: base-select` (styled open select list, Chromium only; other engines show the native list), popover and `commandfor` (polyfilled by `bv.js` where missing).
- Budget: `site/v1/bv.css` <= 20.4KB gzip, `bv.js` <= 10.1KB gzip, `bv-data.js` per `tests/budget.json`, CLS <= 0.01 on the demo pages (`tests/budget.json`).

## Data module (bv-data.js)
`bv.js` is the core (theme, menus, dialogs, tabs, toasts...). `bv-data.js` (`.mjs`, `.d.ts`) adds the data parts: `data-bv-format`/`bvFormat`, four states (`data-bv-state`), stat verdict + `.bv-spark`, `.bv-datatable` and charts (`figure.bv-chart`, `bv.chart()`). Include it, **after `bv.js`**, only on pages that use one of those; pages without them don't pay its bytes. ES modules: `import "./bv.mjs"; import { bvChart } from "./bv-data.mjs"`. `scripts/vendor.sh` copies both.

## Behaviour (bv.js)
One source, `src/bv.js` (ES module, JSDoc-typed), built three ways: `v1/bv.js` (classic `<script>`, sets `window.bvToast` etc.), `v1/bv.mjs` (ES module: `import { bvToast, bvBanner, bvThemeSwitch, bvLangPicker, bvTheme, wire } from "./bv.mjs"`) and `v1/bv.d.ts` (types from the JSDoc; `tsc --checkJs` is part of the build). It touches `document` on import: in SSR frameworks import it on the client only (`onMount`, `useEffect`, `import()`).
- **Auto-wiring:** everything is wired on load, and markup added later (SPA routes, Svelte/React re-renders) is wired by a `MutationObserver`. Each element is wired once, so `wire()` (also `window.bvWire`) is safe to call again; it returns how many elements were new (0 = nothing to do). Click/keyboard behaviour is delegated on `document`, so it never needs re-attaching.
- **No layout shift on load:** the kit fills in and moves some markup when it wires a page (provider buttons, phone tabs, `data-min` columns, charts). On a static page load `bv-data.js` and the page's own scripts in `<head>` with `defer blocking="render"` (as every file in `site/templates/` does): they run once the markup is parsed and before the first paint. Without `bv-data.js`, call `bvWire()` in the page script.
- **Copy:** `<button data-bv-copy="#room-code">` copies the text (or `.value` of an input) of the element with that id; `data-bv-copy="some text"` copies the literal text. Uses the Clipboard API (secure context only), shows a "Copied" toast and fires `bv:copy`; on failure an error toast shows and no event fires. Give icon-only buttons an `aria-label`.
- **Popup template:** `templates.html#popup` shows an extension popup at 320 px (`bv-popup`) and 400 px (`bv-popup--wide`) with head, banner, tabs, progress, empty state, inline error and setting rows. Limits: browsers cap a popup at 800 x 600 px; `--bv-popup-width` (320), `--bv-popup-width-wide` (400) and `--bv-popup-height` (600) are the tokens, so Compose or a content script can read the same numbers.
- **Colour swatch, identity colour and dot:** `<button class="bv-swatch" data-color="#e63946" aria-label="Red" aria-pressed="true">` inside `<div class="bv-swatches" data-bv-single role="group">`; `data-color` is applied by bv.js through the CSSOM (`--bv-swatch`; late markup and attribute changes too), so no `style=` is needed. `aria-pressed`/`aria-checked="true"` = selected (ring and check), `disabled` = locked (struck through). `--bv-identity` (default: the accent) is the per-player / seat / member colour: `<span class="bv-dot" data-color="...">`, `bv-avatar[data-color]` (ring) or any block (children inherit). Token `--bv-swatch-size`. Compose: `BvSwatch`, `BvDot`.
- **Dense and media list rows:** `<ul class="bv-list bv-list--dense">` with rows of `bv-list__lead` (icon, initials or `<img>`; size `--bv-list-lead`) + `bv-list__main` (title and `bv-list__sub`, clamped to 2 lines) + an optional `bv-badge` / `bv-list__status` + `bv-list__actions` (1-2 `bv-btn--icon`). Rows never wrap (demo `index.html#dense-list`, tested at 390 px; with a status and two buttons at 320 px the text is down to a few characters, so keep one action there). CSS only.
- **Toast action and key:** `bvToast("Deleted", { action: { label: "Undo", onClick }, key: "delete" })`. The action button runs `onClick` once per toast (a second tap or key press while the toast leaves does nothing), then dismisses the toast (`bv:dismiss` reason `"action"`); a toast with an action stays 8 s unless `timeout` says otherwise. A new toast with the same `key` replaces the visible one in place (new text, new timer) instead of stacking.
- **Confirm:** `bvConfirm(message, { title, confirm, cancel, danger, reason, run })` (`window.bvConfirm`, `import { bvConfirm }`) opens a kit `<dialog role="alertdialog">` and resolves `false` (Cancel, Esc, backdrop), `true`, or the typed text when `reason` is set (confirm stays disabled until there is some; `reason: "Label"` names the field). `run: async (reason) => ...` keeps the dialog open with the confirm button busy (`aria-busy`, Esc and backdrop ignored); if it throws, the message shows inline (`bv-error-text`) and the dialog stays for a retry. Focus returns to the element that opened it. Declarative: `data-bv-confirm="Delete?"` on a `button`, link or `form` (`data-bv-confirm-title`, `data-bv-confirm-label`, `data-bv-cancel-label`, `data-bv-danger`, `data-bv-reason`); a declined click or submit never reaches your handler, a confirmed one runs once. Pass translated strings in the options; the defaults are English.
- **Disabled:** `disabled` or `aria-disabled="true"` on a segment, tab, `bv-seg` option, menu item, chip, row tick or property row: dashed and muted, no hover, not clickable (an `aria-disabled` menu link does not navigate), skipped by the arrow keys. Combobox: `disabled` on its input. When the kit disables or replaces the focused part, focus moves to the next enabled part of its group, else to the group (a stepper at its limit and a pager on its first or last page: always the group itself, so a second Enter changes nothing, and Tab goes on from there); when your app disables a focused button itself, first `.focus()` the next enabled control (or use `aria-disabled="true"`, which keeps the focus), or the keyboard user lands on `<body>`.
- **Loading:** `data-bv-state="loading"` on any container, `figure.bv-chart` or `.bv-datatable` (skeleton of the real size, controls inert); `aria-busy="true"` on a `.bv-btn` (spinner), a `.bv-field` (spinner beside the label, still editable) or a `.bv-msg` (still sending).
- **Tabs:** `[role=tablist] > [role=tab][aria-controls]` (bv.js moves `aria-selected` and shows/hides the panels).
- **No inline styles needed:** bv.js only sets custom properties through the CSSOM, which `style-src 'self'` allows. `<div class="bv-progress" role="progressbar" data-value="62">` is sized by `data-value` (bv.js sets `--value: 62%`; change the attribute to update it). The kit's own markup never needs `style=""`. `site/csp/` is the proof: served with `style-src 'self'; script-src 'self'` (`_headers` and a `<meta>`), and the gate fails on any violation.
- **Events:** every interactive component fires a bubbling `CustomEvent` named `bv:*` from its root element, typed in `bv.d.ts` (`BvEventMap`). Listen on the element or on `document`. Selection events fire when the selection changes (picking the already-selected tab or segment is silent); menu picks always fire.

| Event | From | `detail` |
| --- | --- | --- |
| `bv:select` | tabs (`[role=tablist]`), `data-bv-single` group, menu item, theme switch, language picker, combobox | `{ kind: "tab" \| "segment" \| "menu" \| "theme" \| "lang" \| "combo", value, label }` |
| `bv:change` | `.bv-switch`, `input[type=range]`, `.bv-stepper` input, `data-bv-toggle` button group | `{ kind: "switch" \| "slider" \| "stepper" \| "toggle", value: boolean \| number, name }` |
| `bv:dismiss` | toast, banner, alert (close button, timeout), dialog/sheet (Esc, backdrop) | `{ kind: "toast" \| "banner" \| "alert" \| "dialog" \| "sheet", reason: "close-button" \| "timeout" \| "backdrop" \| "escape" }` |
| `bv:open` | `.bv-dialog`, `.bv-sheet`, `.bv-menu[popover]` | `{ kind: "dialog" \| "sheet" \| "menu" }` |
| `bv:close` | same, however it closed | `{ kind, returnValue? }` (dialogs) |
| `bv:select` (table) | `.bv-datatable` row checkboxes | `{ kind: "rows", value: "3", label, rows: string[] }` (`tr[data-id]`, else the row's original index) |
| `bv:sort` | `.bv-datatable` header button | `{ column, index, direction: "ascending" \| "descending" \| "none" }` |
| `bv:filter` | `.bv-datatable` filter box | `{ value, count }` (rows matching) |
| `bv:change` (page) | `.bv-datatable` pager | `{ kind: "page", value: page, name }` |
| `bv:retry` | Try again button of `data-bv-state="error"` | `{ state: "error", reference }` |
| `bv:action` | action button of `data-bv-state="empty"` or `"signedout"` | `{ state: "empty" \| "signedout", label }` |
| `bv:invalid` | `form[data-bv-validate]` whose submit was stopped | `{ count, fields }` |
| `bv:continue` | "Continue with N problems?" button (`data-bv-continue`), cancelable | `{ problems }` |
| `bv:copy` | `[data-bv-copy]` button, once the clipboard write worked | `{ value }` (the copied text) |

The older `bv-lang-change` and `bv-combo-change` events still fire. Native `<select>` keeps its native `change`.
- **Frameworks:** `examples/react` and `examples/sveltekit` are tiny Vite apps (built in Docker by `scripts/examples.sh`, tested by `scripts/gate-browser.sh examples`). Let the framework render the markup and leave the state bv.js owns (`aria-selected`, `aria-pressed`, `open`, `hidden` on panels) uncontrolled; React re-renders and Svelte updates keep it.

## Charts (bv-data.js, demo: `charts.html`)
A chart is a table: `<figure class="bv-chart" data-type="line|area|bar|ranked|donut|spark|heat|waterfall|funnel|gauge|scatter"><figcaption>..</figcaption><table>..</table></figure>`; first column = labels, header row = series. `bv-data.js` draws the SVG, the table stays as the accessible text and behind a "View as table" toggle. Fetched data: `bvChart(el, { type, caption, labels, series: [{ name, values, color?, targets? }], totals?, refs?, ...options })`.
- **Options (data-attributes):** `data-stacked`, `data-percent` (100%), `data-select` (marks become buttons, emit `bv:select` with `kind: "chart"`, `value`, `label`, `rows` = selected labels), `data-highlight="Label"`, `data-refs="Goal=500, Average=320"` (dashed lines), `data-axis="time"` (thinned labels, no bar limit), `data-format|currency|decimals|locale`, `data-max` + `data-target` (gauge). On cells: `td data-target` (tick per bar), `tr data-total` (waterfall totals), `tr data-c` / `th data-c` (colour).
- **Limits (in code):** about 5 series or slices and 12 bars. Parts of a whole are folded into "Other"; anything else warns in the console.
- **Colours:** tokens `--bv-chart-1..6`, `-good`, `-progress`, `-bad`, `-neutral`, each with `-line` (darker edge) and `-mark` (thin lines/dots, 3:1 on the panel in both themes); a single series is neutral. Not tied to the accent; override per app like any token. Map is not part of the kit yet.

## Data parts (demo: `data.html`)
All by attributes, wired by bv.js (also for markup added later), no inline styles. Text defaults are English; every label has a `data-*` override for translation.
- **Format:** `bvFormat(kind, value, { locale, currency, decimals, notation: "compact", signed })` on `Intl`: `number`, `compact`, `percent` (0.084 = 8.4%), `currency`, `date`, `datetime`, `time`, `relative` ("3 days ago"), `late` (calendar days: "2 days late", "1 day late", "today", "tomorrow"; `now` option). `dateStyle`: `short|medium|long` or `weekday` ("Mon 21 Dec" in en-GB) / `weekdayLong` ("Monday 21 December"), also by `data-date-style`; a date-only string ("2026-12-21") is a calendar day in the local zone. Locales pt-PT, en, es-ES, ru (bare `pt`/`es` mean the European ones); default = the page `lang`, re-formatted when it changes. By attribute: `<td data-bv-format="currency" data-currency="EUR" data-value="1234.5">` (+ `data-locale`, `data-notation="compact"`, `data-decimals`, `data-signed`). Unit tests: `tests/format.test.mjs`.
- **Four states:** `data-bv-state="loading|empty|error|noaccess|readonly"` on any container (card, table wrapper, page section). Loading paints the content itself as skeleton shapes and makes it inert; empty/error/noaccess replace it with a generated panel from `data-empty-title|text|action`, `data-error-title|text|action|ref`, `data-noaccess-title|text|who`; readonly keeps the content, adds a note (`data-readonly-text|who`) and makes `[data-bv-edit]` controls inert. Error: Try again fires `bv:retry`; the app reloads and sets the state.
- **Stat card:** `<div class="bv-stat" data-trend="down" data-judgement="good">`: arrow = direction (`up|down|flat`), colour = verdict (`good|bad|neutral`), and the verdict is also written as a word in the delta (`data-verdict` on `.bv-stat__delta` translates it). `<span class="bv-spark" data-values="3,5,4,8">` draws the SVG line (aria-hidden) and a screen-reader summary (`data-label`, or the whole text with `data-summary`).
- **Data table:** `<div class="bv-datatable" data-sortable data-filter data-selectable data-page-size="20" data-sticky>` around `.bv-table-wrap > table`. Headers become sort buttons (`aria-sort`; number/date/text per column from `th[data-type]`, `.bv-num` or the cells; a cell's `data-sort` or `data-value` wins over its text, so use it for localised numbers). Select adds a checkbox column and shows `.bv-datatable__bulk` (your action buttons plus a count and Clear) while rows are selected. Numeric columns get `.bv-num` (right-aligned, tabular figures). Rows are read once at load: re-render the whole `.bv-datatable` to change the data.

## Forms, honest-data cues and identity (demos: `templates.html#form`, `data.html#cues`, `templates/shell.html`)
- **Form validation:** `<form data-bv-validate novalidate>` uses the browser's constraint validation (`required`, `type`, `pattern`, `min`...). A field shows its error (`bv-error-text`, `aria-invalid`, `aria-describedby`) once it was touched and left, then updates while typing. On submit with problems a `bv-error-summary` (GOV.UK pattern, `role="alert"`) is added on top and takes focus; each link jumps to its field and the list follows the fixes. Messages are the kit's own, never the browser's text (that follows the browser's language, not the page's): "Fill in this field.", "Enter an email address, like name@example.com.", "Use at least {minlength} characters."... Reword or translate them with `data-error-value-missing` / `-type-mismatch` / `-pattern-mismatch` / `-too-short` / `-too-long` / `-range-underflow` / `-range-overflow` / `-step-mismatch` / `-bad-input` on the control (one field) or on the `<form>` (every field), or one `data-error` on a control for all its problems (`{min} {max} {minlength} {maxlength}` are filled in); `setCustomValidity` text is kept; `data-summary-title` translates the heading. `data-bv-continue` adds a "Continue with N problems?" button (`data-continue-label="... {n} ..."`) that fires a cancelable `bv:continue` (`{ problems }`) and then submits without validating. `bv:invalid` (`{ count, fields }`) fires from the form when a submit is stopped.
- **Honest-data cues:** `bv-tag bv-tag--demo` ("Demo" next to a title, dashed), `bv-demo` (dashed block, `data-label` writes the word on the outline), `bv-tag bv-tag--ai`, and the source pill `<span class="bv-source" data-source="Billing API" data-time="2026-12-11T10:00Z" [data-state="live|stale|broken"] [data-stale-after="60"]>`: bv.js writes the word (Live / Stale / Broken, `data-label-live|stale|broken` translate), the kit tooltip "source . 5 minutes ago" (hover and keyboard focus) and screen-reader text. Without `data-state`, a `data-time` older than `data-stale-after` minutes is stale.
- **Version slot:** `<span data-bv-slot="version"></span>` anywhere (footer, page head, nav footer; no `bv-app` needed) shows `v1.2.3`: from `data-version` (a build stamp), else the `version` field of `/version.json` (`data-src` picks another URL). A failed fetch leaves the markup as written. The `env` slot below works the same way outside the shell.
- **Identity:** `[data-bv-slot="name|email|avatar|app|env"]` elements are filled by `bvIdentity(data, { adapter })` (`window.bvIdentity`, `import { bvIdentity }`). Adapters turn the source's own JSON into one shape: `"me"` (`/api/me`: `name`, `email`, `avatar`/`avatar_url`/`picture`, `app`, `env`), `"supabase"` (the session object the app already has; no SDK in the kit), `"cf-access"` (Cloudflare Access `/cdn-cgi/access/get-identity`). `bvIdentity(null)` = signed out, `bvIdentity({ state: "noaccess" | "error" })` sets that state. Elements marked `data-bv-identity-gate` get `data-bv-state` (the four states plus the new `signedout`, with `data-signedout-title|text|action`, `data-noaccess-who`...) until someone is signed in; slots without data show their authored placeholder. `<div data-bv-identity="/api/me" [data-bv-identity-adapter]>` fetches and applies it (401 = signed out, 403 = no access). The **env slot** (`<span class="bv-badge" data-bv-slot="env" hidden>`) shows the environment name on anything but prod: `data-env` on the slot, else `env` from the data, else the host (`bvHostEnv`: localhost and `dev.`/`staging.`/`test.`/`preview.` name parts; every other host is prod).
- **Provider sign-in:** `<button class="bv-provider" data-bv-provider="google" [data-intent="signin|signup|continue"]>` follows Google's branding rules (standard-colour G unchanged, light fill in light pages and dark fill in dark ones, 1px stroke, 12/10/12 padding, text "Sign in with / Sign up with / Continue with Google"; write your own text inside to translate it). The kit only draws the button (the flow, GIS popup/code, is the app's). Colours are the `--bv-provider-*` tokens. Google Sans is not self-hosted: the font falls back to Roboto / the body font.
- **Sign in with Bona Vulpes:** `data-bv-provider="bonavulpes"` on the same button (same size, corners and fills; `data-intent` as above). The text is Portuguese when the button sits under `lang="pt"`, English otherwise; text written inside wins. The mark is `v1/logos/bona-vulpes.svg`, a byte copy of the brand logo; keep `logos/` beside `bv.css` (`scripts/vendor.sh` copies it).

## Asking the kit for something
Apps don't hand-build a missing part: they file one task per gap as `docs/KIT-REQUESTS.md` says (need, what the kit has today, done when, a screenshot).

## Versioning promise
`Massive.Major.Minor`, read as semver `major.minor.patch`: **Minor** = fixes, no change to markup or tokens an app relies on. **Major** = new parts, new tokens/attributes/events, and deprecations; never removes anything. **Massive** (the owner's call) = may remove or rename: it is the only bump that can break an app, and ships with a `docs/MIGRATION.md` section. Class names, `data-bv-*` attributes, `--bv-*` tokens and `bv:*` events are the public contract; internal DOM that bv.js builds is not.
**Deprecations warn one minor before removal:** a deprecated class logs `bv: .bv-old is deprecated: use bv-new; removed in X.Y.Z` once per page in the console (registry: `DEPRECATED` in `src/bv.js`) for at least one minor release before it goes. Old token names stay as aliases until the next Massive. Upgrading 0.x to 1.0: [docs/MIGRATION.md](docs/MIGRATION.md).
**Frozen API:** `api/baseline.json` lists every class, part, modifier, token, `data-bv-*` attribute, `bv:*` event and global function (`scripts/gen-api.mjs` builds `api/current.json` from `src/`). `scripts/api-check.mjs` (quick check and check.sh) fails when anything in the baseline is gone or renamed, which needs a Massive bump.
New public API also fails until accepted on purpose: `node scripts/api-check.mjs --accept` (refuses if anything was removed), then commit `api/`.

## The demo site (generated: `docs/site.mjs`, `docs/pages/`)
Every page of `site/` except `v1/`, `csp/` and `templates/` is generated by `scripts/gen-site.mjs` (run by `scripts/build.sh`) into the kit's own `bv-app` shell: nav and page list in `docs/site.mjs`, page bodies as kit-parts-only fragments in `docs/pages/<page>.html` (`<div data-demo>` = a live example plus its code and copy button, generated from the same markup). Never hand-edit `site/*.html`.

## Component reference (`site/components/`)
One generated page per component (what, when, example + snippet, classes, parts and modifiers, tokens, events, accessibility, do/don't). Edit `docs/components.mjs` (one entry per component, listing the `.bv-*` classes it owns); `scripts/gen-site.mjs` (run by `scripts/build.sh`) writes the pages and **fails the build when a `.bv-*` class in `src/*.css` has no entry**.

## Page templates and mock data (demo: `templates/*.html`)
Six pages composed only from kit parts (no CSS of their own, `kit-audit` 0), each one `<name>.html` + `<name>.js`, in the app shell (`bv-app`): **dashboard** (headline sentence, stat row with sparks, "needs attention" list; charts go between them once the data module is on the page), **table** (`bv-datatable`: search, sort, select + bulk bar, pager), **board** (status lanes of cards), **form** (validation, error summary, "Continue with N problems?"), **detail** (header, facts list, tabs, history timeline), **states** (every state: the four data states + read-only, buttons, status words, fields, feedback, honest-data cues). One primary button per view, status always as a word. `?lang=pt` renders them in Portuguese.
- **Mock data:** `v1/bv-mock.js` (`window.bvMock`), seeded and deterministic: `people`, `transactions`, `series`, `tasks`, `recipes`, `history`, plus PT/EN text (`bvMock.t(key)`, `bvMock.apply()` fills `[data-i18n]`). Templates render from it with `await bvMock.get("people")`. **Real data is one line:** `const people = await (await fetch("/api/people")).json();` (same JSON shape). Prototype with the mock, then delete `bv-mock.js` and the `data-i18n` attributes you replaced.
- **Scaffold:** `scripts/vendor.sh --template <dashboard|table|board|form|detail|states> <app>/site/` copies the kit files, the page, its script and `bv-mock.js` (it keeps only its own nav entry; edit the nav for your app). `--mock` copies only `bv-mock.js`. `scripts/scaffold-test.sh` proves it: new kit project, every template scaffolded in, each loaded (no console errors, no failed requests, no sideways scroll on a phone), `kit-audit` 0.

## Build
`scripts/build.sh` bundles `src/*.css` + Open Props (sizes, easings, borders; unused tokens pruned) into `site/v1/bv.css` with lightningcss in Docker. Commit the output. `scripts/check.sh` before committing. Interactive states (hover, click, focus, open select, toast, banner; light + dark, with assertions): `scripts/states.sh [out-dir]` (Playwright in Docker, default `~/.cache/review/ui5`). Review shots: `FULL=1 SCHEME=dark PORT=8796 ~/personal/scripts/shoot.sh site ~/.cache/review/ui`.

## Layout
`src/` sources, `site/` deployed static site (`v1/bv.css`, `v1/bv.js` + `bv.mjs` + `bv.d.ts` built from `src/bv.js`, demo `index.html`, strict-CSP demo `csp/`), `scripts/` kit scripts + `build.sh`, `vendor.sh`.
`v1` stays backwards compatible; breaking changes go to `v2/`.
