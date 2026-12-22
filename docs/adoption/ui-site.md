# ui demo site (ui/site): kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Clean since the guardrail work: every kit part shown, no own CSS, no overrides, and a ratchet in `check-local.sh`.

Effort: **S.**

## Today

Scanned: `ui` main `17db88b` (other workers are changing `site/` now). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 25 | 125 | 0 | 0 | 0 | 0 | 14 | 0 | 1 | 2 |

Loads `site/v1/` directly. CSP present.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `site/components/layout.html:49` | A `role=tab` demo without `aria-controls` panels. | add the panel to the example |

## What the kit lacks for this app

Nothing found.

## Chunks, in order

1. **Give the tab demo its panel.** Done when: section 10 is 0 and `tests/adoption-baseline.json` is updated.

## Not confirmed, and scanner noise

- Section 8 hits are Supabase sample code, relative dates written as demo text and theme-builder number formatting.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/ui-site.md`.
