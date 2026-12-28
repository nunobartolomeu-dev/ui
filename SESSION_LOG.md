# Session log

Newest first. Written automatically at the end of each Claude Code session (see ~/personal/scripts/session-log.sh): decisions, commitments, disagreements, open points.

## 2026-12-28 · Compose: panel, tile, chip, tool button, radio dot, dialog (#1082)
- **What:** `BvSurfaceParts.kt`; `BvSeg` wraps long labels and takes a picture (`leading`). Drawn in `surfaces-*.png` by `scripts/compose-preview.sh`.
- **Why:** Bicharada (#1012) imitated them itself.
- **Open:** the rest of the Compose gap list (#930).

## 2026-12-28 · Design rules as checks, short CLAUDE.md (#1071)
- **What:** new checks: colour roles (`tests/colour-roles.mjs`, in the `contrast` step), a pressed look per component (`tests/component-states.mjs`), stale generated files (`generated` step), accent beside yellow and files from other servers (stylelint), names in the screen skills and Fredoka's files (`tests/kit-rules.test.mjs`). The owner's rules moved word for word to `docs/decisions/0003-design-rules.md`; the second screen skill is now a pointer to the first.
- **Why:** agents had to remember the rules from prose; a machine holds them now.
- **Open:** 24 parts do not change while held down (`NO_PRESS`), and the olive and mono demo presets differ from the dark rules in three tokens (`KNOWN`): listed, not changed.

## 2026-12-25 · A press is no longer lost when the bottom bar comes back (#1018)
- **What:** CSS only (`src/responsive.css`): after a text field, the tab bar, the + button and the sticky action bar come back only once the press is over. Test: `tests/bar-press.mjs` (`scripts/gate-browser.sh press`).
- **Why:** they returned at mousedown, under the pointer or moving the button, so the click went elsewhere.
- **Open:** real phones and Safari not tried. Then remove the `blur()` lines in todo-v2 `scripts/ui-check*.mjs` (needs this released and vendored).

## 2026-12-24 · Sign in with Bona Vulpes button (#894)
- **What:** `data-bv-provider="bonavulpes"` on the kit's provider button (web) and `BvProviderButton(BvProvider.BonaVulpes)` (Compose), shown under Google's on the demo's sign-in and register cards. The mark is the brand logo itself (`v1/logos/bona-vulpes.svg`, a copy of FoxLogo V2); Compose draws it from the same file (`scripts/gen-compose-logo.mjs`). Tests: `scripts/gate-browser.sh provider`.
- **Why a file and not inline:** bv.js and bv.css had under 500 bytes of size budget left.
- **Open:** the owner looks at the picture before any app uses it: which fox (brand logo at 20px is small) and the Portuguese sign-up/continue words ("Registar com a Bona Vulpes", "Continuar com a Bona Vulpes"; the task gave only sign-in). Apps that vendor with `--only` or their own sync script need `logos/` added.

## 2026-12-24 · Skill: build a screen with the kit (#468)
- **What:** `docs/skills/build-a-kit-screen/` (SKILL.md and `responsive-extra.mjs`: state pictures, console errors, every button clicked). The owner copies the folder into `.claude/skills`.
- **Why:** tried on a new kit static app (books list, then settings form): audit 0, check green. A new kit app's `style.css` placeholder has literal colours that fail app-conventions.
- **Open:** not tried by a fresh helper (the lead's step); not tried on a web/worker app with i18n.

## 2026-12-24 · List of API changes per release (#890)
- **What:** `scripts/api-diff.sh <from> [<to>]` lists added, deprecated and removed names; `--write` puts it in `docs/API-CHANGES.md`, shown on the Upgrade page; `--check` (in check-local and check-quick) fails while the list is missing or old, so the release job, which needs the check, does not run.
- **Why:** bar 7 of the 1.0 promise.
- **Open:** releases up to alpha.2 store no API list, so they are read from their sources. Deprecations are classes only (the one registry). The GitHub release text (release-please) does not carry the list. The first change after a release must run `--write`.

## 2026-12-24 · The home page as a story (#915)
- **What:** the site's first page builds one shopping list part by part, then changes its look, its light and its size, and ends with the two lines to copy. Plan, words and what was decided while building: `docs/plans/915-home.md`. Tests: `tests/home.mjs`, alone with `scripts/gate-browser.sh home`.
- **Fixed on the way:** `build.sh` stamped a build number into the addresses shown for copying (install.html had it live); it now stamps only the pages' own links.
- **Learned:** the kit gives every `li + li` a top margin (`src/base.css`), so a grid of `li` needs `margin: 0`. A width check that skips narrow boxes is blind to exactly the collapsed ones.
- **Open:** UNDECIDED: licence of the kit for other people; Sumo Duel's red against the kit's orange its buttons really use; the parts that deserve a kit part (list in the plan). The visual baselines are not updated (#976).

## 2026-12-24 · Two shell faults: tall sidebar (#968), two tab bars on the demo (#969)
- **What:** from 768px the sidebar's items (`bv-app__nav-more`) scroll on their own; logo row, collapse button and footer stay. On phones the shell examples of the docs site keep their tab bar inside their card (`site/doc.css`). Tests `sidebarScroll`, `fixedBars` in `tests/behaviour.mjs`; `gate-browser.sh shell` runs only them.
- **Why:** 463e262 set `overflow: visible` on the desktop sidebar for the collapse button, so the tall list ran out of the window (and of the side menu's background, #406). The scroller is nav-more so the button is not clipped.
- **Open:** a sidebar with items directly in the nav (no `bv-app__nav-more`) and a collapse button still does not scroll on desktop.

## 2026-12-23 · Floating button `bv-fab` (#707, kit part)
- **What:** a round icon button and its `bv-menu` in the bottom corner, from TODO's quick-add bubble. Placement, room under the page and hiding are CSS only; bv.js adds one thing: with a single menu item the button takes its name and runs it.
- **Decided:** "on-screen keyboard open" = a text field has the focus on a phone width or a touch screen, the same test that hides the bottom bar (no visualViewport). The number of items is read once, when the markup is wired.
- **Open:** a toast covers the button on phones while it shows. After closing the Android keyboard with Back the field keeps the focus, so the button (like the bottom bar) stays hidden until you tap elsewhere. The hover miss on `.bv-lang__list` came back once in 3 `states` runs. TODO still has its own bubble (separate task); Compose twin noted in #930.

## 2026-12-23 · Kit completeness closed: stepper named, last gates (#564, #566, #567, #605)
- **What:** the stepper is a `role="group"` named by its field's own label. `states` (Chromium), responsive, `perf` (bv.js 18729 of 19300 gzip) and completeness (24 ok, 0 gaps) passed.
- **Open:** full check.sh not run on this commit. One unexplained Chromium hover miss on `.bv-lang__list` (once in 3 runs). `.bv-close`, `.bv-window__btn` and range inputs are skipped by the 44px probe.

## 2026-12-23 · A button's own colours, group in a field, commit in bv.version (#907, #717, #884)
- **What:** `--bv-btn-bg`/`--bv-btn-fg` with a contrast warning in kit-audit; a button group in a field ends at its last button; `bv.version` names the kit commit. Also fixed `vendor.sh` without `--only` copying nothing.
- **Why:** apps (Sumo Duel first) set the kit's private names; two builds of one version could not be told apart.
- **Open:** Sumo Duel moves its black button in its own PR after this merges (re-vendor, `.btn-ink` sets the public pair). Full check.sh not yet run.

## 2026-12-22 · Kit completeness: 0 gaps (#605, #567, #564, #566)
- **What:** every gap of `completeness-check.mjs --gaps` is now a test, mostly in the new `tests/component-states.mjs` (gate mode `states`): disabled combobox / segment / tab / `bv-seg` option / menu item / chip / tick / property row, invalid combobox, loading for charts, data table, fields and chat, focus rings, disclosure open/closed, hover per component. All 24 component pages are in `responsive.conf`.
- **Kit fixes the tests forced:** `aria-disabled` tabs, segments and menu items could be clicked and reached with the arrows; disabled tabs, menu items, chips had no look and still hovered; a chart in `data-bv-state="loading"` kept its marks and a live "View as table" (same for the data table's sort and filter); the carousel marked the last dot on load in WebKit. New: `aria-busy` on `bv-field` and `bv-msg`.
- **Also fixed:** the live example on the card, stat, state and chat pages was squeezed to a sliver at every size (cards inside a `bv-cluster`); they use `bv-stack` now, and the responsive gate fails when a short word in an example breaks over two lines
- **Decided:** long `bv-code` values keep wrapping (all of the code stays visible); the scroll variant left uncommitted in `ui-wt-fix-code-overflow` is not used. hotdrop overflowed because it vendored a kit older than #30.
- **Merged with main 2026-12-23** (#54, #55): both sides kept. Added: a 300-character value and its exact copy, link rows at 44px and the open menu in the responsive gate, hover in light and dark with a no-layout-move check, and a check that every component with a hover state in `docs/components.mjs` is hovered. Left out: the "someone is typing" chat bubble (`bv-msg--typing`, in b4bdf35): a new look no task asks for.
- **Finished later on 2026-12-23:** the gap check (`completeness-check.mjs`, now also in the full check) fails when `responsive.conf` misses a component page or lists none, and the responsive gate fails on a page that answers 404 or has no live example (both passed unseen before). `bv-code__text` keeps indentation and double spaces (`pre-wrap`): a line break inside the element now shows too.
- **Not run yet:** the `pre-wrap` change and its test (site/ not rebuilt either), the reworked responsive gate, Firefox and WebKit, the full check.sh.
- **Open:** pressed or selected parts keep one look under the mouse (#566 asks for a hover there too: a design choice); what gets focus when a part turns disabled while focused (#567) is not defined or tested; hotdrop has to vendor the new kit; there is no disabled look for a single combobox option (not asked for).

## 2026-12-21 · Dense task parts for the TODO app
- **What:** new kit parts `bv-rows`/`bv-row` (dense task row, tick + one link + one meta line), `bv-fold` (group head with count, collapsible), `bv-daystrip` + `bvDayStrip`/`bvSwipeDays` (week strip, swipe/arrow days, `bv:step`), `bv-chips` (one-line filter row), `bv-props`/`bv-prop` (property rows), `bv-page-head--plain` and `bv-app__top--phone-hidden` (no bar on phones). Demo: `templates/tasks.html` (Today / Agenda / Task).
- **Why:** owner wants the TODO app Todoist/TickTick-dense with swipe + week strip between days, no row gestures, no top bar on the phone.
- **Open:** the real app still has to adopt the parts; `bv.css`/`bv.js` budgets re-recorded (+1.8 KB css, +2.3 KB js gzip); no mouse drag for swipe (touch/pen and arrow keys only).

## 2026-12-14 · Lint repair, main repair and kit PR #47 (continued)  _(session e1140b09)_
- **Asked:** (carried over from the earlier entry) get ui main green again after Biome lint errors and merges that skipped CI, then land kit forced-colours and keyboard work.
- **Decided:**
  - Local full check is the only merge gate while GitHub Actions is blocked. `land.sh` gained a local mode that merges only on a green full-check log for the PR's exact commit (Claude).
  - Biome added to the quick check so lint fails per commit (Claude).
  - Lint fixes: Biome auto-fixed 10, a Haiku worker rewrote 6 (Claude).
  - Merge order: lint fix, then kit #47 (Claude).
  - Confirm-dialog flake fixed in the test, not with a wait. Folded into #49 and #48 closed (Claude).
  - Build outputs on #47 regenerated with the kit's build script, not merged by hand (Claude).
- **Claude said / flagged:**
  - The 9 PRs merged without CI broke far more than lint: 38 failing steps across 4 problems.
  - Added a house rule: when CI can't run, merge only on a green local full check of that exact commit.
  - Page-jump check still flaked (3 of 5 runs failed on a different page). Filed as #570.
- **Done:**
  - Kit phone bar no longer jumps on load (More button space reserved, heading font preloaded, scripts run before first paint). Limit unchanged.
  - Rule-break scanner no longer counts GitHub links. Count down from 5 to 2.
  - Firefox stacked-cards check allows half a pixel.
  - Kit #47 merged: forced colours on all 16 components, keyboard tests, and two kit fixes (carousel dot, combobox active option).
  - ui main repaired and green via #49 on the local log.
- **Open:**
  - Billing #569: local full checks as merge gate until Jan 1 reset, plus cutting CI usage. Needs user decision. Nothing deploys until resolved.
  - Bicharada: may apply database change to live DB and release PR #4? Needs user decision, and a release waits on #569.
  - #570 page-jump flake (Claude).
  - #567 missing disabled and loading states, #564 phone proof per component page, #566 hover tests (Claude, in that order).
  - Next app onto the kit (Claude, after the above).
- **Commits:**
  - 7fa5941 fix: repair main after CI outage (lint, phone bar CLS, ratchet, rounding) (#49)

## 2026-12-12 · Demo site rebuild, polish, kit gaps and CI outage (continued)  _(session e1140b09)_
- **Asked:** no direct request in this part; work followed background task notifications.
- **Decided:** kit gets `bv-resizable` and `bv-card--flush` as frozen public parts (Claude: useful for split panes).
- **Decided:** Android widget quick-add returns to a small dialog box, not a full screen (Claude sent PR #25 back for it).
- **Decided:** `land.sh` merges only when every check succeeds (Claude: fixed its own bug, which merged #38–#46 without CI).
- **Claude said / flagged:** TODO v2 PRs get no CI, so regressions merge unnoticed (fix: task #364, now urgent).
- **Claude said / flagged:** GitHub Actions billing block since about 19:00 stops all CI; likely the free-tier 2,000-minute cap (not verified).
- **Claude said / flagged:** nothing yet tests or screenshots the More badge; to be added in the next kit task.
- **Claude said / flagged:** the phone Components tab now reads "Parts" to fit five tabs.
- **Done:** demo site rebuilt and merged (PR #44): 39 pages from one generator, homepage about 1,600 px tall, down from 17,700.
- **Done:** site polish merged (PR #45): page title in top bar, clearer sidebar labels, phone buttons left-aligned, Guides generated from docs, one-off demo size settings removed.
- **Done:** per-component completeness check merged (PR #46): each page lists the tests proving dark mode, forced colours, reduced motion, keyboard, screen reader, phone and states. Found 55 gaps.
- **Done:** TODO v2 Android rework merged (PR #25): small widget box, one-line field, orange Add button, scrolling Setup screen.
- **Done:** TODO v2 sprite regression fixed and merged (PR #26); full check passed on that branch.
- **Done:** local full ui check run on main to verify PRs #38–#46 (command exited 0; result not yet reported).
- **Open:** CI on every pull request (#364): Claude, urgent, waiting for a free worker slot.
- **Open:** forced-colours and keyboard tests (#563, #565) in progress; gap tasks #564, #566, #567 queued. Claude.
- **Open:** pick CI billing option for #569; Claude recommends option 1 (local full checks as merge gate until Jan 1, plus CI cuts). User to decide.
- **Open:** may Claude apply the database change to the live Bicharada database and release the app (PR #4)? User to decide.
- **Open:** TODO v2 Google sign-in on dev (#540): user to test and report.
- **Open:** keep "Parts" or revert to "Components" on phone tab. User to decide.
- **Commits:**
  - cc77864 feat: demo site rebuilt from the generator, short home (#44)
  - a5cf0ae fix: site polish, More badge, rail footer, min-size attribute (#45)
  - d2b895e feat: completeness matrix on every component page (#46)

## 2026-12-12 · Kit alpha.2, TODO v2 chunks 1-3, Bicharada 200 levels and 30-day replay, demo rebuild  _(session e1140b09)_
- **Asked:** finish the UI kit so it lasts 5 years, move TODO v2 onto it, add Bicharada's 200 levels and a 30-day replay rule, and rebuild the demo site.
- **Decided:** release kit as 1.0.0-alpha.2 via a Release-As commit (Claude, to match how alpha was cut).
- **Decided:** TODO v2 stays 0.0.0 until it replaces the current TODO (user).
- **Decided:** phone bar is Today, Home, Health, People, More; Map and Settings go under More (user: "ok").
- **Decided:** Bicharada gets 200 levels per difficulty; the first 100 stay unchanged (Claude, user approved).
- **Decided:** 30-day replay rule covers leaderboard and personal best; daily puzzle and endless mode unaffected (user: "Yes").
- **Decided:** approved the 5-year checklist and demo rebuild plan, including sidebar grouping (user, task #550).
- **User said:** don't invent rules; Claude's invented "stop workers" rule was deleted after user pushed back (user).
- **User said:** "We do want to reach 100%"; current kit and demo output is not good enough (user).
- **Claude said / flagged:** TODO v2 has no PR CI, only main; existing kit task #364 covers it.
- **Claude said / flagged:** Google sign-in under the new CSP header is unverified; the header is the first suspect if it breaks.
- **Claude said / flagged:** the cost of worker setup and re-derived checks was high; built `worker.sh` and `land.sh` to cut it.
- **Done:** kit 1.0.0-alpha.2 released; kit parts, dense rows, grouped nav, frozen-API check, WebKit tests merged.
- **Done:** TODO v2 chunks 1-3 merged, plus the Today redesign and phone nav (PR #24).
- **Done:** Bicharada 200 levels and dependency fix live in production; replay rule ready in PR #4, not merged.
- **Done:** demo site: component pages generated in the kit layout, the old hand-written ones deleted.
- **Open (user):** approve applying the Bicharada DB change and releasing the replay rule (PR #4).
- **Open (user):** sign in with Google on dev, on phone and computer (task #540).
- **Open (Claude):** finish the demo rebuild (#554, #555); kit follow-ups #559 (rail footer wrap, More badge).
- **Open (parked):** TODO v2 chunk 4 and the remaining nav items until the weekly reset.
- **Commits:**
  - 9d68bc6 feat: Compose twin gaps (Theme.Bv XML, widget fill, BvSeg/TextField/Progress/Google) (#32)
  - 09964f8 docs: session log, adoption reports and parts
  - cab6bf1 fix: check-quick runs ktlint when compose/ changed (#34)
  - f051cbd feat: kit parts A (G3, G5, G6, G7, G9, G12, G14) (#33)
  - ed05d9e chore: release as 1.0.0-alpha.2
  - 913429f chore(main): release 1.0.0-alpha.2 (#29)
  - 59194af fix: demo site follows the kit rules (no style=, handlers, inline scripts; one demo stylesheet) (#35)
  - 8678362 fix: stat rows two-up on phones; demo-site a11y leftovers + CSP header (#37)
  - 46a9508 docs: plan, kit 5-year bar and demo-site rebuild
  - d6d79c9 docs: demo site behaviour list (before the rebuild) (#38)
  - 455b79b feat: frozen public API manifest and check (#39)
  - 15ae1a9 test: behaviour and a11y gates run in WebKit (#40)
  - 10554eb docs: plan, WebKit was already covered
  - 086f4f2 fix: kit-audit prereleases, loading hides mixed text (#41)
  - a4ad4fd feat: site generator and kit app shell for the component pages (#42)
  - 3e8043b feat: grouped app nav (#43)

## 2026-12-12 · Adoption reports, kit gaps and burn-and-rebuild (continued)  _(session 2f96697f, claude-opus-5-5)_
- **Asked:** finish the 17 app adoption reports, rank the kit gaps, and get the kit ready for TODO v2 to pilot it.
- **Decided:**
  - Burn-and-rebuild is the default for moving any app onto the kit (user agreed). Keep the logic, the API calls, strings, routes and tests; rebuild only the look.
  - Kit bugs get fixed directly. Parts needed by several apps get built. One-app parts wait for the user to pick (user: "fix the kit issues" as a yes to the shared parts).
  - Ship kit as 1.0.0-alpha.2, pilot it on TODO v2, then call it 1.0 final (Claude's proposal).
- **User said / committed to:** will decide the bicharada move to kit parts (changes its visible look). Will decide the Receitas privacy-page wording (names Supabase, but the app now uses Neon). Will pick the one-app kit gaps. Asked to stop the PC.
- **Claude said / flagged:**
  - The usage limit stopped workers twice; work was saved and resumed.
  - Burning may not be faster than patching. Test it on TODO v2.
  - The per-commit quick check doesn't run ktlint, so Kotlin formatting fails only in CI (filed as task #509).
  - Scanner counts changed: rule violations 108→86 (double-counting removed), accessibility findings 5→10 (real, to fix in the demo-site cleanup).
- **Done:**
  - 17 adoption reports and a ranked gap list in `docs/adoption/`.
  - Scanner blind spots closed and merged (PR #31); ratchet baseline updated.
  - Shared template fix merged and tagged v0.5.0. Server apps pick it up with their adoption tasks.
  - Kit bug fixes merged (PR #30): lobby copy button works; code box wraps on phones.
  - Burn-and-rebuild and the way apps request kit parts written into the adoption docs.
- **Open:**
  - Merge PR #32 (Android parts) once CI is green. Claude.
  - Finish PR #33 (web parts, draft): full check, screenshot review, fix compact rows at 320 px. Claude.
  - Cut 1.0.0-alpha.2 after #32 and #33 merge. Claude.
  - Turn the TODO v2 report into tasks. Claude; user runs them.
  - Demo-site cleanup (including the 3 new accessibility findings). Claude.
  - Remaining shared gaps: countdown timer, filter chips, in-page toast, picture choice cards, Android 16 theme. Claude.
  - Bicharada: decide on kit parts. User.
  - Receitas privacy wording. User.
  - Run the cleanup commands for the stopped Docker containers and the root-owned empty folder. Not confirmed in the transcript. User.
- **Commits:**
  - 898397c docs: cookbook kit adoption report
  - 430e276 docs: kit adoption reports for Moni, sumoduel, CastleRun_v2
  - 473d042 docs: adoption method, burn and rebuild from the kit
  - 1cd3d56 docs: burn and rebuild is the adoption default (user's call)
  - 8262f78 docs: kit adoption reports for the demo site, bonavulpes-site, bicharada
  - 4c03979 docs: kit gaps ranked across all adoption reports
  - 2639bab fix: data-bv-copy and bv-code as the join-code box (#30)
  - 3ad406b feat: kit-adoption scanner blind spots and false positives (#508) (#31)
  - 14863f8 docs: session log, kit adoption handoff
  - 5365998 docs: session log, parts PR state

## 2026-12-12 · UI kit v1 review, adoption reports and guardrails (continued)  _(session 2f96697f, claude-opus-5-5)_
- **Asked:** why the v1 work looked unchanged, what ships now, whether it's a sellable library, and how to make apps respect the kit.
- **Decided:** kit rules become enforced checks, not advice (user: rules on paper didn't stop even the kit's own pages). Demo site counts as an app and gets its own report. Each app gets tasks only after the user reads its report and agrees (user: wants to read them personally).
- **User said / committed to:** will review the live site and say "go" for 1.0.0. Will read each adoption report. Wants rules enforced, not advisory.
- **Claude said / flagged:** homepage didn't link the new pages, a mistake, now fixed. Kit is strong but not yet sellable: no real app on 1.0, no npm package, docs not product-grade. Apps ignore kit because rules were advice and copies drift. Migration checklist not tried on a real app yet; pilot on Receitas first. Demo site breaks its own rules (about 80 findings).
- **Disagreed:** none recorded.
- **Done:**
  - Theme builder, data parts, charts, templates, components reference pages built.
  - Kit request rules written (docs/KIT-REQUESTS.md).
  - Homepage "What's new in v1" section rebased to 1.0.0-alpha and merged.
  - TODO v2 pre-report written.
  - Six extension reports written, plus hotdrop, todo and tricky-snatchers.
  - Scanner (`kit-adoption.py`) and ratchet merged; extensions can copy only needed files.
- **Open:**
  - Claude: deep reports on cookbook, Moni, sumoduel, CastleRun_v2 (running); then the two websites and bicharada; then a kit-gap summary.
  - Claude: demo-site cleanup to zero findings and same ratchet in the project template (queued).
  - User: read the reports and decide which kit gaps become kit parts.
  - User: review the live site, then say "go" for 1.0.0.
  - Claude: send the homepage link once the test site shows it.
- **Commits:**
  - ff69518 chore(main): release 1.0.0-alpha (#26)
  - 48ffb16 docs: how apps ask the kit for a missing part or a fix (KIT-REQUESTS.md)
  - 121313d docs: link all v1 pages, detail facts grid, version-only banner (#27)
  - 8647090 docs: kit 1.x adoption report template and order
  - 35b914f docs: todo-v2 kit adoption pre-report
  - 8910ea1 docs: kit adoption reports for the 6 extensions and tools
  - d8282e0 docs: kit adoption reports for hotdrop, todo, tricky-snatchers
  - 506c82a feat: kit-adoption.py, a read-only adoption report for one app (#28)

## 2026-12-11 · Continued: kit v1 build to 1.0.0-alpha release  _(session 2f96697f, claude-opus-5-5)_
- **Asked:** User pressed for status and wanted the v1 kit finished, shipped, and shown to them for review.
- **Decided:** Screenshot comparison becomes a report, not a merge/release gate (user agreed: "projects waste time on checks"). Release goes out as 1.0.0-alpha, not 1.0.0, until user reviews (user: "1.0.0.a", read as alpha).
- **User said / committed to:** Will review the demo site on phone and desktop, then say "go" for 1.0.0. The first major version number is the user's call.
- **Claude said / flagged:** Charts, premade pages, and Docs/rules test merged; 0.8.0 released after flaky Safari test and Docker Hub outage. Known bug: CSS version comment shows release-tool marker text (harmless, filed). Toast-test fix pauses page clock; Claude said the earlier wait-longer fix was not sound.
- **Disagreed:** Claude doubted the first toast-test fix (waiting longer), sent the worker back to pause the clock instead. Resolved by the worker's second approach, merged.
- **Done:** Charts (11 types, data views) merged. Screenshot comparison made report-only (PR #23). Premade pages (dashboard, table, board, form, detail, states) merged. Docs, component reference (21 pages), Android Compose parts, versioning promise and upgrade guide, build-a-screen skill merged. Compose token generator bug fixed (switch-knob colours). Release 0.8.0 live, then 1.0.0-alpha live at ui.bonavulpes.com.
- **Open:**
  - User: review the demo site and report changes, then say "go" for 1.0.0.
  - Claude: small fixes, recipe facts grid and icon on premade pages; link component pages from nav; CSS version comment marker text.
  - Claude: build-a-screen skill's first real use, waiting on the first app adopting the kit.
  - User: "Sumo Duel ideas" decision.
- **Commits:**
  - 376d88c fix: visual gate serves a fixed version.json so a release never changes the baselines (#19)
  - 5f281df feat: kit v1 forms + identity (validation, cues, identity slots, Google button, table CLS) (#21)
  - c4221fe feat: kit v1 charts (bv-data split, chart palette, charts from a table) (#18)
  - 8ac3101 docs: session log
  - d82388e test: visual comparison reports changes instead of failing; charts polish (#23)
  - 1752766 feat: kit v1 docs + app conventions (version stamp, conventions test, component reference, migration, Compose data twins, kit-screen skill) (#24)
  - 73f4d3f feat: kit v1 templates (mock data, six page templates, scaffold, forms polish, flaky states) (#22)
  - c8fda61 chore(main): release 0.8.0 (#20)
  - 78117c6 docs: session log, kit 1.0.0
  - 6e367ad chore: release as 1.0.0-a (pre-release; user's call)
  - 837a306 test: toast count check survives slow runners (#25)
  - a869736 chore: release as 1.0.0-alpha

## 2026-12-11 · Kit 1.0.0 shipped  _(session 2f96697f)_
- What: all v1 chunks merged (gate, theming 1+2, platform, behaviour, data, charts, forms+identity, templates, docs+conventions); 0.7.0 and 0.8.0 released; user said "go" → Release-As 1.0.0.
- Why: user's bar "sell it to Google"; plan in docs/data-and-app-patterns.md §5.
- Lessons (user): checks must earn their time (visual diffs are a report, not a gate); one browser gate at a time (lock); full check once per PR.
- Open: toast clock fix PR #25; polish #497, #498; #468 first real use; #493 MineSweeper forced loss (confirm scope); #326 Sumo Duel ideas (user).

## 2026-12-11 · Kit v1.0.0 plan and first merged chunks  _(session 2f96697f, claude-opus-5-5)_
- **Asked:** Build UI-Kit v1.0.0 to "sell to Google" quality: easy theming (colours, fonts, sizes), keep premade pages and mocks, and a much stronger check.sh.
- **Decided:** Plan of about 50 tasks, one PR per group, Checks first (Claude: proof matters more than component count; user approved scope).
- **Decided:** One browser check at a time, max 3 containers, no npm install inside containers, after the PC slowed (user approved).
- **Decided:** Full check once per PR, quick checks per commit; merge once the PR's pipeline is green (user approved).
- **Decided:** Release screenshot check uses a fixed version number, so a release can't shift pixels (Claude fix, user asked for it first).
- **Decided:** Release PR merged after each chunk so the public site keeps up (Claude).
- **User said / committed to:** Approved scope. Asked for a fix to the release blocker first. Stop the `receitas-dev2` dev server (done).
- **Claude said / flagged:** Dark mode must not mix orange into surfaces (turns brown), so the old themes PR was closed.
- **Claude said / flagged:** Main's pipeline went red because CI did not install npm packages; fixed.
- **Claude said / flagged:** Screenshot check is slightly flaky under load; SvelteKit example has 4 advisories ignored until February.
- **Claude said / flagged:** Earlier wrongly said 0.7.0 was going out before the deploy; now confirmed live.
- **Disagreed:** User felt checks were too slow. Claude kept the checks and cut how often they run, not their coverage. Resolved: frequency cut, coverage kept.
- **Disagreed:** User said MineSweeper is a forced loss. Claude checked the code: mines placed randomly after first click, not rigged. User's call: task filed to make guesses always hit the mine. Still open.
- **Done:** Merged: checks (lint, accessibility, contrast, screenshots, keyboard, three browsers, size limits), Theming parts 1 and 2 with theme builder, Platform, Behaviour (bv.js), Data part 1, check speed fixes.
- **Done:** Release 0.7.0 live on the public site after the version fix.
- **Done:** 33 of 50 tasks merged at last count.
- **Open:** Charts PR: rebase onto version fix, merge, release 0.8.0 (Claude).
- **Open:** Forms + Identity: final full check and PR (Claude).
- **Open:** Premade pages, mock data and copy-into-app command; Docs and rules test for apps (Claude).
- **Open:** Fix `responsive-check.sh` npm install, and screenshot flake under load (Claude, to file).
- **Open:** MineSweeper: confirm whether no-guess fix applies to all difficulties or only Hard (user).
- **Open:** Look through the demo and give the go for 1.0.0 (user).
- **Commits:**
  - de13b0f feat: widget part for the Compose twin (Glance colours, container, header, tick row, add button) (#8)
  - 32c9fa3 docs: kit v1.0.0 plan (data views, app patterns, task map)
  - d4e60ec test: kit v1 gate chunk 1 (stylelint/eslint, axe + contrast, visual regression) (#10)
  - 4b891bf fix: check-local installs node deps (static kind never ran npm ci; CI could not find stylelint) (#11)
  - 0dab2fe docs: session log
  - 70dcf75 feat: kit theming part 1 (#317 #475 #432 #433) (#12)
  - 2e35fb3 feat: kit v1 platform (layers test, forced-colors, RTL/motion gates, anchor positioning, container queries) (#13)
  - 134a3d0 test: kit v1 gate part 2 (PR checks, hash baselines, keyboard, 3 browsers, budget, timed check) (#14)
  - 2667ea9 feat: kit v1 behaviour (ES module + types, events, strict CSP, framework examples, tab keyboard) (#15)
  - cc3a395 feat: kit v1 data part 1 (format, four states, stat delta + spark, data table) (#17)
  - 47dff0c feat: kit v1 theming part 2 (token tiers, theme builder, faster gate) (#16)
  - 6b62d50 chore(main): release 0.7.0 (#9)

## 2026-12-11 · Kit v1 templates chunk (#455 #454 #456 #495 #490)
- **What:** `site/v1/bv-mock.js` (seeded mock data + PT/EN text, `bvMock.get()` = one line to swap for `fetch`); six page templates in `site/templates/` (dashboard, table, board, form, detail, states) in the `bv-app` shell, no CSS of their own; `vendor.sh --template <name> [--mock]` + `scripts/scaffold-test.sh` (fresh kit project, every template loaded); forms: kit messages (data-attribute localisable) instead of the browser's text, no stale "Saved."; `.bv-header__logo` never wraps, templates nav fades instead of overflowing; `states.mjs` fixed waits replaced by `settle()` polling.
- **Why:** plan tasks #454-#456 (apps start from a template, not a blank page), #495 forms polish, #490 flaky states-firefox/webkit.
- **Open:** dashboard has stats only until bv-data (charts) lands; gate pages now include `templates/*.html` (new visual baselines); the scaffold test needs the network (copier), so it is not part of check.sh.

## 2026-12-10 · Kit v1 behaviour chunk (#440 #441 #442 #443)
- **What:** `src/bv.js` is now the one source (ES module, JSDoc types, `tsc --checkJs`), built by `scripts/build-js.sh` into `v1/bv.js` (classic), `v1/bv.mjs` and `v1/bv.d.ts`. MutationObserver auto-wiring (`wire()`, each element once), tabs moved from the demo page into bv.js, `bv:*` event API (README table), div progress bar sized by `data-value`, strict-CSP page `site/csp/`, React + SvelteKit examples (`examples/`, `scripts/examples.sh`). Gates: `scripts/gate-browser.sh behaviour|examples` (`tests/behaviour.mjs`, `tests/examples.mjs`), both run by check-local.
- **Why:** plan tasks #440-#443 of the v1 behaviour group; apps in SvelteKit/React and under strict CSP need late wiring, events and no inline styles.
- **Open:** examples pin `@sveltejs/kit` 2.x (kit 3 needs TypeScript 7.1, not released); its 4 advisories are ignored in `osv-scanner.toml` until 2027-02-03. bv.js gzip grew 8848 -> ~9.7 KB (tabs, events, wiring).

## 2026-12-09 · UI kit rollout across extensions, ColorPicker download restored  _(session 9810a106)_
- **Asked:** Restore the ColorPicker download on bonavulpes.com for testing, then move each extension's UI onto the shared UI kit, checking every element against the kit.
- **Decided:**
  - Kit parts limited to the "Core set" the user picked; other elements stay inside extensions using kit colours and fonts (user).
  - F1Lights excluded and kept on its F1 look (user rule: never move it onto the kit). Claude's worker moved it anyway; reverted, task #338 cancelled.
  - Task-list refresh cut from 30s to 90s to stay within Cloudflare's free tier (Claude, #341).
- **User said / committed to:**
  - Will test ColorPicker, SoundBooster, RedirectBlocker, MineSweeper and Rato from tasks #345 to #349.
  - Will review the before/after comparison page.
  - Will add a note to the "broken ColorPicker" task if it fails (user said it works now).
- **Claude said / flagged:**
  - Deploy was blocked by a security check on two build-only packages; updated and redeployed.
  - Task-list 90s fix is unconfirmed, since the page sits behind login.
  - RedirectBlocker's in-page blocking likely never worked (#342).
  - Download zips are rebuilt by hand because the packaging script doesn't update the link (#344).
  - Older worker "Fix cookbook #309" finished with no report visible; its worktree is left behind.
- **Disagreed:**
  - F1Lights: worker moved it onto the kit against the repo's CLAUDE.md. Resolved by reverting and adding a rule to the shared worker brief to read each repo's CLAUDE.md first.
- **Done:**
  - ColorPicker download restored (v1.2.0 zip live).
  - Kit 0.6.0 released with popup layout, full-width buttons/tabs/groups, success badge, thin progress bar, section title, and right-edge strip fix.
  - ColorPicker 1.3.0, SoundBooster 1.4.0, RedirectBlocker 1.3.0, MineSweeper 1.6.0 and Rato 0.7.0 moved onto the kit; zips rebuilt and live.
  - Task-list polling changed to 90s (#341).
  - Before/after screenshots added for the five extensions.
- **Open:**
  - User: test #345 to #349; check the task list still works under the 90s refresh.
  - User: decide whether to set a new TODO password (Claude offered; the password lives in `~/.config/todo-password`, not read in chat).
  - Claude: check task #309 and the leftover worktree from the cookbook worker.
  - Claude: fix #342 (RedirectBlocker in-page blocking) and #344 (packaging link).
- **Commits:**
  - fd88be4 chore(main): release 0.5.0 (#4)
  - cc88b0a fix: tooltip viewport clamp + language picker in top layer (#6)
  - 6f3b82d docs: extensions vs kit inventory (element by element; plan for #329-#340)
  - 3832ce2 feat: bv-popup shell for extension popups (panel page, 320px via --bv-popup-width, optional head row)
  - 1564845 feat: bv-btn--block, bv-group--fill, bv-tabs--fill full-width modifiers
  - c7ae0cf feat: bv-badge--success (explicit green badge)
  - 0c5d73c feat: bv-progress--sm thin progress
  - 677767b feat: bv-section-title small uppercase muted heading
  - d4b0994 docs: brief for moving each extension onto the kit
  - 3731cca docs: extension brief: stop if the repo's CLAUDE.md forbids the kit (F1Lights had a keep-the-F1-look rule)
  - 36b2670 fix: no stable scrollbar gutter on bv-popup pages (stripe at the right edge)
  - 57d668b chore(main): release 0.6.0 (#7)
  - cee2e68 docs: session log

## 2026-12-05 · cmdboard for Kiro commands, then Receitas Oliveira #309 fix and phone tests  _(session a63882f7)_
- **Asked:** a local tool so Kiro's multi-line commands copy whole with one click, then work on Receitas Oliveira #309 (desktop book covers the recipe buttons), then retro icebreaker ideas.
- **Decided:** cmdboard is one Python script plus one HTML page, no server or install (user: keep it simple, no internet). Board opens in Chrome, Brave as fallback (user: Feedzai work is Chrome). House-rule exception added to `~/personal/CLAUDE.md`. Test runs use their own folder (`CMDBOARD_DIR`).
- **User said / committed to:** ran the steering file copy into `~/.kiro/steering`. Will restart Kiro and run `cmdboard open`. Will do phone tests and report ✅/❌.
- **Claude said / flagged:** Claude could not write `~/.kiro` (safety check), so user had to copy it. Unverified whether Kiro reads that path. Snap Firefox broken until reboot. Claude's test run wiped the live board; restored from a copy. Spotify Wrapped idea assumed still live, not checked. Claude first closed #309 as merged by mistake (hidden script error), then reopened it.
- **Disagreed:** the "never open in Chrome" rule vs. user's Feedzai use. Resolved: user chose Chrome, rule amended.
- **Done:**
  - cmdboard built; links open in new tab; open in Chrome.
  - #309 fix merged after a second, safer version passed CI; deploying to DEV.
  - Cook mode 271–274 and 292–296 marked done by user.
- **Open:**
  - User: phone tests for add recipe, books, Family, WhatsApp preview, notifications.
  - User: verify Kiro picks up the steering file after restart.
  - Claude: track cut-off desktop labels ("Comentár…", "Visibilida…") and the flaky CI tests.
  - 297–298 wait for APK in prod.
  - #249 (Android push) needs the Redmi; #299 waits on it.
  - #291 only if user opens DEV.
  - Retro icebreaker choice not confirmed by user.

## 2026-12-02 · Todo app: richer tasks and quick-reply popup, cleanup, fightgrid key rotation and server restart  _(session 7dcd5c93)_
- **Asked:** richer task fields (numbers, priority, status, type/area, timeline, recurring), a quick-reply popup, project counters, deleting old TODO files, rotating the fightgrid Resend key, and restarting the fightgrid server.
- **Decided:** one global `#n` per task, not per-project keys (user: shorter to type). Priority is urgent/important/normal/low. Cookbook visibility is Família (default), Só eu, Link, Pública; Família covers all of a person's families (user). Tricky Snatchers goes to 1.2.0 (user). Moni uses Emerald (user). Rato keeps its name (user). Rato sounds stay quiet with a mute switch (user).
- **User said / committed to:** delete old task lists once their items are in the list. Pushing is allowed for personal repos, never Feedzai (user). Will test the Sumo Duel APK later, and do keystore backups and extensions on the new PC later.
- **Claude said / flagged:** a GitHub incident stopped CI starting on push. `sudo aa-remove-unknown` unloaded security profiles for snap apps until reboot. Claude read logs through the user's root SSH session by mistake. Ubuntu 26.04 upgrade left for later. The old Resend key was pasted into chat, so it counted as leaked.
- **Disagreed:** the Claude Code safety check blocked the PR merge even though the user had allowed pushes; the user asked why Claude asked them to push. Resolved: the user added settings rules for `gh pr merge`, `gh workflow run` and `docker stop/rm/kill`. The memory-write hook blocked non-Feedzai paths too; the user asked for it to block only Feedzai. Resolved: hook narrowed to non-personal paths.
- **Done:** richer tasks and quick-reply popup with project counters live on todo.bonavulpes.com (v0.2.0). 11 old TODO/NEXT files deleted, with open items moved into the list. Pushes done. Fightgrid Resend key rotated, tested by email, and old key deleted (#129). Server updated, rebooted onto the new kernel, and set to restart itself at 4 a.m. when needed (#176). Leftover Docker containers stopped. Test scripts use isolated containers. Cookbook visibility design approved. Memory file deleted (#126). Cancelled #43 and #168.
- **Open:**
  - Claude: build cookbook books/visibility (#162, important); Receitas test checklist (#177); app logos (#5); Sumo Duel Google sign-in (#178); nightly fightgrid backups (#130); move 13 apps to the UI kit (urgent); fix ColorPicker (#1, urgent); check fightgrid verification email (#133).
  - User: test Sumo Duel APK (#45); delete old Receitas Supabase once Daria and "M F" have signed in (#91); answer #36, #118, #120, #121; reboot to clear snap profile change; idea #179 (ways to reach the public).
- **Commits:**
  - b3eaac2 docs: old task list removed (all open items are in todo.bonavulpes.com)
  - cf8fe56 fix: a centred bv-dialog taller than the screen keeps its head and foot; only the body scrolls (the foot's buttons were cut off on phones)
  - ef72e71 fix: browser checks run without host networking (a leftover server on :8791 hung check.sh for 43 min)

## 2026-12-02 · UI kit 0.3 to 0.5, app tickets, and the task list (todo.bonavulpes.com)  _(session 934fc9e9, claude-opus-5-5)_
- **Asked:** Build the kit additions from APP-SURVEY.md, then page templates. Later: URGENT tickets for every app using the kit, and a single task list replacing NEXT.md/TODO/QUESTIONS files.
- **Decided:** One task list instead of scattered files (user: easier to follow up). Lock tasks, not repos (Claude proposed; user said yes to the task list). One style only, native HTML first, no kit renames (user rule). Backend guide will be language-neutral and comes later (user).
- **User said / committed to:** Will merge releases; asked for the lock-based task list and a backend guide, deferred for later. Asked Claude to work only on the kit for now, not on app tickets.
- **Claude said / flagged:** Two Claude sessions in one folder swept sheet code into commit `fbaf5dc` (misleading name, same code). Release PR merge was blocked by the permission classifier once; user ran `gh pr merge`. CSV rejected in favour of a Worker task app with claims that expire after 30 min. Kit overrides are about half kit gaps, half AI misuse.
- **Done:**
  - Kit: sheet, page header, avatar, popover menu, empty state, error line, choice cards, rank/podium, stepper, disclosure, combobox, carousel, templates page; Compose twins; print, footer, checkbox and chat fixes. Released 0.3.0 and 0.4.0 (0.4.0 merged to main).
  - Tickets: URGENT label and issues in 12 app repos; rato ticket in its NEXT.md. Audit script `scripts/kit-audit.py` added.
  - Task list app `todo`: Worker plus Durable Object, phone-first UI, claim/lease API, `todo.sh` for agents. 158 items imported, 2 added; live browser test passed.
  - Pointers in house CLAUDE.md, kit template and 11 repos rewritten; old NEXT/TODO files archived to `docs/archive/`. Kit template no longer creates TODO.md.
- **Disagreed:** User proposed a repo lock; Claude proposed per-task claims with expiry. The todo app was built on the task-claim design. User did not comment further on the lock.
- **Open:**
  - Claude: a password was printed in this chat (user ran `cat`); offered to rotate it. Not done.
  - User: decide whether to rotate the password.
  - User: approve or reject Cloudflare Access for the todo login (Claude unverified).
  - User: backend guide (deferred).
  - User: FightGrid PROGRESS.md kept in place (uncle uses repo).
  - Claude: CI for the last kit push was still queued when the session stopped.
- **Commits:**
  - 61cb493 docs: app survey of hand-built UI the kit should provide
  - fbaf5dc fix: sidebar header divider only in sidebar layouts (it leaked into the phone top bar)
  - b64ac78 chore(main): release 0.3.0 (#2)
  - c0b7f4b feat: bv-sheet (side panel on wide, bottom sheet on phones), .bv-scrim + --bv-scrim, backdrop click closes dialogs/sheets, commandfor fallback, 44px controls and phone card padding at phone widths
  - 8f30e22 feat: page header (bv-page-head), avatar (+sm/lg, stack), popover menu (native popover + bv.js placement/keys), empty state (bv-empty), error line (bv-error-text)
  - b81d0ac feat: page templates (site/templates.html): bv-auth sign in/register/reset with bv-divider, bv-chat (day dividers, bv-msg theirs/mine, composer), bv-settings/bv-setting rows
  - d838c7e feat: Compose twins BvSheet/BvSheetContent, BvAvatar, BvPageHead, BvEmpty, BvErrorText, BvDivider, BvSettingsGroup/BvSettingRow; README section for the new parts
  - b5acf24 feat: page templates: status/404/offline/loading, profile, notifications, list+detail, onboarding, game lobby, legal prose
  - 5292973 feat: choice cards, leaderboard + podium, number stepper, disclosure, combobox, carousel; print reset, 3-part footer, bv-check row, chat opens at newest; Compose BvChoice/BvRankRow/BvPodium/BvStepper and Fredoka weights
  - 893520d feat: page templates batch 2 (status/404/offline/loading, profile, notifications, list+detail, onboarding, game lobby, legal prose) merged from the templates worktree
  - e818410 chore(main): release 0.4.0 (#3)
  - 7eee250 feat: scripts/kit-audit.py reports how far an app goes around the kit (overrides, hand-built parts, literal colours, inline styles, stale vendored copies)
  - 19919e2 fix: a closed popover bv-menu is display:none (kit display:grid kept it on the page, invisible but catching clicks)
  - aff58dd fix: a link or button used as .bv-list__main reads as text (no blue underline), for rows with a checkbox beside the title
  - 1821835 docs: tasks moved to the one task list (todo.bonavulpes.com); NEXT/TODO archived
  - 42a5bab docs: session log

## 2026-12-02 (0.5 batch: everything left in the survey)
- What: choice cards, leaderboard/podium (medal tokens), stepper, disclosure, combobox, carousel, print reset, 3-part footer, bv-check row, chat opens at newest; templates (Sonnet subagent in a worktree, `src/pages.css`): status/404/offline/loading, profile, notifications, list+detail, onboarding, game lobby, legal prose; Compose BvChoice/BvRankRow/BvPodium/BvStepper + variable-font weights fixed. House CLAUDE.md: one session per worktree.
- Why: user said "do all" on the 19-item recommendation list.
- Open: list+detail pane switching on phones is app logic (no kit CSS). Later the same day: 0.4.0 merged (user ran gh pr merge); kit fixes found while building todo.bonavulpes.com: closed popover menu caught clicks (display:none now), link/button as `.bv-list__main` reads as text; `scripts/kit-audit.py` + urgent kit-adoption issues in 12 app repos; tasks now live in the one task list.

## 2026-12-02 (survey additions: 0.3.0 release + app parts + templates)
- What: released 0.3.0 (Release-As footer, merged release PR #2). Added `bv-sheet`, `.bv-scrim`/`--bv-scrim`, backdrop-click close + `commandfor` fallback (bv.js), 44px controls + phone card/stat padding at phone widths (not only coarse pointers), `bv-page-head`, `bv-avatar`(+stack), popover `bv-menu` (bv.js placement/keys), `bv-empty`, `bv-error-text`; templates page `templates.html` (`bv-auth`, `bv-divider`, `bv-settings`/`bv-setting`, `bv-chat`/`bv-msg`); Compose twins in `BvAppParts.kt`. All in `src/app.css` + states.mjs tests (desktop+phone, light+dark).
- Why: user asked to build the survey's top items in order (docs/APP-SURVEY.md).
- Open: a concurrent Claude session committed the first sheet CSS inside its own commit fbaf5dc; apps (cookbook, Moni, bicharada) still need to adopt the new parts and drop their overrides; release 0.4.0 PR pending the user's/my merge.

## 2026-11-26 (responsive layer)
- What: desktop+phone layer: `.bv-app` shell (sidebar / icon rail / bottom tab bar + More sheet), layout primitives, reflowing table/dialog/tabs/toolbar/cards, FE annoyance fixes in reset/base/tokens, `hover-gate.mjs` build step, demo `layouts.html` + `shell.html`, `scripts/responsive-check.sh` (wired into check.sh).
- Why: user wants a site built on desktop to port to phone in minutes.
- Open: Compose twin window size classes (TODO.md); `scripts/*` are kit-owned: flow responsive-check/hover-gate into `~/personal/kit`; bv-scoped.css gets the component rules but not the bare-element fixes.

## 2026-11-24 (0.3 review fixes)
- What: Fredoka display font (self-hosted), pressed/hover states for toggle groups, orange single focus ring, base-select dropdown, orange+cream stripes, unclipped tabs, working toasts (`bvToast`) + banners, orange list markers, neutral dark-grey dark theme with black outlines/shadows, grey disabled states, neutral selected list/menu items.
- Why: user review of 0.2 (rules recorded in CLAUDE.md "Design rules").
- Open: select popup only on-brand in Chromium 135+ (native elsewhere); not pushed/deployed; `scripts/states.sh` is the interactive check.

## 2026-11-30 (cookbook-driven kit additions)
What: quiet row buttons, form-row/actions/list-actions + stacked-surface gap, language picker with flags (+ Compose BvLanguagePicker), theme switch, footer. Why: cookbook premium look. Decision (user): kit keeps ONE style, no calm variant. Open: Compose theme switch not done.

## 2026-12-06 · Extensions onto the kit, element by element
- What: inventory of every UI element in the 6 extensions vs the kit (`docs/plans/extensions-kit-inventory.md`, brief `docs/plans/extension-kit-brief.md`). User approved the core set: bv-popup, bv-btn--block / bv-group--fill / bv-tabs--fill, bv-badge--success, bv-progress--sm, bv-section-title (released 0.6.0) + popup gutter fix. ColorPicker 1.3.0, SoundBooster 1.4.0, RedirectBlocker 1.3.0, MineSweeper 1.6.0, Rato 0.7.0 moved onto it; zips live on bonavulpes.com; before/after page updated.
- Why: user asked for each extension to be checked element by element against the kit.
- Decided: F1Lights keeps its genuine F1 look (user, reverted my kit commit). Icons, in-page toast, swatch, readouts, copy field stay app-side (user picked only the core set).
- Open: RedirectBlocker in-page blocking broken in Chromium (#342); ext-pack.py should update the site JSON (#344); user test tasks per extension.

## 2026-12-10 · Kit v1 gate, chunk 1 (#457, #458, #459)
- What: stylelint (standard + literal-colour rule) and eslint replace the colour grep; `scripts/gate-browser.sh` runs axe (all demo pages, light/dark, presets), AA token contrast and visual regression (`tests/visual/*.png`, 20 baselines, Docker image only; `scripts/update-baselines.sh`). All wired in `scripts/check-local.sh`.
- Fixes the gate found: carousel track focusable, theme switch labels (empty when data-label-* unset; aria-label when icon-only), shell New order aria-label, selected list row sub-text in ink, quiet-danger button lighter tint (AA in dark).
- Open: hover/pressed accent states are tested at 3:1 only (olive/mono presets fall short of 4.5); outlines and accent fills have no 3:1 rule.

## 2026-12-11 · Kit v1 Data part 1 (#444, #445, #446, #447)
- What: `bvFormat` (Intl, pt-PT/en/es-ES/ru, `data-bv-format`), `data-bv-state` four states (loading paints the content as skeleton shapes), stat delta (`data-trend` + `data-judgement`, verdict as a word) with `.bv-spark`, `.bv-datatable` (sort, filter, select + bulk bar, pager, sticky head, numeric columns). New demo page `site/data.html`; `bv.js` now bundles `src/format.js` (esbuild `--bundle`).
- Decided: new demo page instead of editing index.html (existing visual baselines untouched); budgets raised once (bv.js 9500 -> 14600, bv.css 20400 -> 22500, scoped 17700 -> 19500) because four features landed in one chunk.
- Open: tables read their rows once at load (re-render the wrapper to change data); `bv-table--stack` is not combined with the select column; `scripts/gate-browser.sh shots` writes the review screenshots.

## 2026-12-11 · Kit v1 Charts (#485, #448, #449, #450)
- What: bv.js split into core (9.2KB gzip) + `bv-data.js` (format, states, stat/spark, data table, charts; loads after the core, `window.bvKit` extension point); chart palette tokens (`--bv-chart-1..6`, good/progress/bad/neutral, each fill/-line/-mark) in the contrast gate; charts from a `<table>` in `figure.bv-chart` (line, area, bar stacked/100%, ranked signed, donut, spark, heat, waterfall, funnel, gauge, scatter), highlight, target ticks, reference lines, `data-select` -> `bv:select` kind "chart", `bvChart(el, spec)`, limits (fold into Other / console warning). Demo `site/charts.html`; `scripts/charts-shots.sh` takes the review screenshots.
- Decided: own SVG instead of Charts.css (`docs/decisions/0002-charts.md`); new page, so existing baselines are untouched (4 new charts-* entries). Budgets: bv.js 10100, bv-data.js 12000, bv.css 23800 (+1.2KB gzip for the palette and charts.css).
- Open: map chart (out of scope, noted on #450); the JS entry is `bvChart` (window + ES export), not `bv.chart`; tables inside charts are read at wire time and re-drawn when their cells change; gauge colour is fixed (no status thresholds yet).

## 2026-12-11 · Kit v1 Docs + app conventions (#146, #463, #465, #466, #467, #468)
- What: version banner in every built kit file (release-please keeps it current) + `bv.version` written by vendor.sh + kit-audit "behind by"; `scripts/app-conventions.py` (shipped to apps by vendor.sh); component reference pages generated from `docs/components.mjs` (build fails on an undocumented class); versioning promise, `DEPRECATED` registry in bv.js, `docs/MIGRATION.md`; Compose `BvStat`/`BvTag`/four-state twins + parity table; `.claude/skills/kit-screen`.
- Decided: one page per component group (21), not per class (113); conventions test is plain Python so apps need no node; gen-compose-tokens fixed (`color-mix(white 80%, ...)` was silently dropped, which broke the Compose build on main).
- Open: the skill is not yet exercised by a Sonnet worker (done-when of #468); component pages are not in the browser gate (checked once by hand: no console errors); `bv-conventions-ok` escape hatch is per line.

## 2026-12-12 · kit-adoption.py blind spots (#508)
- What: scanner respects .gitignore (`git ls-files -co --exclude-standard`), skips devtools/console/scripts dirs and test.js; style={}/style:prop are info (CSSOM), inline double count removed; new findings: copied dialog/sheet heads, tabs without panels, text-only loading, destructive handler without confirm, global element selectors, React label without htmlFor, page without h1, Tailwind count (info), themes set from script, Compose Material3 with a Bv twin; setAttribute/camelCase aria and ratchet-in-check-local count as wired. Every repo scans in under 0.6 s.
- Decided: site baseline raised for real new findings (4 own CSS 39->41 global ul/ol in components/doc.css; 5 theme 12->13 theme.js setProperty; 10 a11y 5->10: 2 pages without h1, 3 tab demos without panels) and lowered for 6 conventions 108->86 (style bindings and double counts gone).
- Open: heuristics, not proofs (destructive handler and label checks are file-level); the demo's tab examples have no tabpanel markup.

## 2026-12-12 · Kit 1.x adoption: reports, guardrails, first kit fixes  _(session 2f96697f, handoff)_
- Done: 17 adoption reports + ranked GAPS.md in docs/adoption/ (half secret; apps get tasks only); KIT-REQUESTS.md (how apps ask the kit); kit-adoption.py scanner + ratchet on site/ (#28, #31); copy behaviour + bv-code fix (#30); kit template v0.5.0 (responsive gate for worker kinds).
- Decided (user): kit first, then apps; burn-and-rebuild is the migration default; rules become failing checks; todo-v2 is the pilot (compare its real run with its pre-report, then adjust the others).
- In flight: PR #32 Compose gaps (Theme.Bv XML, BvSeg/TextField/Progress/Google, widget fill), ktlint fixed, CI unconfirmed: merge when green. Web parts chunk A (G3 version slot, G5 bvConfirm, G6 dense rows, G7 popup template, G9 swatch, G12 toast action, G14 identity dot): draft PR #33, all 7 parts coded and check-quick green per commit; left: full check.sh + CI, my screenshot review (~/.cache/review/parts-a/), dense rows squeeze at 320 px.
- Next: finish chunk A → merge #32 → pre-release 1.0.0-alpha.2 → todo-v2 tasks from docs/adoption/todo-v2.md. Then chunk B (G8, G10, G11, G13, G15), #503 demo-site cleanup, #504 ratchet in kit template, #509 ktlint in check-quick.

## 2026-12-12 · Demo site rebuilt from the generator (#554, #555)
- What: every site page except `v1/`, `csp/`, `templates/` is generated from `docs/site.mjs` + fragments in `docs/pages/` (kit parts only, `<div data-demo>` = live example + generated code/copy); the 6 hand-written pages are gone, old sections moved into the component pages (`docs/pages/components/`) and Forms/Data/States/Charts/Layouts/Templates/Theming/Tokens pages; shell demo is `templates/shell.html`; short home; Install/Adopt/Versioning/Requests/Upgrade written from README/docs.
- Decided: `doc.css` keeps only size knobs, preview frames, swatches, home showcase and the theme builder colour inputs (tokens only); phone tab labels stay short (Theme, Templates) with longer page titles; a gate scenario runs on the page that holds its component; component pages are now in the a11y/keyboard/motion gates.
- Open: visual baselines are stale (report only); the Guides pages are condensed copies of the md docs (can drift: render the md in the generator if that bites).

## 2026-12-22 · Perf gate flake and demo-site guardrail (#570, #503)
- What: the CLS flake had two causes, both races with the first paint. (1) templates.html: pages with their own script loaded `bv-data.js` without `defer`, so the kit wired only at DOMContentLoaded; under load a frame was painted between the last deferred script and that event (0.2416 when forced). `wire()` now also places the phone tabs and applies `data-min`, and every page and template loads `bv-data.js` and its page script with `defer blocking="render"`. The kit's MutationObserver starts with that first wiring too: started at DOMContentLoaded it missed a page script dropping `data-bv-state="loading"` just before, and the box stayed inert (detail template tabs). (2) charts.html and components/seg.html: Fredoka arriving after the first paint re-wrapped a title (0.0609 and 0.0232 when forced); three titles shortened so they take the same lines in both fonts.
- The perf mode has a second pass, `late`, that always delays the font and DOMContentLoaded, so a page passes or fails the same way on every run; the `fonts.html`/`layouts.html` skips are gone.
- Another load-only failure, fixed in the kit: a picked carousel dot jumped to the last one when the scroll took longer than 600 ms, in Firefox even without load (`states-firefox`); it now follows the scroll itself, no timer. Repro: `scripts/gate-browser.sh slow`.
- #503: `scripts/site-rules.py` (run by `scripts/site-conventions.sh`): app-conventions + kit-audit at 0 on site/, one token-only `doc.css`, no `<style>`/inline script; its self-test plants one violation of each kind.
- Open: apps still see the font swap itself (`font-display: swap`); a title that sits at the wrap edge can shift there too. (Reduced on 2026-12-23 by the stand-in fonts, see that entry.)

## 2026-12-23 · One branch for both (#570, #503)
- What: the checker commit from the unpushed `site-rules` branch joined this one. New tests: every tab of the detail template opens by click and arrow key (`gate-browser.sh slow`, also in `behaviour`, 3 engines; it fails on the kit from before the fix), and the perf step plants a late 100 px box on index.html and must see it, phone and desktop.
- Correction: the Firefox failure of 12-22 (`carousel dot moves to slide 3`) was the 600 ms carousel timer, fixed under #503, not the inert box of bce58df.
- Pictures main vs branch, 49 pages at 390 and 1440: 92 of 98 identical. The rest: the printed build id (index, install) and the three shortened titles (charts, components/seg).
- Later the same day (review of PR 54): the three titles are full again. Titles use local stand-in fonts at Fredoka's widths until it loads, and a chart's caption wraps beside its button, so late shift on charts.html went from 0.0609 to 0.0040 (limit 0.01). Fixed too: a carousel dot that could stick, the install snippets, a late pass that could go blind, a site-rules self-test that was too loose.
- Open: devices without Arial, Roboto or Liberation Sans keep the unscaled fallback; no real device was tried.
