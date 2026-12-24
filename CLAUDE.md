# ui: notes for Claude

House rules: `~/personal/CLAUDE.md`, stack: `~/personal/STACK.md`. Brief: `README.md`. Tasks (the user's steps, Claude's work, ideas) live in the one task list: `~/personal/scripts/todo.sh here` (https://todo.bonavulpes.com); claim a task before working on it, mark it done after.
Kind `static`, from the kit (`.copier-answers.yml`); the scripts the template ships (check, qa, deploy, dev, node, ci-secrets, responsive-check) are kit-owned: improve them in
`~/personal/kit` and flow with `~/personal/kit/scripts/update.sh`. Every other script here is ui-owned (build, states, kit-audit.py (how far an app goes around the kit),
hover-gate.mjs, prune-props, compose-*, vendor*...), plus `scripts/check-local.sh` (design gate, run by check.sh),
`responsive.conf` and `scripts/responsive-extra.mjs` (kit responsive gate inputs).
`scripts/kit-adoption.py <repo> [--json]` = read-only adoption report for one app (eleven sections, score table, file:line evidence; reuses kit-audit and app-conventions); see `docs/adoption/README.md`.

## How to check
`scripts/check.sh` must be green once before the PR/push (it is what CI runs; visual diffs are for review, not a gate: they print as "changed" and never fail it; `nice -n 10`, it takes the cross-worktree gate lock, at most `GATE_JOBS`=5 containers, each browser run uses up to `POOL`=4 pages at once; visual runs in the wave, perf alone at the end; the summary table ends with the wall time). Per commit run `scripts/check-quick.sh [gate modes]` (lint, ktlint when `compose/` changed, build, Chromium-only a11y + theme by default). Component states (disabled, loading, focus, hover): `tests/component-states.mjs`, alone with `scripts/gate-browser.sh states`. Fix the cause, never skip a step. The public API is frozen (`api/baseline.json`): removing/renaming fails; new API needs `node scripts/api-check.mjs --accept` and committing `api/`.

## Rules
- One branch + PR per chunk, docs-only to main (house rule); pushing main deploys **dev** only. Prod ships when the release-please PR is merged (same CI run).
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`...): `fix` bumps the last number, `feat` the middle one
  (Massive.Major.Minor = semver major.minor.patch). The Massive number is the user's: never use `!` or
  `BREAKING CHANGE` without their say (to reach 1.0.0 use a `Release-As: 1.0.0` footer when told).
- CI logic lives in the kit (`nunobartolomeu-dev/kit`, tag `v0`); `.github/workflows/*.yml` here are thin callers.
- Before finishing a task, write What/Why/Open in today's entry of `SESSION_LOG.md` and commit it with the work
  (a hook appends the commit list at session end).
- Skill for building a screen in an app with the kit: `docs/skills/build-a-kit-screen/SKILL.md` (keep it true when templates, states or checks change).
- Decisions worth remembering: `docs/decisions/NNNN-title.md`, a few lines each.
- Keep this file short: pointers, not histories.

## Design system (2026-11-23)
`scripts/states.sh` drives the demo (hover/click/focus/select/toast/banner, light+dark) into ~/.cache/review/ui5. `src/*.css` -> `scripts/build.sh` -> `site/v1/bv.css` (commit the output). `scripts/vendor.sh <dir>` copies it elsewhere. See README.

## Compose twin (2026-11-24)
`compose/` = Compose Multiplatform kit (package `com.bonavulpes.ui`: `BvTheme`, `BvButton/Card/Switch/Slider/Badge`). `BvTokens.kt` is generated from `src/tokens.css` by `scripts/gen-compose-tokens.mjs` (run by `build.sh`, commit it; never edit by hand). `scripts/vendor-compose.sh <dest> [fonts-dir]` copies it into an app; `scripts/compose-preview.sh` renders light+dark PNGs (Docker, JVM).
Widget part (2026-12-10): `compose/widget/` is a separate Android-only Gradle module (Jetpack Glance has no JVM target, so it can't sit in the shared sources); `BvWidget*` = Glance colour mapping from BvTokens (day/night), container, header, tick row, add button. `scripts/widget-preview.sh` compiles it and renders light+dark PNGs via Robolectric (Docker; rounded corners are not drawn in the PNGs, they apply on device, Android 12+).

## Design rules (user feedback, 2026-11-24; follow these)
- Display font: **Fredoka** (self-hosted woff2). Body stays system.
- Accent is **orange**; focus rings, selected states, markers (list bullets/numbers), slider fills are orange, never
  blue (blue = info only). Don't pair orange with yellow (stripes etc.); orange + white/cream instead.
- Dark mode: **black** outlines and hard shadows (no light-blue edges/blue shadows); surfaces **neutral very dark
  grey**, not navy-blue tinted. Never mix orange into dark surfaces (it turns brown): selected/active = solid orange
  with dark text, or a neutral highlight + orange bar.
- Every interactive state must be visible: hover, pressed/selected (`aria-pressed`, `aria-selected`), focus. Inactive
  tabs/segments still look clickable (1px outline).
- No native-looking widgets: style the select's open list too (`appearance: base-select` where supported).
- Feedback = toasts **and** banners (inline/page-top, dismissible), both must actually work in the demo.
- Verify interactive states (hover, click, focus, open select, toast/banner) in the browser, not only static shots.
- Everything is themable per app (user, 2026-11-24): colours, fonts, radius, borders, shadows are public tokens; no
  literal colours outside `src/tokens.css`. Never deploy without `scripts/check.sh` (it runs the browser state tests).

## Theming (2026-11-24)
Token tiers (2026-12-11): `src/tokens.css` is split base / semantic / component by `/* @tier */` comments; components never use the raw palette (stylelint); `scripts/gen-token-docs.mjs` (run by build.sh) writes the README token table from it, so document tokens by their CSS comments. `site/theme.html` (+ `theme.js`) is the theme builder; `tests/theme-gate.mjs` (gate mode `theme`) proves its printed `:root` block reproduces the preview.
All colours/styles are public tokens (contract in `src/tokens.css` + README "Theming"), overridable per app on `:root`. No literal colours outside `src/tokens.css` (check.sh greps). New component styles must use tokens (accent/status/radius-base/border-width/shadow-offset), never orange/green/px radii. `states.mjs` applies each demo preset (default/olive/mono) and asserts computed changes + no orange/Fredoka left.
- After moving any app onto the kit, add it to the shared before/after page https://claude.ai/artifact/VxWpyt8xt37WEQ7xE15Pnh (read it, add an `apps` entry, republish with only the new `img/before-<id>`/`img/after-<id>` files; "before" = a git worktree at the previous commit). Never send loose comparison PNGs (user, 2026-11-24).
- Notices (user, 2026-11-24, Moni): an info notice as a blue block inside the content "doesn't feel right"; use a full-width `bv-banner--page` strip under the header instead. The kit's dialog (orange head, hard shadow) is one of the user's favourite changes.
- Extension popups (SoundBooster, RedirectBlocker are the reference): the popup itself is the panel (`body` background `--bv-panel`, no bv-card outline/shadow at the edge), ~320px wide; screenshot with a tiny viewport + fullPage so shots crop to the content.
- Toolbars (user, 2026-11-24, on SvgMaker): icon-only `bv-btn--icon` buttons with the kit tooltip (`data-bv-tip`, shown above), distinct icons per action; group labels stay as text. The user loved the kit on SvgMaker ("modern and clean"): dense tools suit the kit well.
