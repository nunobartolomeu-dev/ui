# Bona Vulpes UI

Shared CSS design system for every Bona Vulpes app, site and extension: chunky 2px outlines, hard offset shadows,
cream (day) / navy (night), orange primary. Plain CSS, no framework, no runtime dependencies. Live docs and demo:
`ui.bonavulpes.com` (`site/index.html`).

## Use
```html
<link rel="stylesheet" href="https://ui.bonavulpes.com/v1/bv.css">
<script src="https://ui.bonavulpes.com/v1/bv.js"></script>  <!-- optional: theme toggle, put in <head> -->
```
Extensions (MV3 can't load remote CSS) and offline apps: `scripts/vendor.sh <dest-dir>` copies `bv.css` + `bv.js`.

- Classes are `bv-*` (`.bv-btn.bv-btn--primary`), tokens `--bv-*`; bare elements (headings, links, inputs, tables) are styled too.
- Theme follows the system (`light-dark()`); force with `data-theme="light|dark"` on `<html>`. Toggle: any element with `data-bv-theme-toggle` (needs `bv.js`; cycles system/light/dark, saved in localStorage).
- Cascade layers `reset, tokens, base, components, utilities`: your unlayered CSS always wins. Override tokens on `:root` or any container.
- Needs modern browsers (light-dark, color-mix, container queries, @starting-style: Chrome/Edge 123+, Firefox 120+, Safari 17.5+).

## Build
`scripts/build.sh` bundles `src/*.css` + Open Props (sizes, easings, borders; unused tokens pruned) into `site/v1/bv.css` with lightningcss in Docker. Commit the output. `scripts/check.sh` before committing. Review shots: `FULL=1 SCHEME=dark PORT=8796 ~/personal/scripts/shoot.sh site ~/.cache/review/ui`.

## Layout
`src/` sources, `site/` deployed static site (`v1/bv.css`, `v1/bv.js`, demo `index.html`), `scripts/` kit scripts + `build.sh`, `vendor.sh`.
`v1` stays backwards compatible; breaking changes go to `v2/`.
