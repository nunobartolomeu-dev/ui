# fightgrid: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Not on the kit and has its own look (Tailwind, `--fg-*` tokens). Shared with the user's uncle, and a FightGrid design system is being drafted (#11; `~/personal/fightgrid-ds`). Whether to adopt the BV kit (#12) is the user's call.

Effort: **L, only if adoption is chosen. The accessibility fixes are S to M and worth doing either way.**

## Today

Scanned: `97d6312` (2026-12-22), read only. `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 47 | 0 | 106 | 0 | 7 | 6 | 37 | 5 | 87 | 26 |

No kit copy. No CSP.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `frontend/src/pages/AdminPage.tsx:56`, `components/PostCard.tsx:277` (83 hits) | Inputs named only by a placeholder. | labels (or `aria-label`) |
| 2 | `frontend/src/components/PostCard.tsx:202`, `StoryViewer.tsx:68` and 4 more | Native `confirm()` for destructive actions. | a confirm dialog (`bvConfirm` if adopted) |
| 3 | `frontend/src/index.css:100-135` | Theme done by overriding Tailwind utility classes such as `.bg-white`. | tokens in its own design system |

## What the kit lacks for this app

Nothing found.

## Chunks, in order

1. **Ask: BV kit, own FightGrid kit, or both.** Done when: the user answered #11/#12.
2. **Label the inputs and replace native confirms (after telling the uncle).** Done when: the scanner's two counts are 0 and the backend and frontend tests pass.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- The 83 count is the scanner's; 2 samples were checked, some may be wrapped by a parent label.
