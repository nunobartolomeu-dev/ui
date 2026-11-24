# TODO

## You (the user's manual steps, decisions, accounts)
- [ ] Create `.env` from `.env.example` (Cloudflare API token with Pages edit + DNS edit, account id).
- [ ] Run `scripts/ci-secrets.sh` (pushes the Cloudflare secrets to GitHub Actions).
- [ ] Run `scripts/deploy.sh setup` (creates the Cloudflare Pages project and custom domains; if it reports DNS records it could not create, add them in Cloudflare).

## Claude (engineering tasks)
Kit rollout (handoff 2026-11-24). Done + pushed: bonavulpes-site 0.1.2, SoundBooster 1.2.1, RedirectBlocker 1.1.1,
ColorPicker 1.1, SvgMaker 0.2.0, MineSweeper 1.4.0, Sumo Duel 3.1.0 (live), Compose twin in `compose/` (Bicharada wired,
screens NOT restyled: user said "not yet"). Before/after page: https://claude.ai/artifact/VxWpyt8xt37WEQ7xE15Pnh
(source in the session scratchpad; rebuild per app from `scripts/shots.sh` PNGs). Patterns: extension popups =
SoundBooster/ColorPicker; behaviour-heavy apps get a Playwright test BEFORE the restyle (MineSweeper `scripts/game-test.mjs`);
themed games use the theme contract (Sumo Duel: black buttons + orange hard shadow, Zen Maru Gothic for Japanese).
- [x] Rato 0.6.1 (local only): popup on the kit + new sleepy-rat-mouse logo (user design), on the before/after page.
- [x] Moni RealBudget 0.2.0: on the kit, gemstone themes drive kit tokens; on the before/after page. Open: default theme Amber vs Amethyst (user).
  + ~29 components in `src/components/ui/`; map its vars to `--bv-*`, restyle those components with bv-* classes, toolbars
  icon-only + tooltips; Playwright smoke test first; shots of all 11 pages light/dark.
- [ ] Later: Receitas (needs the user's palette via the theme contract), image_compare (rebuilt earlier, unpushed).
- [ ] Waiting on the user: Sumo Duel account screens checked live; MineSweeper tried in Brave.
- Never: F1Lights (genuine-F1 look on purpose).

## Ideas / later
