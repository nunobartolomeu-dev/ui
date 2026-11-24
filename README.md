# Bona Vulpes UI

Shared CSS design system for every Bona Vulpes app, site and extension: chunky 2px outlines, hard offset shadows,
cream (day) / neutral dark grey with black outlines (night), orange primary, Fredoka display font. Plain CSS, no framework, no runtime dependencies. Live docs and demo:
`ui.bonavulpes.com` (`site/index.html`).

## Use
```html
<link rel="stylesheet" href="https://ui.bonavulpes.com/v1/bv.css">
<script src="https://ui.bonavulpes.com/v1/bv.js"></script>  <!-- optional: theme toggle, put in <head> -->
```
Apps that keep their own components and only want the palette/type: `v1/bv-tokens.css` (tokens + Fredoka, no reset/base/components; the bonavulpes.com fox OS uses it).
Extensions (MV3 can't load remote CSS) and offline apps: `scripts/vendor.sh <dest-dir>` copies `bv.css`, `bv.js` and `fonts/` (Fredoka, SIL OFL; keep `fonts/` next to `bv.css`).
- `bv.js` also does toggle groups (`data-bv-toggle` / `data-bv-single`), dismissible banners/alerts (`.bv-close`) and `bvToast(msg, {title, type, timeout})`.

- Classes are `bv-*` (`.bv-btn.bv-btn--primary`), tokens `--bv-*`; bare elements (headings, links, inputs, tables) are styled too.
- Theme follows the system (`light-dark()`); force with `data-theme="light|dark"` on `<html>`. Toggle: any element with `data-bv-theme-toggle` (needs `bv.js`; cycles system/light/dark, saved in localStorage).
- Cascade layers `reset, tokens, base, components, utilities`: your unlayered CSS always wins. Override tokens on `:root` or any container.
- Needs modern browsers (light-dark, color-mix, container queries, @starting-style: Chrome/Edge 123+, Firefox 120+, Safari 17.5+).

## Compose Multiplatform
`compose/` is the Kotlin twin (package `com.bonavulpes.ui`): `BvTheme { }` (light/dark from the system, MaterialTheme mapping), `BvButton`, `BvCard`, `BvSwitch`, `BvSlider`, `BvBadge`. `BvTokens.kt` is generated from `src/tokens.css` (`scripts/gen-compose-tokens.mjs`, run by `scripts/build.sh`), so CSS and Kotlin cannot drift. Use: `scripts/vendor-compose.sh <app>/src/commonMain/kotlin/com/bonavulpes/ui [fonts-dir]` (needs `compose.material3`; Fredoka.ttf in `compose/fonts/`, pass it as `BvTheme(fonts = BvFonts(display = ...))`). Preview PNGs: `scripts/compose-preview.sh`.

## Theming
Every colour and style choice is a token. An app overrides them on `:root` **after** `bv.css` (unlayered CSS beats the kit's layers); everything else derives from them, so overriding only `--bv-accent` already re-colours buttons, focus rings, tabs, sliders, bullets, selections and the soft tints. Colour tokens take one value (both themes) or `light-dark(day, night)`. Live presets with snippets: the "Theming" section of the demo.

| Token | Controls | Default |
|---|---|---|
| `--bv-accent`, `--bv-on-accent` | brand colour, text on it (pick AA contrast) | orange, near-black |
| `--bv-bg`, `--bv-panel` | page, card/panel surface | cream / neutral dark grey |
| `--bv-raised`, `--bv-sunken` | menus/popovers, wells/code (derived from panel + ink) | derived |
| `--bv-ink`, `--bv-muted` | text, secondary text | near-black / light |
| `--bv-line` | outlines + hard shadow colour (`--bv-edge`, `--bv-shadow-color` follow it) | near-black / black |
| `--bv-success`, `--bv-warning`, `--bv-danger`, `--bv-info`, `--bv-on-status` | status colours (alerts, toasts, banners, badges, success/danger buttons), text on them | green, yellow, red, blue |
| `--bv-border-width`, `--bv-border-width-soft` | pressable outline, passive outline (1px = thin look) | `2px`, `1.5px` |
| `--bv-shadow-offset` | hard shadow size; `0px` = flat (hover/press movement scales with it) | `3px` |
| `--bv-radius-base` | one knob: xs/sm/lg radii derive from it; `--bv-radius-pill` for pills | `.75rem`, `999px` |
| `--bv-font-display`, `--bv-font-body`, `--bv-mono` | headings/titles/big numbers, body, code | Fredoka, rounded system, mono |

Derived (override only for fine control): `--bv-accent-hover/-pressed/-soft`, `--bv-focus`, `--bv-link`, `--bv-cream`, `--bv-{success,warning,danger,info}-soft`, `--bv-{success,danger}-ink`, `--bv-switch-*`, `--bv-hover`, `--bv-soft-line`, `--bv-disabled`. Components never contain literal colours (`scripts/check.sh` fails on one outside `src/tokens.css`).
```css
/* app.css, loaded after bv.css: Receitas-like olive */
:root {
  --bv-accent: #7f9d3f;  --bv-on-accent: #141a08;
  --bv-bg: light-dark(#f3f0df, #151713);
  --bv-font-display: Georgia, serif;
  --bv-radius-base: 1.1rem;
}
```
Not adjustable by token: icon artwork, spacing scale (`--bv-space-*` come from Open Props sizes), animation shapes, the selectable `bv-card--yellow/green/blue` names (they map to warning/success/info; `--orange` maps to the accent).

## Build
`scripts/build.sh` bundles `src/*.css` + Open Props (sizes, easings, borders; unused tokens pruned) into `site/v1/bv.css` with lightningcss in Docker. Commit the output. `scripts/check.sh` before committing. Interactive states (hover, click, focus, open select, toast, banner; light + dark, with assertions): `scripts/states.sh [out-dir]` (Playwright in Docker, default `~/.cache/review/ui5`). Review shots: `FULL=1 SCHEME=dark PORT=8796 ~/personal/scripts/shoot.sh site ~/.cache/review/ui`.

## Layout
`src/` sources, `site/` deployed static site (`v1/bv.css`, `v1/bv.js`, demo `index.html`), `scripts/` kit scripts + `build.sh`, `vendor.sh`.
`v1` stays backwards compatible; breaking changes go to `v2/`.
