# RedirectBlocker: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: One 17-line popup (header, badge, one switch) and one in-page toast, both already on kit parts with no own CSS and 0 overrides. What is left is housekeeping: the kit copy is pre-0.8 with no version stamp and has had files deleted, no kit checks run, and the in-page toast is a hand-built copy of a kit alert that inherits the host page's font.
Effort: **S** (8 small tasks, one short PR; about 2 hours for one Sonnet worker). Nothing structural changes.

## Today

Scanner (`kit-adoption.py`, run 2026-12-11):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 10 | 0 | 0 | 1 | 2 | 1 | 0 | 0 | 3 |

Other measurements: `kit-audit` 0 overrides / 0 important / 0 inline / 0 colours / 0 hand-built. `app-conventions.py` run in place prints 1492 problems because the unstamped `vendor/bv/*.css` is treated as app CSS (it only knows a copy is vendored when `bv.version` exists); the real problem is 1 (`scripts/shots.mjs:9`, a test page with `style=`). Greps: `style=` in HTML 0, `on*=` 0, own dialogs 0, own tabs 0, own theme toggle 0, px fonts 0, literal colours 0 (outside the test script).

How the kit is loaded: `vendor/bv/bv.css` (126 KB, full CSS, no `bv.js`) in `popup.html:7`; `vendor/bv/bv-scoped.css` (110 KB) is a web-accessible resource (`manifest.json:38`) fetched by `content.js:68` and injected into a closed shadow root. `scripts/bv-sync.sh` runs `vendor.sh` and then deletes `bv.js` and `bv-tokens.css`. `bv.version` is written by the current `vendor.sh` but the copy predates it. `scripts/check.sh` runs only `qa.sh` (gitleaks + biome); no kit check. Extension CSP is the MV3 default (`script-src 'self'`), so the scanner's "no CSP found" is not a finding here.

Kit parts used: `bv-popup`, `bv-popup__head`, `bv-cluster`, `bv-page-head__title`, `bv-badge` (+ `--live`, `--red`), `bv-setting` (+ `__text/__label/__hint`), `bv-switch`; in the toast `bv-toasts`, `bv-alert`, `bv-toast`, `bv-alert--warning`, `bv-alert__body`, `bv-close`.

Screens looked at (Chromium in Docker, 320 px viewport, fullPage, light and dark, on and off, plus a focus shot, plus the in-page toast on a plain host page; chrome.* stubbed): `~/.cache/review/adoption/RedirectBlocker/`. The popup reads well in both themes: Fredoka title, green On / red Off badge, switch with a visible orange focus ring in dark. The toast renders (dark panel, yellow edge, close button) but its text is in the host page's serif font, not the kit font, because the closed shadow root inherits `font-family` from the page.

## Weaknesses and bad usage

1. **Kit copy unstamped and partly deleted.** `vendor/bv/bv.css` has no version header and there is no `bv.version`. `scripts/bv-sync.sh:8` deletes `bv.js` and `bv-tokens.css` after vendoring. I tested this on a copy: with the current `vendor.sh`, deleting any file afterwards makes `app-conventions.py` fail with "vendored: missing (listed in bv.version)", so the documented check cannot be turned on while bv-sync works this way. Upkeep.
2. **Kit checks not wired.** `scripts/check.sh:4` is `qa.sh` only. Nothing catches a later `style=` or a restyled `.bv-*`. Today the app is clean, so this costs nothing yet and is the cheapest insurance.
3. **In-page toast is a hand-built copy of kit markup.** `content.js:88-105` creates `div.bv-alert.bv-toast`, the body and a close button with an inline SVG string, wires dismiss by hand and uses a 3 s `setTimeout`. `bvToast()` does the same but needs `bv.js` and `document`; it cannot run in a shadow root. Scanner "own toast" (2). Consistency: it can drift from the kit's toast (no `bv:dismiss` event, no reduced-motion handling, no `role`/live-region parity). Needs a kit part first (see K1).
4. **Toast inherits the host page's font and colour scheme.** `content.js:76-86`: the shadow host is a bare `div`; `loadKitCss()` rebinds `:root`/`:where(html)` to `:host` (`content.js:70`) but nothing sets `font-family` or `color-scheme`, so the text is serif on a serif page (seen in the shot). Theme follows the host page's `color-scheme`, not the user's browser theme. Consistency; also a hand-rolled string `replaceAll` on 110 KB of CSS on every first toast.
5. **Popup has no loading or failure state.** `popup.js:10-14` reads storage and flips the switch afterwards; the badge says "Off" in the HTML (`popup.html:12`) and the switch is unchecked until `chrome.storage.sync.get` answers, so for a moment an enabled blocker shows "Off". `chrome.storage.sync.set` (`popup.js:17`) has no callback or error path; a quota or sync failure leaves the UI showing a state that was not saved. Honest-data rule.
6. **Status shown twice.** The badge (`popup.html:12`) repeats what the switch says; the badge colour carries the meaning, the word duplicates it. Fine as a header status, but toggling it through `popup.js:4-8` rewrites text and two classes by hand. Kit has `bv-source`/`bv-badge` only as static parts, so this is acceptable; listed as a note, not a task.
7. **Icon is hand-pasted SVG.** `popup.html:11` has the shield path inline with `width="20"` and stroke attributes. No kit icon set exists, so this is not a violation; any change to icon size/stroke must be made by hand.
8. **No behaviour layer in the popup.** `bv.js` is not loaded in `popup.html`, so the switch only works through the app's own `change` listener (fine), but there is no kit tooltip, `bv:change` event or toast available. If the popup ever needs "Saved"/"Could not save" feedback it has no way to show it.
9. **Docs out of step.** README says "v1.0" and mentions `icon.png`; the manifest is 1.3.0 and has `icons/`. CLAUDE.md says "popup uses bv-* classes only". Not a kit matter; fix while there.
10. **Test script trips the conventions test.** `scripts/shots.mjs:9` builds a page with `style=`; `app-conventions.py` has no way to exclude a test fixture short of editing the line with a `bv-conventions-ok` comment (see K2).

