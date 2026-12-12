# SoundBooster: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: The cleanest of the extensions: a 34-line popup, no own CSS, 0 overrides, 0 conventions problems in the app's own files, 9 kit parts used. What is left is the stale unstamped kit copy, a tooltip that is clipped at the top of the popup, a hand-set `--val` that relies on the kit's internal fill, and no feedback at all when boosting fails on a page the extension cannot touch.
Effort: **S** (6 small tasks, one PR; about 1.5 hours).

## Today

Scanner (`kit-adoption.py`, run 2026-12-11):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |

`kit-audit`: 0 / 0 / 0 / 0 / 0 hand-built; copy "OUT OF DATE, no version stamp". `app-conventions.py` in place: 746 problems, all from the unstamped vendored files; the app's own files give 0. Greps: `style=` 0 in HTML; JS uses `slider.style.setProperty('--val', ...)` (`popup.js:156`, CSSOM, allowed under strict CSP); `on*=` 0; own dialogs/tabs/theme toggles 0; px fonts 0; literal colours 0.

Loading: `vendor/bv/bv.css` + `bv.js` in `<head>` (`popup.html:7-8`); fonts copied; `bv-sync.sh:7` deletes flags, tokens, scoped. `scripts/check.sh` = `qa.sh` only. The repo has `scripts/shots.sh` with stubbed `chrome.*` and a click test.

Kit parts used: `bv-popup`, `bv-popup__head`, `bv-cluster`, `bv-badge` (`--orange`, `--red`), `bv-num`, `bv-btn` (`--icon`, `--sm`), `bv-field`, `bv-split`, `bv-hint`, `bv-group--fill`, `data-bv-tip`, native `input[type=range]`.

Screens looked at (320 px, fullPage, light and dark; playing, muted, hover tooltip, failed injection on a restricted page): `~/.cache/review/adoption/SoundBooster/`. Good in both themes; the orange slider fill, badge colour (orange playing, red muted) and pressed mute button all read clearly. Two things seen: the "Mute" tooltip is cut off by the top edge of the popup (black fragment in `popup-light-playing-tip.png`), and on a restricted page (stub throws "Cannot access a chrome:// URL") the popup shows 500% with an orange badge as if it worked.

## Weaknesses and bad usage

1. **Failure is invisible.** `applyVolumeToPage` (`popup.js:125-151`) awaits `runInActiveTab`, which throws on `chrome://` pages, the Web Store, PDFs and blank tabs; the error is an unhandled promise rejection (seen in the run), while `updateUI` has already moved the slider and badge (`popup.js:174-184`). The user sees 500% and hears no change. This is the kit's "error state" rule in a popup: say it cannot run on this page.
2. **Tooltip clipped at the popup top.** The mute button is in the header (`popup.html:15`) with `data-bv-tip` and no `data-bv-tip-pos`; the kit default is above, which leaves the popup. MineSweeper already uses `data-bv-tip-pos="bottom"` (`MineSweeper/popup.html:58`).
3. **Slider fill set by hand.** `popup.js:156` sets `--val` because bv.js only fills the range on user input. This depends on the kit's internal custom property name; if the kit renames it the fill breaks silently. A programmatic update should be one documented call (K1).
4. **Mute state drawn by swapping two inline SVGs and toggling `hidden`** (`popup.html:16-17`, `popup.js:164-165`), plus a separate `aria-pressed` and `data-bv-tip` update (`popup.js:160-162`). Works; the kit has `data-bv-toggle`/`aria-pressed` behaviour but nothing for swapping an icon by pressed state, so three attributes are kept in sync by hand.
5. **Badge repeats the slider.** `popup.html:14` shows "350%" and the slider's own value is not shown. Acceptable, but the label "Volume" is not tied to the badge (`aria-live` none), so a screen reader hears nothing when a preset is pressed.
6. **Kit copy unstamped and partly deleted** (`scripts/bv-sync.sh:7`); the conventions test cannot be enabled while files listed in `bv.version` are removed (tested on a copy of ColorPicker; same script shape).
7. **Kit checks not wired** (`scripts/check.sh`: `qa.sh` only).
8. **Docs/version drift.** README says v1.1; manifest is 1.4.0. README says `icon.png` but files are in `icons/`.
9. **Manifest permissions broad:** `<all_urls>` plus `webNavigation` and `storage` where `storage` is never used in `popup.js`. Not a kit item; worth a one-line check by the owner.

## Kit gaps

- **K1. Range slider fill API.** Kit today: `--val` is set on `input`; programmatic `slider.value = n` does not refill. Done when `input.dispatchEvent(new Event('input'))` (or a documented `bvRangeFill(el)`) refills, with a demo on the slider component page.
- **K2. Popup tooltip placement.** `bv-popup` should default tooltips inside the popup (bottom for anything in `bv-popup__head`). Done when a header icon button in the popup demo shows its tip fully inside 320 px.
- **K3. Icon swap by `aria-pressed`** (two icons, one shown per state, CSS only), a pattern also useful for SvgMaker's eye/lock toggles. Done when the button component page has a `data-bv-icon-on/off` or two-slot example.
- **K4/K5.** Partial vendoring (`vendor.sh --only`) and a conventions ignore list: see RedirectBlocker report.

## Changes needed

### A. Foundation

1. **Re-vendor** with `vendor.sh`, remove the `rm` line in `scripts/bv-sync.sh`. Done when `vendor/bv/bv.version` exists and `kit-audit.py` says "current".
2. **Wire `app-conventions.py` into `scripts/check.sh`.** Done when an added `style=` fails the check.
3. **Fix README/manifest drift** (version, `icons/`). Done when README matches `manifest.json`.

### B. Popup

4. **Tooltip placement:** add `data-bv-tip-pos="bottom"` to the mute button (`popup.html:15`) and set it in `popup.js:162` is not needed (it keeps the attribute). Done when the hover shot shows the tooltip fully inside the popup in light and dark.
5. **Error state when injection fails.** Wrap `applyVolumeToPage` in try/catch; on failure disable the slider, presets and mute and show `bv-error-text` ("Sound Booster cannot run on this page") or `data-bv-state="error"` on the controls block, and do not move the badge. Done when the stubbed throwing `executeScript` shot shows the message, controls inert, no unhandled rejection in the page errors, and normal pages still work (existing click test passes).
6. **Announce the value:** put `aria-live="polite"` on the badge or `role="status"`. Done when a preset press changes the live region text (checked in the click test).

Optional later: replace `--val` with the kit call after K1, and the icon swap after K3.

## Risks

- Item 5 changes behaviour on pages that today "half work" (for example sites where only some frames accept the script): the all-frames loop (`popup.js:131-150`) already swallows per-frame errors, so only the main-frame failure should flip the error state.
- Not checked: real audio boosting, real tab injection, per-tab state persistence, popup height in a real browser, screen-reader use. Screenshots used a stubbed `chrome.*`.
