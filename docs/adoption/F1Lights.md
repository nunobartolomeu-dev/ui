# F1Lights: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: Not to be moved onto the kit: it is meant to look like a genuine F1 extension (user, 2026-11-24 and 2026-12-06, in its CLAUDE.md). Only accessibility points apply.

Effort: **none (kit); S if the accessibility points are wanted.**

## Today

Scanned: `bf8bdc2` (2026-12-06). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 0 | 26 | 0 | 19 | 0 | 0 | 0 | 1 | 2 |

No kit copy, by decision. The CSS, colour and font findings in sections 4 and 6 are the intended look.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `popup.html:55`, `popup.js` | The result (reaction time, jump start) is written into a plain `div`: a screen reader hears nothing. | `role="status"` (plain HTML) |
| 2 | `popup.html:22` onwards | The light state is colour only. | `aria-label` on the lights block, updated with the state |

## What the kit lacks for this app

Nothing found.

## Chunks, in order

1. **Announce state and result (only if the user wants it).** Done when: a screen reader hears lights on, lights out and the result, with no visual change.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
