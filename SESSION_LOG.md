# Session log

Newest first. Written automatically at the end of each Claude Code session (see ~/personal/scripts/session-log.sh): decisions, commitments, disagreements, open points.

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
