# Kit 1.x adoption reports

One report per app that uses the kit: how it uses it today, what is wrong, and every change needed to move it onto
kit 1.x. Reports stay here (not in the apps); each app only gets tasks. Facts come from `scripts/kit-adoption.py
<repo>` (measured), judgement from a deep dive (screens looked at, phone + desktop, light + dark).

Order: todo-v2 (pre-report, first adopter) → extensions (RedirectBlocker, ColorPicker, MineSweeper, SoundBooster,
SvgMaker, rato) → apps (hotdrop, Moni, todo, tricky-snatchers, sumoduel, CastleRun_v2, cookbook, bonavulpes-site)
→ Compose (bicharada).

## Template (`docs/adoption/<repo>.md`)
```
# <repo>: kit adoption report (<date>, kit <version>)
Summary: 3 lines. Effort: S / M / L / XL (one line why).

## Today
Scanner numbers (paste the table). Kit copy version, how it is loaded, which kit parts it uses, which screens.

## Weaknesses and bad usage
Numbered, worst first. Each: what, where (file:line), why it matters (consistency, a11y, theming, upkeep).

## Kit gaps
Things the app needs that the kit lacks: each becomes a kit request (docs/KIT-REQUESTS.md), not an app task.

## Changes needed
Numbered, grouped by screen, each a small task with a "done when". This list becomes the app's tasks.

## Risks
What could break, what needs the user (decisions, visual calls).
```