## Kit gaps

- **K1. A kit toast that works inside a content script / shadow root** (needs: `bvToast` accepting a root/host, or a documented `bv-scoped.css` recipe with `:host` tokens, font and colour-scheme set). Seen in RedirectBlocker (`content.js:63-105`) and rato (`src/engine/ui.ts:7-70`, own toast CSS). Kit today: `bv-scoped.css` exists but is documented only for the fox OS page; no README entry, no event, no `:host` build. Done when the kit ships an in-page notice recipe (or `bv-inpage.js`) with a demo page showing a toast on a foreign page in light and dark and the right font.
- **K2. A way to exclude paths from `app-conventions.py`** (a `.bv-conventions-ignore` or `--skip`), because test fixtures, older versions of a page and build output legitimately break the rules. Seen in all six extension repos. Done when a listed path is skipped and the output says how many files were skipped.
- **K3. Partial vendoring.** `vendor.sh` should take `--only css[,js,tokens,scoped]` (or write a `bv.version` that lists only what was copied) so an app that needs just `bv.css` does not have to delete files and then fail the check. Seen in all six repos. Done when running `vendor.sh --only css` then `app-conventions.py` prints `ok`.
- **K4. A popup template and a page in the kit** (`site/templates` has none; the popup shell is one README line). Done when `templates.html` has a popup section with head + setting row + status badge at 320 px, light and dark.

## Changes needed

### A. Foundation

1. **Re-vendor the kit** with the kit's new partial mode (K3) or, until it ships, with `vendor.sh` and keep every file listed in `bv.version`. Update `scripts/bv-sync.sh` to stop using `rm`. Done when `vendor/bv/bv.version` exists, `kit-audit.py RedirectBlocker` says "current", and the first line of `bv.css` carries `1.0.0-alpha`.
2. **Wire the conventions test** in `scripts/check.sh`: `python3 -I vendor/bv/app-conventions.py .` (and `kit-audit.py`). Done when adding one `style=` to `popup.html` makes `scripts/check.sh` fail.
3. **Mark or exclude the test page** in `scripts/shots.mjs:9` (via K2, or a `bv-conventions-ok` comment on the line as a stopgap). Done when `app-conventions.py` prints `ok`.

### B. Popup (`popup.html`, `popup.js`)

4. **Show the real state from the first paint.** Render the badge as `Loading` (or hide the badge) and set the switch `disabled` until storage answers; then set the badge. Done when a stubbed slow `chrome.storage.sync.get` shows no "Off" before the answer, and an enabled blocker never flashes "Off".
5. **Handle a failed save.** Pass a callback to `chrome.storage.sync.set` (`popup.js:17`); on `chrome.runtime.lastError` revert the switch and show a toast (load `bv.js`, use `bvToast("Could not save. Try again.", { type: "danger" })`). Done when a stubbed failing `set` leaves the switch where it was and shows the toast, and `scripts/shots.sh` still passes.
6. **Load `bv.js` in the popup** (head, before `popup.js`) only if item 5 is done; otherwise skip. Done when `window.bvToast` exists and no console error appears.

### C. In-page toast (`content.js`)

7. **Move the toast onto the kit's in-page recipe (K1).** Until K1 ships: set `font-family: var(--bv-font)` and `color-scheme: light dark` on the shadow host through the injected style text, and replace the inline close-SVG string with the kit's close markup. Done when the toast on the host-page shot uses the kit font in light and dark; after K1, delete `getToastBox`/`showNotification` hand-building. User check: none.
8. **Fix docs.** README version/files and the CLAUDE.md line on checks. Done when README names 1.3.0 and `icons/`.

Order: one PR with 1-3 (foundation), one with 4-8.

## Risks

- `content.js` runs at `document_start` on every page, so a font or CSS change in the toast shows on every site; test on one light and one dark host page.
- The shadow-root recipe depends on K1; do not hand-build a second copy meanwhile.
- Deleting kit files in bv-sync may be why the folder is small; if item 1 vendors everything, the package grows by about 130 KB (`bv.js`, tokens) unless K3 lands.
- Not checked: the real extension in a browser (only the popup HTML with stubbed `chrome.*`, plus `content.js` with `window.location` override skipped because defining it throws in Chromium); real blocking behaviour; the Chromium popup size limits; screen-reader use.
