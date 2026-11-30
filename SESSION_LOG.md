# Session log

Newest first. Written automatically at the end of each Claude Code session (see ~/personal/scripts/session-log.sh): decisions, commitments, disagreements, open points.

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
