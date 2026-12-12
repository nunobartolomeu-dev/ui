# ColorPicker: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: A 41-line popup on kit parts (popup shell, select, block button, input group, tooltip, toasts) with a 3-rule `app.css` that uses kit tokens only. It looks right in both themes. The real problems are a stale unstamped kit copy, one hand-built row class, no empty/error handling beyond a toast, and a colour converter that gives wrong OKLCH numbers.
Effort: **S** (7 small tasks, one PR; about 2 hours). The swatch is a content part with no kit equivalent.

## Today

Scanner (`kit-adoption.py`, run 2026-12-11):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 5 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 3 |

`kit-audit`: 0 overrides / 0 important / 0 inline / 0 colours / 1 hand-built (`.cp-row`, `app.css:4`, a two-column grid) / vendored copy out of date (no version stamp). `app-conventions.py` in place: 746 problems, all from the unstamped vendored `bv.css`/`bv.js` (scanned as app files); the app's own files give 0. Greps: `style=` in HTML 0; `on*=` 0; JS writes `swatch.style.background = rgb(...)` (`popup.js:56`, a CSSOM write, allowed by a strict CSP, but a literal colour built in JS); own dialogs/tabs/toggles 0; px fonts 0 (`app.css` uses `--bv-text-sm`); `block-size: 80px` fixed height (`app.css:2`).

Loading: `vendor/bv/bv.css` + `vendor/bv/bv.js` (`popup.html:7,38`), fonts copied; `bv-sync.sh` deletes `flags`, `bv-tokens.css`, `bv-scoped.css`. `scripts/check.sh` = `qa.sh` only; there is a `scripts/click-test.sh` and `shots.sh` (stubbed EyeDropper) that already click every control. No CSP set (MV3 default applies).

Kit parts used: `bv-popup`, `bv-popup__head`, `bv-btn`, `bv-btn--primary`, `bv-btn--block`, `bv-input-group`, `bv-input`, `data-bv-tip`, the native `select` as kit-styled, toasts through `bvToast`.

Screens looked at (320 px, fullPage, light and dark: empty, picked, OKLCH, CMY, copy toast, no-EyeDropper error): `~/.cache/review/adoption/ColorPicker/`. Clean and compact. Two visible issues: with nothing picked the swatch is a cream box that looks like an empty value rather than "no colour yet", and the error toast (two lines) sits over the Pick button inside the 270 px popup.

## Weaknesses and bad usage

