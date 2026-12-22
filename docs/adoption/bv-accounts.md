# bv-accounts: kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: New app, already clean: kit auth card and prose page, no own CSS. Fix the wiring now, before the sign-in screens (#783) are built.

Effort: **S.**

## Today

Scanned: `origin/main` `f246631` (2026-12-22). A local branch `spike-google` is 3 commits ahead and was not scanned. `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 |

Kit copy in `public/bv/` with `bv.version`: identical to kit `e52461e` (2026-12-21), one commit behind.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `scripts/` | Neither `app-conventions.py` (vendored at `public/bv/`) nor `kit-audit.py` is run by any check. | `scripts/check-local.sh`, as in todo-v2 |
| 2 | `public/_headers` | No Content-Security-Policy on the site that will hold sign-in. | - |

## What the kit lacks for this app

- `bv.version` carries only `1.0.0-alpha.2`, which many different builds share (see GAPS.md).

## Chunks, in order

1. **Gate and CSP, before the sign-in UI.** Done when: a `style=` fails `check.sh`; a strict CSP is served with no console violation.
2. **Sign-in screens on kit parts only (#783, #785).** Done when: `bv-auth`, `bv-provider` for Google, `bv-field` with `data-bv-validate`; 0 overrides.

## Not confirmed, and scanner noise

- No screenshots were taken and nothing was run for this refresh: it is the scanner plus code reading.
- The two "hand-drawn Google button" hits are text links in `privacy.html`: scanner noise.
