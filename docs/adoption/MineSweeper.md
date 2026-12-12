# MineSweeper: kit adoption report (2026-12-11, kit 1.0.0-alpha)

Summary: The menu screen is a good kit user (mode group, choice cards, sliders, big primary button). The game screen is almost all app CSS by design (square and hex tiles, readouts) and must stay as the user loves it. The real gaps are structural: stale unstamped kit copy, the game cannot be played without a mouse, there is no sound control, no win/loss feedback through the kit, and the popup is a fixed 780 x 560 box that the hard board overflows.
Effort: **M** (11 small tasks in 2 PRs; about half a day). The tile look is out of scope (user rule: hex tiles stay a 1:1 translation of the square tiles).

## Today

Scanner (`kit-adoption.py`, run 2026-12-11):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 8 | 43 | 16 | 4 | 0 | 0 | 0 | 0 | 3 |

`kit-audit`: 0 overrides / 0 important / 0 inline / 0 colours / 40 hand-built (32 `.tile`, 8 `.reset-btn`/`.back-btn`: the scanner matches names, these are game parts, not kit duplicates). `app-conventions.py` in place: 750 problems, 4 real (all in `scripts/shots.mjs:52,65`, test strings with `style=`), the rest from the unstamped vendored `bv.css`. Own CSS: `game.css` 97 lines; px font sizes `game.css:40` (14px) and `:77` (12px); raw palette tokens `--bv-blue/green/red/orange` 16 times in the number colours (`game.css:41-46`); many fixed px (tile 20px, hex 24x28, setup 400px, popup width 780px via `--bv-popup-width`, `min-block-size: 560px`).

Loading: `vendor/bv/bv.css` only, no `bv.js` (`popup.html:8`); `bv-sync.sh:7` deletes `bv.js`, tokens, scoped. `scripts/check.sh` = `qa.sh` + `scripts/test.sh` (Playwright game harness; checks modes, difficulties, flags, chord, loss, win, reset, fox faces, number contrast). No kit checks. No CSP set (MV3 default).

Kit parts used: `bv-popup`, `bv-popup__head`, `bv-field`, `bv-group` (+ `--fill`), `bv-choices`/`bv-choice`, `bv-stack`, `bv-btn` (`--primary`, `--lg`, `--icon`), `bv-card`, `data-bv-tip` (+ `-pos`), native range inputs.

Screens looked at (780 x 560 popup size, light and dark: menu, custom sliders, easy squares after a click, a flag, medium hex, hard hex, hard squares): `~/.cache/review/adoption/MineSweeper/`. The menu is clean. The game header (back, mine count, fox, timer) reads well. In dark the unrevealed squares are near-black with strong outlines; numbers are readable. Hard hex makes the document 780 x 585 (scroll height 585 > the 560 minimum), which is tight against Chromium's 600 px popup cap.

## Weaknesses and bad usage

1. **Tiles are mouse-only `div`s.** `popup.js:263-284` (`createSquareTile`/`createHexTile`) use `div` with `click` and `contextmenu`; measured: no `tabindex`, no `role`, no `aria-label` on a tile. Keyboard users and touch/trackpad users without a right button cannot flag. There is no flag mode. a11y, and it is the main interaction of the app.
2. **Win/loss and state have no kit feedback.** The fox face (`data-face`) and counters are the only signal; no `bvToast`, no `role="status"` live text for "You won in 41 s" / "Boom", no best-time. The readouts have `role="status"`/`role="timer"` (`popup.html:61,68`); I have not verified what a screen reader says on a win or loss, but nothing announces the result.
3. **Emoji as game art:** `💣` and `🚩` (`popup.js:320,328`), `🦊` fallback (`popup.html:66`). The user's direction is "emojis -> real art"; tile content looks different per OS. The kit has no game-art parts; treated as the app's art task, not a kit gap.
4. **No sound control.** Four `Audio` objects (`popup.js:16-21`) play on every action; there is no mute, no remembered choice. Meme clips of unclear licence (README, CLAUDE.md) ship in `sfx/`. Needs a switch (`bv-switch` / `bv-setting`) and storage.
5. **Own aria-pressed wiring for the mode group** (`popup.js:44-50`): a manual loop that sets `aria-pressed` on both buttons. The kit's `data-bv-single` group does this (and fires `bv:select`) but `bv.js` is not loaded. Same for the sliders' orange fill (`popup.js:120-122`, `--val`).
6. **Fixed popup size and px sizes.** `game.css:2` sets popup width 780px and `min-block-size:560px`, `.setup` 400px, `.game-header` `min-inline-size:420px`. Hard hex is 585 tall. There is no scale: the kit's `--bv-scale` knob is unused, so a user who raises browser zoom, or a tablet, gets clipped boards. px fonts at `game.css:40,77`.
7. **Raw palette in app CSS** (`game.css:41-46`): number colours use `--bv-blue/green/red/orange` directly. The kit forbids raw palette use in kit CSS and its review rule says the same for apps; semantic equivalents are `--bv-info`/`--bv-success`/`--bv-danger`/`--bv-warning`-style tokens (check names in the token table). This is the one place the app breaks the token tiers.
8. **`:root` redefinitions inside the app** (`game.css:37,72`): `--tile-up`, `--hx-down`, `--hw` and so on are app tokens, which is fine, but declared in two blocks and with `light-dark` built from kit tokens; keep as is and name them in one block.
9. **Kit copy unstamped, files deleted** (`scripts/bv-sync.sh:7`); conventions test cannot be turned on (tested: `app-conventions.py` reports deleted listed files).
10. **Test script trips the conventions test** (`scripts/shots.mjs:52,65`).
11. **Setup screen has no state memory.** Mode and difficulty reset to Squares/Easy each time the popup opens (state is in JS only); a returning player re-picks every time. Small, but it is the first thing the user feels.

