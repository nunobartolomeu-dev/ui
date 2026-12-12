# bicharada: kit adoption report (2026-12-12, kit 1.0.0-alpha, Compose twin)

Summary: Bicharada (Kotlin Multiplatform Compose: the Android app and the wasm web game share one `Ui.kt`, 957 lines) wraps its UI in the kit's `BvTheme` but **uses no kit component and none of the kit's tokens**: the visible look is its own Material 3 theme (green palette, Baloo 2 + Atkinson fonts, pill buttons, soft cards) built from `Theme.kt`, with every part (button, card, page bar, segmented control, language flags, switches, settings, leaderboard, stat tiles, dialogs) hand-written next to the board. The vendored Compose copy is also stale (5 of the kit's 9 files). The kit's twin has parts for almost all of those screens already; one (segmented control) is still "planned" and was written for this app.
Effort: **L** (22 small tasks in 3 PR chunks, about 2 long Sonnet days). Compose + Gradle + wasm builds are slow, every screen needs a looked-at screenshot (web build in Chromium, or the emulator), and the **look changes** (pill and soft shadows to the kit's outlines and hard shadows): the user must approve before the parts chunk. The game content (board, tiles, animals, rich clue text) stays app code on purpose.

## Today

Scanner (`python3 -I scripts/kit-adoption.py ~/personal/bicharada`, 2026-12-12; the table is meaningful only for section 1, 3 and 4: it has no Compose view of the rest):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 3 | 1 | 18 | 0 | 0 | 0 | 1 | 1 | 0 | 4 |

Reading it: "1 part used" is `BvTheme` (`Theme.kt:19`, `:80`); "3 screens" is the scanner guessing from names (`Page`, `SettingsScreen`, `openPage`): there are 5 real screens (`Screen.WELCOME, HOME, PLAY, STATS, SETTINGS` in `Ui.kt:106-110`) plus 4 dialogs; "own CSS 18" and "gaps 4" are the 2 web pages (`site/privacy.html`, `site/android/index.html`, one `<style>` each, 80 lines together) and the Ktor/wasm platform file, not Compose findings. Web pages are the web rules' business and are not judged here. The scanner **cannot see Compose findings**: hard-coded `Color(0x...)` (4 in `Ui.kt`), `.dp`/`.sp` literals (140 and 41), `RoundedCornerShape(N.dp)` (20), Material components used directly, parts that have a kit twin. Those counts below are mine, from greps.

Kit copy: `shared/src/commonMain/kotlin/com/bonavulpes/ui/` has `BvComponents`, `BvControls`, `BvModifiers`, `BvTheme`, `BvTokens` (5 files, 519 lines), all different from the kit's; the kit's `compose/src/com/bonavulpes/ui/` has those plus `BvAppParts`, `BvDataParts`, `BvGameParts`, `BvLanguagePicker` (9 files, 1836 lines). `BvTokens.kt` has 179 lines against 320 (231 diff lines: no tint/shade tokens, no `BvShape` steps used by the newer parts). No version stamp, so the copy cannot be verified. Re-vendor is one command, `scripts/bv-sync.sh` (calls `ui/scripts/vendor-compose.sh`), which was last run against an older kit. Loaded via `BicharadaTheme(dark)` in `MainActivity.kt:27` (Android) and `wasmJsMain/Main.kt` (web).

Theme: `Theme.kt:56-82` builds a `Palette` (22 colours: bg, surface, surface2, ink, muted, line, primary, danger, good, 8 area colours, 6 ground colours; light and dark), a hand-made Material 3 `ColorScheme`, its own typography (Atkinson body 17 to 18 sp, Baloo 2 display) and then calls `BvTheme(dark = dark)` with the **default** kit colours and fonts, and puts its own `MaterialTheme` inside, which wins (comment at `Theme.kt:80`: "BvTheme only provides Bv.* tokens, the app's MaterialTheme wins"). So `Bv.colors`, `Bv.shape`, `Bv.fonts` exist in composition but nothing reads them: zero uses of `Bv.` in the app.

Screens looked at (`~/.cache/review/adoption/bicharada/`): the **live web build** https://bicharada.bonavulpes.com in Chromium (Playwright in Docker, audio muted, Supabase blocked, never solved anything): welcome, home (guest), settings, tutorial play screen; phone 390x844 and desktop 1440x900, light and dark where it reached (welcome and home in all four modes; settings in light and dark; the tutorial in light and dark; stats only partly, my click navigated away: not a finding). Canvas-rendered, so no DOM and no accessibility tree to read; interaction was by coordinates. Not the Android build (the emulator script `scripts/emulator.sh` needs a booted AVD: not run), and not `compose-preview.sh` (it renders the kit's own preview module, not this app's screens). What I saw:
- **Welcome**: language row of 4 flag tiles (own `Flag`, `Ui.kt:243`; selected one has a pale-green pill), turtle logo, tagline, white outlined "Sign in with Google" pill and a tonal "Play as guest" pill. Phone: the language row wraps into 2 rows of 2; desktop: it is a 560 dp column in the middle (`Ui.kt:101`), fine. Both schemes coherent.
- **Home**: header (logo, title, stats and settings icon buttons), a mint "Tutorial" card with a leading circle icon, a "Daily puzzle" card with a lock, a 4-segment difficulty control showing "0/100" under each, an "Endless" row, a 5-column grid of 100 level tiles with lock icons. Reads well and is consistent, but it is a different design language from the kit: pills and soft rounded cards (20 dp radius, no outline, no shadow) where the kit has chunky outlines and a hard offset shadow; flat green where the kit has orange; Baloo 2 where the kit has Fredoka (both round display faces, so it looks close).
- **Settings**: stacked white cards: language as a radio list with flags, appearance as a segmented control, sounds and vibration as two switches, account with the Google button, version row. This is `BvSettingsGroup`/`BvSettingRow`/`BvChoice`/`BvSwitch`/`BvLanguagePicker` territory, hand-built.
- **Tutorial/play**: the board (canvas-like tiles with area labels and terrain colours), animal chips, action buttons (Notes, Hint, Clear, Check) and a 3-tab panel (Clues, Animals, Rules). Content-heavy and good; the panel's tab control is the same hand-built `Segmented`.
- No overflow, clipping or contrast failure seen in the shots I reached. Dark mode is deep green-black with mint accents (not the kit's neutral dark grey).
- Not seen: the solved screen and leaderboard, the stats screen, the four dialogs (sign-in prompt, update, daily, intro), landscape, tablet widths, TalkBack, large text.

## Weaknesses and bad usage

Worst first, judged against the Compose parts and the README parity table.

1. **The kit's tokens exist but nothing reads them, and the app's palette sits beside them.** `Theme.kt:56-82` defines a parallel `Palette` and an own Material scheme; `BvTheme(dark = dark)` is given no `colors`/`fonts`/`shape` (`Theme.kt:80`). Apps may change colours and fonts, but through the kit's tokens (`BvTheme(colors = ..., fonts = ...)`), not by shadowing them. Result: a kit change never reaches this app, and the app's "brand" colours cannot be reused by a kit part. Consistency, theming.
2. **Nothing from the kit is used though the twin covers most of the screens.** Hand-written equivalents: `Btn` (`Ui.kt:177`, filled or tonal pill) for `BvButton`; `Card` (`:193`, 20 dp surface) for `BvCard`; `TopBar` (`:217`) for `BvPageHead`; `Flag` (`:243`) for `BvFlag`; the settings language list (`:902-911`) for `BvLanguagePicker`/`BvChoice`; `Switch` rows (`:922-927`) for `BvSwitch` in `BvSettingRow`; stat tiles on the stats screen (`:872-880`) for `BvStat`; the leaderboard rows (`:695-718`: medal emoji, rank number, you-highlight) for `BvRankRow`/`BvPodium`; the loading and "offline" lines (`:700-701`, `:124`, `:148`) for `BvLoadingState`/`BvEmpty`/`BvErrorState`. Parity table says all of these have a twin.
3. **Stale, unstamped, partial kit copy.** 5 of 9 files; the twin's newer parts (`BvLanguagePicker`, `BvRankRow`, `BvPodium`, `BvStat`, `BvSkeleton`, the four states) are not in the repo. `scripts/bv-sync.sh` is right; it has not been rerun, and `scripts/check.sh` does not check the copy is current (no `kit-audit.py` call; the scanner section 1 shows 5 "differs from kit").
4. **Segmented control hand-built twice and shaped for this app** (`Ui.kt:226-240`; used for difficulty `:387`, the clue/animal/rules tabs `:608`, theme `:916`). The kit lists `BvSeg` as "planned, needed by bicharada" (README parity table): this is the one real kit gap here, and the app is the reason it exists. It has `Role.Tab` semantics for all three uses although the difficulty and theme pickers are radio-like (a11y: the theme and difficulty choices announce as "tab" without a tab panel).
5. **Material 3 components used straight** (`Ui.kt:39` imports `material3.*`): `AlertDialog` x4 (`:115,141,382,469`), `LinearProgressIndicator` x4, `CircularProgressIndicator` x2, `RadioButton` x3, `Switch` x3, `OutlinedButton` x2, `TextButton`, `HorizontalDivider`, `IconButton` x3. The parity table makes dialogs "web-only (system dialog)" and gives no twin for progress indicators, so the dialogs and progress bars are acceptable today as long as they take their colours from the theme; they are themed by hand per call (`containerColor = p.surface, shape = RoundedCornerShape(28.dp)` repeated 4 times: `:116,142,382,469`).
6. **Hard-coded colours, sizes and shapes in screens** (my counts): 4 `Color(0x...)` outside `Theme.kt` (the Google button `Ui.kt:308-309`: `0xFF131314`, `0xFFE3E3E3`, `0xFF8E918F`, `0xFF747775`; board dots `:739-744`, which are game content), 20 `RoundedCornerShape(N.dp)`, 41 `fontSize = N.sp`, 140 `.dp` literals. The kit has `Bv.shape.radius*` and a type scale; none is used. Upkeep: a radius change is 20 edits.
7. **Google button has no twin and is hand-drawn** (`Ui.kt:304-316`, repeated in 4 places as `GoogleButton`): dark/light fill, border and text colours copied from Google's brand rules; the web kit has `bv-provider` with tokens (`--bv-provider-fill/-font/-ink/-stroke`), Compose has nothing. Gap K2.
8. **Contrast claim with no test.** `Theme.kt:24-25` says "Text pairs are WCAG AA (≥ 4.5:1)... ThemeTest checks it", but there is no `ThemeTest` in the repo (`shared/src/androidUnitTest` has `EngineTest.kt` and `LevelBuild.kt` only; grep finds the name only in that comment). Unverified claim; the 22-colour palette is exactly what needs a test.
9. **Android window and splash colours duplicate the palette.** `app/src/main/res/values/themes.xml` (`@color/bg #F6F3EA`, `icon_bg`) and `values-night/colors.xml` repeat `Palette.bg` for the window background and splash; `Theme.Bicharada` extends `android:Theme.Material.Light.NoActionBar`. A theme change must be made in 3 places (same finding as todo-v2 weakness 14, gap K5 there).
10. **No kit checks in `scripts/check.sh`.** The suite (shellcheck, gitleaks, osv-scanner, Gradle tests, axe on the web build) has no kit audit, no token-drift test and no Compose preview or screenshot gate, so a hard-coded colour or a changed radius passes.
11. **Emoji as UI chrome** (`🥇🥈🥉` for rank, `💡` hint count in the leaderboard `Ui.kt:709,712`; area and animal emoji are content and fine). The kit's `BvRankRow` has rank styling; emoji rendering differs per phone (the project ships a Noto emoji font for the web build for that reason).
12. **Fonts**: Baloo 2 (display) and Atkinson Hyperlegible (body) as resources (`composeResources/font/`). Fonts are allowed to differ per app, through `BvFonts` (`BvTheme(fonts = ...)`), not as a parallel typography. Atkinson body is a deliberate readability choice: keep, but pass it through the kit.

## Kit gaps

- **K1. `BvSeg` (segmented control / tabs) in Compose.** Listed as planned in the parity table ("needed by bicharada"). Needs: N segments, selected index, optional second line (difficulty shows "0/100" under the name), `Role.Tab` for tabs and `Role.RadioButton` for single choice (a parameter), disabled. Done when `compose-preview.sh` shows it in light and dark and `Ui.kt:226-240` can be deleted.
- **K2. Provider sign-in button in Compose** (`BvProviderButton`, Google first, using the same four provider tokens as web `bv-provider`). Done when the preview shows light and dark and the app's `GoogleButton` (`Ui.kt:304`) is deleted.
- **K3. Linear and circular progress** with the kit's colours (`BvProgress`, `BvSpinner`). The app uses 6 Material indicators with colours set per call. Probably a small part, ask the user (kit rule: only what is asked).
- **K4. A themed dialog.** The parity table says dialogs are web-only (system dialog); the app's four are themed by hand (`:116,142,382,469`). Either confirm "use `AlertDialog` with `BvTheme` colours, no part" and document the call shape, or add `BvAlertDialog`. Decision for the user; do not build first.
- **K5. XML theme for Android window and splash** generated from the tokens (`Theme.Bv`, `values/` and `values-night/` colours). Same request as todo-v2 K5; one request, two apps.
- **K6 (check, not a request): `BvChoice` list for the language radio rows** (flag + label + radio). `BvLanguagePicker` may already cover it; the worker should confirm in the kit preview before filing.

## Changes needed

Grouped by screen. Each is one small task for a Sonnet worker; "done when" includes a looked-at screenshot (web build in Chromium, phone and desktop, light and dark; Android emulator for the last item) because the house rule is screenshots plus a click on every control.

### A. Foundation (all screens)

1. **Re-vendor the Compose twin**: run `scripts/bv-sync.sh`; add the new files to git; fix compile errors. Done when `kit-adoption.py` section 1 says current for all 9 files, `docker compose run --rm -T android ./gradlew testDebugUnitTest assembleDebug` and `:shared:compileKotlinWasmJs` pass, and the app looks unchanged (before/after shots).
2. **Wire the kit audit into `scripts/check.sh`**: `python3 -I ~/personal/ui/scripts/kit-audit.py .` (copy is current, no hand edits) and a grep gate for `Color(0x` outside `Theme.kt` and `Bv*.kt`. Done when editing a vendored file or adding a hard-coded colour in `Ui.kt` fails the check.
3. **Pass the app's colours and fonts through the kit**: `BicharadaTheme` calls `BvTheme(colors = BvColors(...), fonts = BvFonts(display = Baloo2, body = Atkinson), shape = BvShape(...))` with the 12 brand colours of `Palette` (bg, panel/surface, sunken/surface2, ink, muted, line, accent, on-accent, soft accent, danger, success and their soft tints), and the app's own `Palette` keeps only what is game content (8 area colours, 6 ground colours). Remove the app's own `MaterialTheme`/`ColorScheme` block (BvTheme builds it). Done when `Theme.kt` shrinks by about half, nothing reads `LocalPalette.current.primary/ink/bg/surface/line/danger/good`, and the home screen looks the same in light and dark (shots).
4. **Add the contrast test the comment promises** (`ThemeTest`: every text/background pair in the light and dark `BvColors` and the content colours is at least 4.5:1, the app's own claim) or delete the comment. Done when `ThemeTest` runs in `testDebugUnitTest` and fails when a colour is changed to a bad pair.
5. **Android window and splash colours**: read them from the same source (generate `values/colors.xml` and `values-night/colors.xml` from the tokens once K5 ships; until then add a unit test that the XML `bg` equals `BvLightColors.bg`/`BvDarkColors.bg`). Done when changing the token in one place fails the test or updates all three.

### B. Decision gate (before C)

6. **Show the user the look.** Make a branch with 3 to 4 screens (welcome, home, settings, play) on kit `BvButton`, `BvCard`, `BvPageHead`, `BvSwitch`, in the app's green and Baloo 2, and shoot before/after in the web build. Done when the shots are in the task and the user says go, adjust or keep the soft look (user rule: the kit has one style; apps change colours and fonts only, so "keep the soft look" means the parts do not move to the kit).

### C. Welcome and home

7. **Buttons**: `Btn` (`Ui.kt:177`) becomes `BvButton` (primary and tonal map to kit variants); delete `Btn`. Done when no `Button(` from Material remains in `Ui.kt`, every button on welcome, home, solved, settings and the dialogs still fires its action (click each in the web build) and the shots match the approved look.
8. **Cards and rows**: `Card` (`:193`) becomes `BvCard`; the Tutorial, Daily, Endless and Continue rows (`:326-395`) use `BvCard` (clickable, with the leading icon circle in the content slot). Done when `Round`/`Card` are gone and the rows render the same at 390 and 1440.
9. **Page bar**: `TopBar` (`:217`) becomes `BvPageHead` (title, back, actions); the home header (`:322-327`) uses the same part. Done when back works (system back too, `BackHandler` at `:101`) on stats and settings, and the title uses `Bv.fonts.display`.
10. **Language picker on welcome** (`:259-300`): `Flag` row becomes `BvLanguagePicker` (or `BvFlag` in a `bvRow`). Done when the 4 languages switch the UI, the selected one is clear in both schemes and the row no longer wraps into two lines at 390 (or the wrap is the kit's).
11. **Provider button**: `GoogleButton` (`:304`) becomes `BvProviderButton` (K2); the 4 call sites use it. Done when the sign-in dialog, welcome and settings show it in light and dark.
12. **Difficulty selector** (`:387`) becomes `BvSeg` (K1) with the "0/100" second line. Done when it selects, shows the count and has radio semantics (checked in the accessibility tree).
13. **Level tiles** stay app content, but take colours from the kit tokens (`goodSoft`, `surface`, `muted`) and radius from `Bv.shape`. Done when `RoundedCornerShape(16.dp)` is gone from the grid and the tiles look the same.

### D. Settings and stats

14. **Settings** (`:895-957`) on `BvSettingsGroup` + `BvSettingRow`: appearance (`BvSeg`), sounds and vibration (`BvSwitch` rows), account, version and update rows. Language uses task 10's picker. Done when `SettingsScreen` has no `Card`, `Switch` or `RadioButton` and all toggles, the theme choice and the language change persist (reload the web build and check).
15. **Stats** (`:849-893`): the 4 tiles become `BvStat`; the per-level list becomes `bv-list`-style rows (`BvSettingRow` or a list row) with `BvDivider`; the empty case uses `BvEmpty`. Done when the screen has no hand-made tile column and an account with no plays shows the kit empty state.
16. **Leaderboard** (`:695-718`): `BvRankRow` for the rows (you-highlight, time), `BvLoadingState` for `r.loading` (`:700`) and `BvEmpty`/`BvErrorState` with retry for `lb.offline` (`:701`), which today is a muted line with no retry. Done when stubbing a slow, empty and failed Supabase response shows each state (the web-shot script blocks Supabase: extend it with a stub) and medal emoji are gone from the rows.

### E. Play screen and dialogs

17. **Clue panel tabs** (`:608`) on `BvSeg` with tab semantics. Done when Clues, Animals and Rules switch and each has a visible selected state.
18. **Dialogs**: keep `AlertDialog` (parity: system dialog) but build the 4 from one helper that takes colours and shape from `Bv.colors`/`Bv.shape` (K4 decides whether this becomes a kit part). Done when the 4 call sites share one wrapper, none repeats `containerColor`/`RoundedCornerShape(28.dp)`, and the sign-in, update, daily and intro dialogs look right in light and dark.
19. **Progress indicators** use one `BvProgress` (K3) or one app wrapper that reads `Bv.colors.accent`. Done when no call sets `color = p.primary, trackColor = p.surface2`.
20. **Solved screen** (`:559-598`): the "next level" and "home" buttons are `BvButton`s (task 7); the stats line uses `BvStat`; the leaderboard is task 16's. Done when a solved tutorial shows the same screen with kit parts (play the tutorial on a local build, never on the live leaderboard).

### F. Close-out

21. **Tokens instead of literals**: replace the remaining `RoundedCornerShape(N.dp)`, `fontSize = N.sp` and spacing literals in `Ui.kt` with `Bv.shape.*` and type roles where a kit step fits; leave game geometry (board size, tile aspect, 68 dp grid cell) as it is. Done when `Ui.kt` has fewer than 20 `RoundedCornerShape(` literals and the grep gate from task 2 still passes.
22. **Add Bicharada to the shared before/after page** (CLAUDE.md: `img/before-bicharada`, `img/after-bicharada`; "before" = a worktree at the previous commit) with welcome, home and settings in light and dark. Also update `README.md` with how the twin is refreshed and a pointer to this report.

Chunk plan:

| Chunk | Items | Notes |
|---|---|---|
| 1 Foundation | 1 to 5 | No visual change intended; gate: before/after shots identical |
| decision | 6 | User looks; chunks 2 and 3 only if he says go |
| 2 Parts on screens | 7 to 14 (after K1, K2), 17 | Web build in Chromium plus one Android emulator pass; click every control |
| 3 Data parts and dialogs | 15, 16, 18 to 21, 22 | States need stubbed Supabase; K3 and K4 decide 18 and 19 |

## Risks

- **User decision (look):** moving to the kit's parts moves the app from soft pills to outlined buttons with a hard shadow. If the user wants Bicharada to keep its calm look, only chunk 1 and the data parts that have no outline (stats, empty, rank) apply; say so in the decision task. Brand colours and fonts stay the app's either way.
- **One code base, two targets:** `Ui.kt` is shared by Android and wasm; kit parts must compile for both (`compose/` is JVM and Android today; the wasm build of the twin is not proven in this report, assumption: Compose Multiplatform common code is fine, but `Font` loading and `FontVariation` differ on web).
- **Fonts on the web build**: Baloo 2, Atkinson and the emoji font are loaded by `Main.kt` before start; routing them through `BvFonts` must not change the loading order (the loading screen waits for them).
- **Level and play code is out of scope.** The board (`Ui.kt:721-848`), Rich text (`:200`), tiles and the engine are content; do not touch them.
- **Kit requests K1 to K5 gate items 11, 12, 14, 17 and 19.** Chunk 1 and items 7 to 10, 13, 15 can start without them.
- **Not checked:** the Android build on a device or emulator, the solved screen, the stats screen with data, the four dialogs, landscape and tablet widths, large font scale, TalkBack, the native Android Google sign-in, the update flow, wasm performance. I did not run Gradle or `scripts/check.sh`. The live site may be newer or older than the working tree (VERSION 1.4.0 here; the settings screen on the live site says 1.4.0). `~/personal/bicharada/build/site` (a local web build) exists but I used the live site.
