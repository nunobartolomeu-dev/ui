# ui: notes for Claude

House rules: `~/personal/CLAUDE.md`, stack: `~/personal/STACK.md`. Brief, tokens and theming contract: `README.md`. Tasks: `~/personal/scripts/todo.sh here` (claim before, done after).
Kind `static`, from the kit (`.copier-answers.yml`). The scripts check, qa, deploy, dev, node, ci-secrets and responsive-check belong to `~/personal/kit`: change them there and bring them in with `~/personal/kit/scripts/update.sh`. The other scripts are ours; each says in its header what it does.

## How to check
- Per commit `scripts/check-quick.sh [gate modes]`; once before the push `scripts/check.sh` (what CI runs). A failure prints its log and the command to run that step again. Fix the cause, never skip a step.
- "changed" at the visual step is a report to look at, not a failure.
- Edit `src/`, never what `scripts/build.sh` writes (`site/v1`, `site/components`, `BvTokens.kt`, the README token table, `api/current.json`); commit its output with the source, the step `generated` fails on stale files.
- The public API is frozen: removing or renaming fails. New API: `node scripts/api-check.mjs --accept` and commit `api/`.
- Look at interactive states in the browser (hover, click, focus, open select, toast), not only at still pictures: `scripts/states.sh`.

## Rules
- Pushing main deploys **dev** only. Prod ships when the release-please PR is merged.
- `fix:` bumps the last number, `feat:` the middle one. The first ("Massive") number is the user's: never use `!` or `BREAKING CHANGE` without their say (to reach 1.0.0 use a `Release-As: 1.0.0` footer when told).
- CI logic lives in `nunobartolomeu-dev/kit` (tag `v0`); the workflows here only call it.
- Before finishing a task, write What/Why/Open in today's entry of `SESSION_LOG.md` and commit it with the work.
- Decisions worth remembering: `docs/decisions/NNNN-title.md`, a few lines each.
- After moving an app onto the kit, add it to the shared before/after page, never loose pictures: how, in `docs/decisions/0003-design-rules.md`.

## Design: what no check can see
The owner's rules word for word, and which check holds which: `docs/decisions/0003-design-rules.md`. Read it before changing a style or a token. Checks hold colours, tokens and states; these need your eyes:
- Orange goes with white or cream, never beside yellow, also when they are two separate parts.
- On dark, orange mixed into a surface turns brown: selected = solid orange with dark text, or a neutral highlight with an orange bar.
- No native-looking widgets. Feedback = toasts and banners, and both must work in the demo.
- An info notice is a full-width `bv-banner--page` strip under the header, not a blue block inside the content.
- Extension popups: the popup itself is the panel, no card outline or shadow at its edge.
- Toolbars: icon-only `bv-btn--icon` with `data-bv-tip`, a different icon per action, group labels as text.

## Open when
- building a screen with the kit, or changing a template, state or check the skill names: `docs/skills/build-a-kit-screen/SKILL.md` (apps' agents follow it to the letter)
- a component: its entry in `docs/components.mjs` (one per component, with the test behind each state)
- an app's use of the kit: `docs/adoption/README.md`
- Compose or the Android widget: the headers of `scripts/vendor-compose.sh`, `scripts/compose-preview.sh` and `scripts/widget-preview.sh`. The widget is a module of its own because Jetpack Glance has no JVM target.