## Kit gaps

- **K1. Game/board parts are not kit parts and should stay in the app,** but the app needs from the kit: a **status/result part** (win/lose message inside a page, with time) and a **counter readout** (`bv-stat`-like, big tabular number with icon). Kit today: `bv-stat` (wide card) and `bv-badge`. Done when a compact `bv-readout` (icon + tabular number, sunken background) exists in the stat component page.
- **K2. Roving-tabindex grid behaviour** (arrow keys move focus in a grid of buttons, Enter/Space activates, a modifier key or long-press for the secondary action). Kit today: none. Needed for any board. Done when `data-bv-grid` on a container makes its children focusable by arrow keys, with a demo.
- **K3. Popup sizing for large popups** (documented sizes: 320 default, how to go wide, max 800 x 600). Done when `bv-popup` docs state the limits and `--bv-popup-width` accepts a `--bv-popup-height` twin.
- **K4. Semantic status colours as tokens usable for data colours** (the number palette uses raw blue/green/red/orange): `--bv-chart-1..6` exist for charts; confirm they are acceptable for tile numbers or add `--bv-cat-1..8`. Done when the token table lists a named set and the app can drop raw palette use.
- **K5/K6.** Partial vendoring and conventions ignore list (see RedirectBlocker report).

## Changes needed

### A. Foundation (PR 1)

1. **Re-vendor** with `vendor.sh` and remove the `rm` line in `scripts/bv-sync.sh`; also vendor `bv.js` (needed by item 6). Done when `vendor/bv/bv.version` exists and `kit-audit.py` says "current".
2. **Wire `app-conventions.py` into `scripts/check.sh`** and mark or exclude `scripts/shots.mjs` lines (K6 or a `bv-conventions-ok` comment). Done when it prints `ok`.
3. **Replace raw palette in the number colours** (`game.css:41-46`) with the tokens from K4 (or the semantic status tokens) without changing how any number looks (compare the number-contrast test and shots). Done when `kit-adoption.py` section 5 shows 0 raw palette and `scripts/test.sh` passes.

### B. Menu and settings (PR 1)

4. **Load `bv.js` and use `data-bv-single`** on the mode group; delete the manual loop (`popup.js:44-50`) and the `--val` call (`popup.js:120-122`) if K-slider-fill (see SoundBooster K1) is in, else keep it with a `// kit:` comment. Done when picking Hexagons still changes `gameState.mode` (existing test) and fires `bv:select`.
5. **Remember the last mode and difficulty** in `chrome.storage.local` (needs the `storage` permission) or `localStorage` (no permission; use that). Done when reopening the popup shows the last choice.
6. **Sound switch** in the menu: a `bv-setting` row with `bv-switch`, saved with item 5, gating the four `Audio` plays. Done when a muted game plays nothing (test counts `play()` calls) and the switch state survives reopening.

### C. Game screen (PR 2)

7. **Keyboard play.** Give each tile `role="button"`, `tabindex` (roving), an `aria-label` ("Row 3, column 4, hidden / flagged / 2"), arrow-key movement, Enter/Space = reveal, `F` or Shift+Enter = flag. Use K2 when it exists. Done when a Playwright test plays a short game with the keyboard only and the existing mouse test still passes; tile look unchanged (compare shots).
8. **Flag mode button** for touch and trackpad (a pressed icon button in the header, `aria-pressed`). Done when a tap in flag mode flags and unflags, and the header looks the same width at 780 px.
9. **Result feedback.** On win/loss show a `bvToast` ("Cleared in 41 s" / "Boom") and set a polite live region. Done when the win and loss tests see the toast.
10. **Size to the popup.** Replace `min-block-size:560px` and fixed widths with `--bv-popup-width` tokens and let the board scale for hard hex so the document stays at or under 560 px tall; keep tile proportions. Done when the hard hex screenshot has scroll height <= 560 at 780 wide (user check: tiles must look identical to today at medium).
11. **Real art for bomb and flag** (replacing `💣`/`🚩`). Needs art from the user; leave a task for him. Done when two PNG/SVG assets are used and the test's `.bomb`/`.flagged` hooks still pass.

## Risks

- **User look rule:** the square tiles are the reference; hex must remain a 1:1 translation. Items 3, 7, 10 must be compared with before shots by eye; do not accept a pixel diff alone.
- Item 6 uses meme sounds of unclear licence; removing them is a user decision.
- Item 10 touches the hex geometry variables (`--hw/--hh/--hoff`); any rounding change will show up as hex gaps.
- Not checked: real sound, real right-click in a Chromium popup (contextmenu is stubbed by Playwright's right click), touch play, the 600 px popup cap in a real browser, winning/losing screens (not driven in these shots), screen-reader use.
