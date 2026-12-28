# 0003: Design rules of the owner

Word for word from CLAUDE.md, where they stood until 2026-12-28. "Held by" says what goes red when a rule is broken; the others need eyes.

## User feedback, 2026-11-24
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

## Per kind of screen
- After moving any app onto the kit, add it to the shared before/after page https://claude.ai/artifact/VxWpyt8xt37WEQ7xE15Pnh (read it, add an `apps` entry, republish with only the new `img/before-<id>`/`img/after-<id>` files; "before" = a git worktree at the previous commit). Never send loose comparison PNGs (user, 2026-11-24).
- Notices (user, 2026-11-24, Moni): an info notice as a blue block inside the content "doesn't feel right"; use a full-width `bv-banner--page` strip under the header instead. The kit's dialog (orange head, hard shadow) is one of the user's favourite changes.
- Extension popups (SoundBooster, RedirectBlocker are the reference): the popup itself is the panel (`body` background `--bv-panel`, no bv-card outline/shadow at the edge), ~320px wide; screenshot with a tiny viewport + fullPage so shots crop to the content.
- Toolbars (user, 2026-11-24, on SvgMaker): icon-only `bv-btn--icon` buttons with the kit tooltip (`data-bv-tip`, shown above), distinct icons per action; group labels stay as text. The user loved the kit on SvgMaker ("modern and clean"): dense tools suit the kit well.

## Held by
| Rule | Check |
|---|---|
| Fredoka, self-hosted | `tests/kit-rules.test.mjs`, stylelint (no file from another server), `scripts/states.mjs` (it loads) |
| orange for focus, selection, markers, slider fill; never blue | `tests/colour-roles.mjs` (gate mode `contrast`), each scheme and preset |
| no orange beside yellow | stylelint, for one gradient in one declaration; two parts next to each other need eyes |
| dark: neutral surfaces, black lines and shadows, no orange mixed in | `tests/colour-roles.mjs`; the demo presets that differ are listed there |
| hover, pressed, selected, focus visible | `tests/component-states.mjs`; the parts that do not change while held down are listed there (`NO_PRESS`) |
| inactive tabs keep an outline | `tests/colour-roles.mjs` |
| the select's open list, toasts, banners | `scripts/states.mjs` |
| tokens only, no raw palette, colours or px outside `src/tokens.css` | stylelint |
