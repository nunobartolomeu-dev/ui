# Kit 1.0: the 5-year bar and the demo-site rebuild (plan, 2026-12-12)

Status: draft for the user's approval. Written after the user's review: "it should last at least 5 years with small
updates and additions… not even the demo got destroyed and rebuilt but it should have."

## What I saw (Opus, screenshots in ~/.cache/review/kit-audit)

- `index.html` is one 17,700 px (desktop) / 23,000 px (phone) page holding every section; its top nav has 15 links that
  overflow ("…Templates Pa") and lists "Data" twice.
- Component pages (`site/components/*`) use a different frame (a plain link row + a floating Theme button), not the
  kit's own `bv-app` shell. The site is two sites.
- PR #35 made the site rule-clean by patching; the structure stayed. Burn-and-rebuild was not applied to the kit's own demo.

## The 5-year bar ("1.0 final" means all of these hold)

1. **Frozen public API, enforced.** One manifest of every public class, part, modifier, `data-bv-*` attribute, `bv:*`
   event, JS function and token (generated from `src/` + `docs/components.mjs`). A snapshot check fails when anything is
   removed or renamed without a Massive bump; additions are free. Deprecations stay working for the whole major.
2. **Platform only.** Plain CSS + one small JS file, no framework, no build step for apps, no third-party requests.
   Works without JS for everything static; JS only enhances.
3. **Browsers, stated and tested.** Support policy in the README (last 2 years of Chromium, Firefox, Safari/WebKit);
   the states, behaviour, keyboard and a11y gates run in all three in CI (already true before this plan; PR #40 made the behaviour gate one step per engine).
4. **Every component complete:** light + dark, forced colours, reduced motion, keyboard, screen-reader names, phone and
   desktop, all interactive states. The reference page shows each of these (not prose claims).
5. **The docs are built from the kit and cannot drift.** Every site page is generated from data by one script and
   composed only of kit parts inside the kit's `bv-app` shell. `site/doc.css` holds tokens only. The site passes the
   same app rules and ratchet as any app.
6. **Proven in real apps.** TODO v2 fully on the kit (chunks 1-3 merged, 4 pending), plus one more app moved by the
   codemod path before 1.0 final.
7. **Upgrade path.** Versioned URL (`/v1/`), `vendor.sh`, changelog, upgrade guide, versioning promise (exists);
   a "what changed" diff per release generated from the API manifest.

## Site rebuild design

- **One shell for every page:** the kit's `bv-app` (desktop sidebar, tablet rail, phone bottom bar + More), brand fox,
  version slot, theme toggle. Sidebar groups:
  Start (Home, Install, Adopt an app) · Foundations (Tokens, Theming, Theme builder, Icons/fonts) ·
  Components (22 reference pages) · Patterns (Layouts, Forms, Data, Charts, States) ·
  Templates (screen templates, page templates) · Guides (Versioning, Requests, Upgrade).
  Phone bar: Home, Components, Templates, Theme, More.
- **One generator** (`scripts/gen-site.mjs`, replacing `gen-components.mjs`): `docs/site.mjs` (nav + pages + page
  bodies as data) and `docs/components.mjs` -> every `site/**/*.html`. Hand-written page HTML is deleted; page bodies
  are kit templates (component page = the kit's detail template; home = short landing).
- **Home is short:** hero, what's in the kit (cards to sections), the Image Compare showcase window, install. The old
  sections become their component/pattern pages.
- **Burned:** every current `site/*.html` except `v1/` (the built kit) and `csp/` (test fixture); `doc-*` layout
  classes beyond a token-only `doc.css`. Kept: demo behaviour (theme presets, live examples, copy-code), the existing
  gates (states, behaviour, a11y, theme, perf, visual), retargeted to the new URLs.
- **Behaviour list first:** before deleting, list every interactive thing on the current site (the states/behaviour
  tests already cover most) so the rebuild keeps each one.

## Tasks (one chunk = one PR, in order)

1. Behaviour list of the current site (Haiku; from the tests + a click crawl). Done when it is a checked-in list.
2. API manifest generator + snapshot check (bar 1). Done when removing a class from `src/` fails check-quick.
3. `docs/site.mjs` + `scripts/gen-site.mjs` + the shell; generate Components pages in it. Done when the 22 pages render
   inside `bv-app`, phone + desktop, light + dark.
4. Foundations, Patterns, Templates, Guides pages as data through the generator; burn the old pages. Done when no
   hand-written page HTML is left, `doc.css` is tokens only, every behaviour-list item passes.
5. Short home page. Done when it is under ~3 screens on desktop.
6. ~~WebKit in the gates~~: already the case (checked 2026-12-12, PR #40).
7. Per-component completeness matrix on each reference page (bar 4), generated: each state shown live.

## Way of working (user, 2026-12-12: spend upfront, not in execution)

- Shared scripts first: `~/personal/scripts/worker.sh` (worktree, identity, footer, quick check, PR) and
  `land.sh` (wait for CI, merge, clean up, close tasks); `shoot.sh` for every screenshot.
- Briefs name exact files and the done-when; workers run the quick check per commit, CI runs the full check.
- One session per chunk; handoff in SESSION_LOG.md, then /clear.
