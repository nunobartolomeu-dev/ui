# Brief: move one browser extension onto the kit (tasks #335-#340)

Inputs: the extension's section in `docs/plans/extensions-kit-inventory.md` (Element | Now | Kit part | Change),
`~/personal/CLAUDE.md` + the extension's CLAUDE.md, `~/personal/ui/CLAUDE.md` (design rules, popup notes),
kit catalogue `~/personal/ui/README.md` (+ `site/index.html` demo for markup).

New kit parts (approved 2026-12-06): `bv-popup` (+ `bv-popup__head`, width `--bv-popup-width`), `bv-btn--block`,
`bv-group--fill`, `bv-tabs--fill`, `bv-badge--success`, `bv-progress--sm`, `bv-section-title`.
NOT in the kit (user said keep them app-side, styled only with kit tokens): icon set, in-page toast, colour swatch,
compact stat/readout, mono copy field, rato item tiles and bar chart.

Steps
0. Read the repo's CLAUDE.md first. If it says the repo must not use the kit or must keep its own look, STOP and report; never overwrite a user rule.
1. `todo.sh claim <#n>`. Before shots: run the repo's shots script (or a tiny Playwright/Firefox script) on the
   current commit into `~/.cache/ext/<repo>/before/` (popup light+dark, plus every other surface).
2. Re-vendor the kit from `~/personal/ui/site/v1` (repo's `scripts/bv-sync.sh`, else `~/personal/ui/scripts/vendor.sh`),
   including `bv.js` if the extension uses toasts/range fill/theme.
3. Go element by element through the inventory table: replace hand-built parts and inline styles with the kit part;
   delete CSS that the kit now covers; never restyle `.bv-*`; app-specific parts use kit tokens only (no literal colours).
4. Gate: `python3 -I ~/personal/ui/scripts/kit-audit.py <repo>` shows 0 overrides; repo `scripts/check.sh` green.
5. After shots into `~/.cache/ext/<repo>/after/` (same set); look at them. Click every control on every surface in a
   browser test (stub chrome.* APIs as the shots script does) and assert the state changes and no page errors.
6. Bump the middle version number (manifest + CHANGELOG), commit (email dev.nuno.bartolomeu@gmail.com, only your
   files, Co-Authored-By/Claude-Session lines as given), push main, `todo.sh done <#n>`.
Stay in scope; if something outside the task is broken, `todo.sh note` it, stop and report.
Report <= 6 lines: what changed, audit/check result, shot dirs, anything left app-side.
