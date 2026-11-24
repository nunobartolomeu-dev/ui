# Bona Vulpes UI

Shared CSS design system for every Bona Vulpes app, site and extension: chunky 2px outlines, hard offset shadows,
cream (day) / neutral dark grey with black outlines (night), orange primary, Fredoka display font. Plain CSS, no framework, no runtime dependencies. Live docs and demo:
`ui.bonavulpes.com` (`site/index.html`).

## Use
```html
<link rel="stylesheet" href="https://ui.bonavulpes.com/v1/bv.css">
<script src="https://ui.bonavulpes.com/v1/bv.js"></script>  <!-- optional: theme toggle, put in <head> -->
```
Extensions (MV3 can't load remote CSS) and offline apps: `scripts/vendor.sh <dest-dir>` copies `bv.css`, `bv.js` and `fonts/` (Fredoka, SIL OFL; keep `fonts/` next to `bv.css`).
- `bv.js` also does toggle groups (`data-bv-toggle` / `data-bv-single`), dismissible banners/alerts (`.bv-close`) and `bvToast(msg, {title, type, timeout})`.

- Classes are `bv-*` (`.bv-btn.bv-btn--primary`), tokens `--bv-*`; bare elements (headings, links, inputs, tables) are styled too.
- Theme follows the system (`light-dark()`); force with `data-theme="light|dark"` on `<html>`. Toggle: any element with `data-bv-theme-toggle` (needs `bv.js`; cycles system/light/dark, saved in localStorage).
- Cascade layers `reset, tokens, base, components, utilities`: your unlayered CSS always wins. Override tokens on `:root` or any container.
- Needs modern browsers (light-dark, color-mix, container queries, @starting-style: Chrome/Edge 123+, Firefox 120+, Safari 17.5+).

## Build
`scripts/build.sh` bundles `src/*.css` + Open Props (sizes, easings, borders; unused tokens pruned) into `site/v1/bv.css` with lightningcss in Docker. Commit the output. `scripts/check.sh` before committing. Interactive states (hover, click, focus, open select, toast, banner; light + dark, with assertions): `scripts/states.sh [out-dir]` (Playwright in Docker, default `~/.cache/review/ui4`). Review shots: `FULL=1 SCHEME=dark PORT=8796 ~/personal/scripts/shoot.sh site ~/.cache/review/ui`.

## Layout
`src/` sources, `site/` deployed static site (`v1/bv.css`, `v1/bv.js`, demo `index.html`), `scripts/` kit scripts + `build.sh`, `vendor.sh`.
`v1` stays backwards compatible; breaking changes go to `v2/`.
