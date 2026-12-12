# Kit gaps across the 17 adoption reports

Merged from the "Kit gaps" sections (and gap mentions in "Weaknesses") of the 17 reports, 2026-12-12. Count = number of reports that list the gap. A report that only cites another app's gap does not add to the count (todo-v2 cites the confirm helper for "device revoke", but its own list has no confirm gap, so it is not counted). Ids in the evidence column are the report's own (K or G numbers; "W7" = Weaknesses item 7).

Sorted by count, then kind (bug, missing part, tooling, Compose, docs).

| # | Gap | Kind | Apps that need it | Count | What it must do | Evidence |
|---|---|---|---|---|---|---|
| G1 | Copy field (copyable secret, link, command) | missing part | ColorPicker, hotdrop, todo-v2, cookbook, CastleRun_v2, Moni, sumoduel, tricky-snatchers | 8 | Read-only mono value with a copy button, `data-bv-copy`, `bv:copy` event, "Copied" toast, failure reported; also the lobby template's inert copy button must work | `ColorPicker.md K1`, `hotdrop.md G1`, `todo-v2.md K1`, `cookbook.md G2`, `CastleRun_v2.md K-copy`, `Moni.md K-copy`, `sumoduel.md G2`, `tricky-snatchers.md G8` |
| G2 | Partial vendoring (`vendor.sh --only`, no fonts) | tooling | ColorPicker, MineSweeper, RedirectBlocker, SoundBooster, SvgMaker, rato, cookbook, bonavulpes-site | 8 | Copy only the chosen parts (css, js, tokens, scoped, fonts), write a `bv.version` that lists only those, so the check passes without deleting files or editing `bv.css` | `RedirectBlocker.md K3`, `ColorPicker.md K3`, `MineSweeper.md K5`, `SoundBooster.md K4`, `SvgMaker.md K4`, `rato.md K6`, `cookbook.md G10`, `bonavulpes-site.md K4` |
| G3 | Version / env slot outside the app shell | missing part | todo, todo-v2, cookbook, CastleRun_v2, Moni, sumoduel, tricky-snatchers | 7 | `data-bv-slot="version"` (and `env`) fills from `/version.json` or a build stamp in `bv-footer`, `bv-page-head`, nav footer, on pages with no `bv-app` | `todo.md G2`, `todo-v2.md K2`, `cookbook.md G3`, `CastleRun_v2.md K-version`, `Moni.md K-version`, `sumoduel.md G3`, `tricky-snatchers.md G7` |
| G4 | Conventions ignore list | tooling | ColorPicker, MineSweeper, RedirectBlocker, SoundBooster, SvgMaker, rato | 6 | Skip listed paths (fixtures, old pages, build output) in `app-conventions.py` and say how many were skipped | `RedirectBlocker.md K2`, `ColorPicker.md K3`, `MineSweeper.md K6`, `SoundBooster.md K5`, `SvgMaker.md K3`, `rato.md K5` |
| G5 | Confirm dialog helper | missing part | todo, cookbook, Moni, sumoduel, tricky-snatchers | 5 | `bvConfirm(message, { confirm, danger })` returns a Promise, busy state, focus back to the trigger; a "with reason" text variant (cookbook's `prompt()`) | `todo.md G1`, `cookbook.md G1`, `Moni.md K-confirm`, `sumoduel.md G1`, `tricky-snatchers.md G4` |
| G6 | Dense / media list rows | missing part | SvgMaker, todo-v2, cookbook, Moni, bonavulpes-site | 5 | A list row (leading icon, thumb or chip, 2-line clamped text, status, 1-2 trailing icon buttons) that stays on one line at 390 px | `SvgMaker.md K2`, `todo-v2.md K3`, `cookbook.md G4`, `Moni.md K-rows`, `bonavulpes-site.md K3` |
| G7 | Popup template and popup sizing | missing part | ColorPicker, RedirectBlocker, rato, MineSweeper | 4 | Popup section in `templates.html` (head, setting row, empty state, inline error, tabs, banner, progress) at 320 and 400 px; documented size limits and a `--bv-popup-height` twin | `ColorPicker.md K5`, `RedirectBlocker.md K4`, `rato.md K7`, `MineSweeper.md K3` |
| G8 | Tabs for apps that render their own panels | missing part | rato, CastleRun_v2, cookbook | 3 | `bv-tabs` sets `aria-selected`, `aria-controls`, `hidden` itself and fires `bv:select`; documented pattern when a framework re-renders (focus kept) | `rato.md K3`, `CastleRun_v2.md K-tabs-render`, `cookbook.md W10` |
| G9 | Colour swatch | missing part | ColorPicker, Moni, sumoduel | 3 | Round or square chip whose colour comes from `--bv-swatch` or `data-color` (set via CSSOM, CSP-safe), with selected and locked states | `ColorPicker.md K2`, `Moni.md K-swatch`, `sumoduel.md G6` |
| G10 | Countdown timer | missing part | tricky-snatchers, CastleRun_v2, sumoduel | 3 | `bv-timer` or `data-bv-countdown` on `<time>`: ring or text, urgent state, `role="timer"`, `bv:expire`; relative-time format via `bvFormat` | `tricky-snatchers.md G1`, `CastleRun_v2.md K-timer`, `sumoduel.md G10` |
| G11 | In-page toast in a content script / shadow root | missing part | RedirectBlocker, rato | 2 | A kit toast (or `bv-inpage.js` / documented `bv-scoped.css` recipe) that works in a shadow root with `:host` tokens, font and colour-scheme | `RedirectBlocker.md K1`, `rato.md K1` |
| G12 | Toast with action (undo) and update-in-place key | missing part | cookbook, bonavulpes-site | 2 | `bvToast(msg, { action, key })`, longer timeout while an action exists, same key replaces instead of stacking | `cookbook.md G6`, `bonavulpes-site.md K1` |
| G13 | Bar / line chart from a plain array | missing part | rato, Moni | 2 | Compact chart from `{ labels, series }` (no table), heights set without `style=`, token colours; fits 380 x 56 px | `rato.md K2`, `Moni.md K-chart` |
| G14 | Identity colour token for avatar, seat, dot | missing part | tricky-snatchers, CastleRun_v2 | 2 | Public token (`--bv-avatar-ring` / `--bv-seat-color`) plus a `bv-dot`, so per-player colour needs no `style=` | `tricky-snatchers.md G3`, `CastleRun_v2.md K-identity` |
| G15 | Media choice cards / avatar picker | missing part | tricky-snatchers, sumoduel | 2 | `bv-choice` with an image slot, selected, locked and disabled states, radio-group keyboard semantics | `tricky-snatchers.md G2`, `sumoduel.md G11` |
| G16 | XML theme for Android windows and splash | Compose | todo-v2, bicharada | 2 | `Theme.Bv` XML (`values/`, `values-night/`) generated from the tokens, so native Activities need no custom colours | `todo-v2.md K5`, `bicharada.md K5` |

## Single-app gaps (count 1)

Bugs first.

| Gap | Kind | App | What it must do | Evidence |
|---|---|---|---|---|
| `bv-code` overflows and is documented two ways | bug in the kit | hotdrop | `bv-code__text` must not widen the container at 320 px; docs and lobby template agree | `hotdrop.md G2` |
| Touch targets below 44 px at 390 px (if confirmed) | bug in the kit | Moni | Kit controls meet 44 px on coarse pointers so apps stop restyling `.bv-btn/.bv-input`; check first | `Moni.md K-touch` |
| Wrapping tag/chip row clipped by next block (check if kit bug) | bug in the kit | sumoduel | `bv-cluster` of badges wraps with a gap and no clipping | `sumoduel.md G7` |
| Light-only / named theme must be a pure token change (verify) | bug in the kit | sumoduel | If a derived token still flips on a dark phone, file it with the token name | `sumoduel.md G12` |
| Slider fill does not refresh on programmatic `value =` | bug in the kit | SoundBooster | `input` event or `bvRangeFill(el)` refills | `SoundBooster.md K1` |
| Popup tooltips clip at the top edge | bug in the kit | SoundBooster | Tooltips in `bv-popup__head` default to bottom | `SoundBooster.md K2` |
| Responsive gate for worker apps | tooling (kit repo) | hotdrop (todo too) | `check.sh` runs the gate for worker kind | `hotdrop.md G4` |
| Scanner misses `style=`, JS-built dialogs, missing states, hand-drawn provider buttons, long nav | tooling | todo-v2 | `kit-adoption.py` counts them | `todo-v2.md K6` |
| Generated component pages lack the kit shell | tooling | ui-site | Generator change | `ui-site.md K6` |
| Tune layout primitives without `style=` | missing part | ui-site | Size steps or `data-bv-<name>` turned into custom properties | `ui-site.md K1` |
| Compact stat, self-alignment utilities, skeleton sizes | missing part | ui-site | `bv-stat--sm`, `bv-self-*`, `bv-skeleton--line/--title` | `ui-site.md K2, K3, K4` |
| Sprite snippet with no `style=` | docs | ui-site | Use `bv-sr-only` and attribute fill | `ui-site.md K5` |
| Editor workspace shell (rail, canvas, inspector, status bar) | missing part | SvgMaker | `templates.html` "editor" template, phone inspector sheet | `SvgMaker.md K1` |
| Property row (label, control, unit) | missing part | SvgMaker | `bv-prop` / form row with a counted label | `SvgMaker.md K5` |
| Large icon button | missing part | SvgMaker | `bv-btn--lg` or token instead of overriding private `--_h` | `SvgMaker.md K6` |
| Tooltips on touch undocumented | docs | SvgMaker | Document long-press or tap behaviour | `SvgMaker.md K7` |
| Icon swap by `aria-pressed` | missing part | SoundBooster | CSS-only two-icon toggle | `SoundBooster.md K3` |
| Compact readout (icon + tabular number) | missing part | MineSweeper | `bv-readout` | `MineSweeper.md K1` |
| Roving-tabindex grid | missing part | MineSweeper | `data-bv-grid` arrow-key focus, Enter/Space | `MineSweeper.md K2` |
| Categorical data colours (`--bv-cat-1..8` or confirm `--bv-chart-*`) | missing part | MineSweeper | Named token set for tile numbers | `MineSweeper.md K4` |
| Landing / install page template | missing part | hotdrop | `templates.html` "landing" (hero, steps with snippet, footer) | `hotdrop.md G3` |
| Filter bar (seg + select + search) at 390 px | missing part (decide first) | todo | Compact filter row or "use `bv-disclosure`" | `todo.md G3` |
| Leading-checkbox list row | docs | todo | Documented `bv-check` row pattern | `todo.md G4` |
| Media card (image, tag, action) | missing part | cookbook | `bv-card--media` | `cookbook.md G5` |
| States inside dialogs and sheets | missing part | cookbook | `data-bv-state` works in dialog/sheet body | `cookbook.md G7` |
| Sheet header with close, no JS | missing part | cookbook | `bv-sheet__head` | `cookbook.md G8` |
| Toggle chips and filter-count button | missing part | cookbook | Removable and selectable chips | `cookbook.md G9` |
| Semantic `--bv-status-*` tokens (danger shows as black in cookbook's theme) | missing part (ask user) | cookbook | Status colours that survive a base-tier retheme | `cookbook.md (last bullet)` |
| Closable, draggable tab | missing part (ask user, likely stays app) | bonavulpes-site | `bv-tab--closable`, `bv:close`, `bv:reorder` | `bonavulpes-site.md K2` |
| Lobby ready/away/bot seats | missing part | CastleRun_v2 | `bv-seat` states, Start gated on ready | `CastleRun_v2.md K-lobby` |
| Segmented control documented as radio-like | docs | CastleRun_v2 | Name it, `bv:select` on change | `CastleRun_v2.md K-seg` |
| Non-modal docked sheet | missing part (or say keep in app) | CastleRun_v2 | Documented non-modal sheet | `CastleRun_v2.md K-sheet-snap` |
| React/TanStack Query states recipe | docs | Moni | `data-bv-state` + `bv:retry` example | `Moni.md K-states` |
| Money input | missing part (ask first) | Moni | `bv-input--money`, decimal keypad | `Moni.md K-money` |
| Context/member switcher in the shell | missing part or docs | Moni | `bv-menu` + `bv-avatar` pattern or slot | `Moni.md K-shell-switcher` |
| Two-level combobox with inline create | docs | Moni | Confirm `bv-combo` supports it | `Moni.md K-combo` |
| Ink (dark) high-emphasis button | missing part (user decision: one style rule) | sumoduel | Variant or use `--primary` | `sumoduel.md G4` |
| Many-tab rail (18 tabs) | missing part | sumoduel | Wrapping or vertical `bv-tabs` | `sumoduel.md G5` |
| Current table row and stat note | missing part | sumoduel | `aria-current` row style, muted note under stat | `sumoduel.md G8` |
| Centred cluster and `dl` style | missing part | sumoduel | `bv-cluster--center`, documented `dl` | `sumoduel.md G9` |
| Neutral and large static banner | missing part | tricky-snatchers | `bv-banner--neutral`, `--lg` no close | `tricky-snatchers.md G5` |
| Bottom tab bar for in-page views | question | tricky-snatchers | Likely `bv-app__nav` with hash links | `tricky-snatchers.md G6` |
| `BvSeg` in Compose | Compose | bicharada | Segments, `Role.Tab`/`RadioButton` | `bicharada.md K1` |
| Provider sign-in button in Compose | Compose | bicharada | `BvProviderButton` | `bicharada.md K2` |
| Progress and spinner in Compose | Compose | bicharada | `BvProgress`, `BvSpinner` (ask user) | `bicharada.md K3` |
| Themed dialog in Compose | Compose | bicharada | Decision: use `AlertDialog` with `BvTheme` or add part | `bicharada.md K4` |
| Text field and form screen in Compose | Compose | todo-v2 | `BvTextField` | `todo-v2.md K4` |

## Not kit gaps (app content or app art)

- Game boards, maps and canvases (mansion map, Pixi board, arena, venues, wrestlers, HUD, fog/replay, MineSweeper tiles, board overlay badges and zoom bar): game content, kept in the app on tokens (`tricky-snatchers.md`, `CastleRun_v2.md`, `sumoduel.md`, `MineSweeper.md`).
- Page-turning Book, print layout, QR, recipe photo layouts, cloth/foil cover (`cookbook.md`): app art.
- Emoji as game art (`MineSweeper.md W3`): the user's emojis-to-real-art task.
- Gemstone themes, budget/envelope forms, receipt OCR (`Moni.md`): tokens, kit parts compose them, or app logic.
- Launcher/desktop shell (`bonavulpes-site.md K5`): app content.
- Bilingual `.ja/.en` system (`sumoduel.md`): game content.
- Card-box gradient art (`rato.md K4`), "Main thing" card (`todo-v2.md K7`), `bv-source` cue (`todo-v2.md K8`, the kit already has it).

## Already handled

- Copy behaviour and `bv-code` overflow (G1, `hotdrop.md G2`): kit bug PR in progress.
- Partial vendoring (G2) and the conventions ignore list (G4): merged in #28.
- Scanner blind spots (`todo-v2.md K6`): task #508.
- Template responsive gate for worker apps (`hotdrop.md G4`): task #505.