1. **Wrong OKLCH output.** `popup.js:81` is a placeholder, not a conversion: `l` from a linear mix, `c = l*0.4`, `h = 50` constant. A blue (#3a7bd5) shows `oklch(0.212, 0.085, 50)` (real is about 0.58 0.15 260). It copies silently as a valid-looking colour. CMY (`popup.js:78`) returns raw fractions with 15 decimal digits in the output string (`popup.js:47`). Correctness, not the kit; the user would paste wrong colours into CSS.
2. **No "nothing picked" state.** The output box is empty with a placeholder (`popup.html:33`), the swatch is `--bv-bg` (`app.css:2`), and Copy does nothing when empty (`popup.js:61`, silent). The format select changes nothing visible until a colour exists. Kit rule: empty state should say what to do (`data-bv-state="empty"` or a hint).
3. **Hand-built row class `.cp-row`** (`app.css:4`, `popup.html:12`): a `grid-template-columns: auto 1fr` row. Kit has `bv-cluster` / `bv-form-row`; the scanner flags it. Small, but it is the one non-kit layout.
4. **Swatch is app-only CSS built from raw rgb in JS.** `app.css:2` plus `popup.js:56` (`style.background = rgb(r,g,b)`). The kit has no colour-swatch part, so this is a gap, not a violation, but the colour should be passed through a custom property (`--swatch`) rather than a literal `background` string.
5. **Mono input styled in app CSS** (`app.css:3`: font family, size, padding on `.cp-output`). Kit tokens only, but it is a kit-input restyle by class (`bv-input` is not touched; `.cp-output` is the app's own), so the scanner passes it. A kit `bv-input--mono` / `bv-code` field would remove it (K1).
6. **Error toast covers the controls** (`popup.js:22`). In a 320x270 popup the toast stacks at the top over the button the user just pressed. Use an inline `bv-error-text` or a page banner (`bvBanner`) in the popup, which is the kit's guidance for notices.
7. **Number formatting is hand-written** (`popup.js:69-81`, scanner "own number formatting"): four near-duplicate converters with `Math.round` and `.toFixed`. Not a kit matter (`bvFormat` formats localised numbers, not colour spaces); listed so nobody expects the kit to replace it.
8. **Kit copy unstamped, files deleted by `bv-sync.sh:8`**, conventions test cannot be turned on (tested: any deleted file listed in `bv.version` fails the check). Same as every extension.
9. **Stale artefact in the repo**: `colorpicker-1.2.0.zip` next to the 1.3.0 manifest. Housekeeping.
10. **Select has no explicit kit class** (`popup.html:13`); it works because the kit styles bare `select`. `aria-label="Format"` present, good.

## Kit gaps

- **K1. Mono value field + copy** ("read-only code value with a copy button"): `bv-input` with `--mono`, or a `bv-code` copy part with a `bv:copy` event and the "Copied" toast built in. Same need in todo-v2 (device key). Done when the component page shows it in a 320 px popup in light and dark.
- **K2. Colour swatch** (a bordered, shadowed chip whose colour comes from `--bv-swatch` or `data-color`, set by bv.js through the CSSOM). Done when `bv-swatch` exists, takes `data-color`, and works under `style-src 'self'`.
- **K3. `vendor.sh --only`** (partial vendoring), and **K4. conventions-ignore** (see RedirectBlocker report): needed here as well.
- **K5. A popup template** with an empty state and an inline error line at 320 px.

## Changes needed

### A. Foundation

1. **Re-vendor** with `vendor.sh`; remove the `rm` lines from `scripts/bv-sync.sh` (or use K3 when it exists). Done when `vendor/bv/bv.version` exists and `kit-audit.py` says "current".
2. **Wire the conventions test** into `scripts/check.sh` (`python3 -I vendor/bv/app-conventions.py .`). Done when an added `style=` fails `scripts/check.sh`.
3. **Remove `colorpicker-1.2.0.zip`** (an untracked build artefact) if the user agrees. Done when the file is gone from the working tree (it is currently untracked).

### B. Popup

4. **Empty state.** Show a short hint under the swatch or in the output until a colour is picked ("Pick a colour from the page"); disable Copy and the format select until then. Done when the empty screenshot shows the hint and Copy is disabled; click test still passes.
5. **Replace `.cp-row`** with kit layout (`bv-cluster` or `bv-form-row`) and delete the rule from `app.css`. Done when `kit-adoption.py` section 4 shows 0 hand-built and the popup looks the same at 320 px.
6. **Swatch colour via a custom property**: `swatch.style.setProperty('--swatch', ...)` and `background: var(--swatch, var(--bv-bg))` in `app.css` (or K2 when it ships). Done when no `style.background` remains in `popup.js` and the swatch still changes.
7. **Eyedropper error as an in-popup notice**, not a toast over the button: `bv-error-text` under the button, cleared on the next pick. Done when the no-EyeDropper shot shows the message without covering a control.
8. **Fix OKLCH and CMY output** (convert properly through linear sRGB, round to 3 decimals; CMY as percent). Done when #3a7bd5 gives `oklch(0.58 0.15 260)` within rounding, white gives `oklch(1 0 0)`, and the click test checks both. This is a bug fix outside the kit; the user may want it on its own PR.

## Risks

- Item 8 changes output the user may already rely on (the wrong values were being copied); decide whether to fix silently or note it in the changelog.
- Dark-mode swatch: `--bv-bg` placeholder is near-panel colour in dark; check after item 4.
- Not checked: the real EyeDropper (stubbed), copy to clipboard in a real extension popup, popup height behaviour when the select list opens (native list not shown in headless shots), screen-reader use.
