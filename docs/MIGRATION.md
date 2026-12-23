# Migrating from 0.x to 1.0

For apps that vendored an older kit. Order: update the copy, run the conventions test, fix what it names, check the
four states. Every step here is **additive or aliased in 0.x**: nothing in this list breaks a 0.7 app that is
current, but 1.0 stops carrying the aliases.

1. **Re-vendor.** `ui/scripts/vendor.sh [--only bv.css,fonts,...] <dir>` (use `--only` instead of deleting files afterwards; `bv.version` then lists only what was copied; test fixtures and legacy files go in `.kit-adoption.json` "ignore") now also writes `bv.version` and `app-conventions.py`. `kit-audit.py <app>` says how far behind a copy is.
2. **Wire the conventions test** in the app's `scripts/check.sh`: `python3 -I <dir>/app-conventions.py .` (vendored files unchanged, no `style=` / `on*=`, no literal colours, no `.bv-*` overrides, `alt` on images). Fix what it lists.
3. **bv-data.js split.** Charts, formats, the four states, stat/spark, the data table and honest-data cues left `bv.js`. Pages that use any of them add `<script src="bv-data.js" defer blocking="render">` in `<head>`, **after** `bv.js` (ES modules: `import { bvChart } from "./bv-data.mjs"`). Pages without data parts change nothing and save the bytes. `bvChart`, `bvFormat` and friends are only present when `bv-data.js` is loaded.
4. **Token tiers.** Tokens are base (raw values), semantic (the theme contract) and component. Apps override **semantic** tokens on `:root` only (`--bv-bg`, `--bv-ink`, `--bv-accent`, `--bv-radius`, fonts...) with `light-dark(day, night)` pairs. Never use the raw palette (`--bv-orange`...) in app CSS: the kit lint rejects it in kit CSS, and review should in yours. Old token names still work as aliases in 0.x; use the semantic name now (the token table in the README lists both). The theme builder (`site/theme.html`) outputs the `:root` block.
5. **`data-value` instead of inline styles.** Div progress bars use `<div class="bv-progress" role="progressbar" data-value="62">`; bv.js sets `--value`. Remove `style="width:62%"` and any other `style=` (strict CSP, `style-src 'self'`).
6. **Events.** Components fire bubbling `bv:*` events (`bv:select`, `bv:change`, `bv:dismiss`, `bv:open`, `bv:close`, `bv:sort`, `bv:filter`, `bv:retry`, `bv:action`, `bv:invalid`, `bv:continue`) with typed `detail` (`bv.d.ts`, README "Events"). Replace listeners on internal DOM (`click` on `.bv-tab`, `change` on a hidden input) with the matching `bv:*` event; the old `bv-lang-change` still fires in 0.x but goes in 1.0 (use `bv:select` with `kind: "lang"`). Listen on the element or on `document`.
7. **Dialogs and sheets** open with `commandfor` / `command="show-modal"` (polyfilled by bv.js) or `showModal()`; do not toggle an `open` class. A framework modal that is not a `<dialog>` gets a `.bv-scrim` behind it.
8. **States.** Replace hand-built spinners, empty and error blocks with `data-bv-state="loading|empty|error|noaccess|readonly"` and the `data-empty-*` / `data-error-*` attributes.
9. **Page structure.** Start from the nearest template (`templates.html`, `templates/shell.html`); replace own top bars, tab bars, sheets and avatars with the kit parts (`kit-audit.py` lists the hand-built ones).
10. **Compose apps:** re-run `vendor-compose.sh`; the README parity table lists which web parts have a twin.
11. **What moves on load.** `bvWire()` on the whole document now also places the phone tabs and applies `data-min` (before, that waited for `DOMContentLoaded`): an app that calls it before its first paint gets no jump from them, and its own code should not expect them in their old place after the call. Titles show in a local font at about Fredoka's width until Fredoka loads, so they hardly change size; an app that sets its own `--bv-font-display` does not get this.

Anything the app can't do with kit parts: file a request per `docs/KIT-REQUESTS.md`, don't hand-build it.

## Deprecation policy in practice
A class or attribute that will go away is added to `DEPRECATED` in `src/bv.js`; the console warns once per page with the replacement and the version of removal. It stays for at least one minor release. The warning is how an app finds out; fix it when you see it, before the next major upgrade.
