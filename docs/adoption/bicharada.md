# bicharada (Compose): kit adoption report (2026-12-22, kit 1.0.0-alpha.2 + main `17db88b`)

Summary: The Compose app uses Material 3 with its own palette and four own parts; the kit copy is stale. No kit work since the first report, but the kit now has the parts it was missing.

Effort: **M (two or three PRs), after the user decides the restyle (#36).**

## Today

Scanned: `origin/main` `4083c72` (2026-12-12). `kit-audit.py` overrides: **0**.

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 3 | 1 | 36 | 0 | 0 | 0 | 1 | 1 | 1 | 4 |

Kit Compose copy in `shared/src/commonMain/kotlin/com/bonavulpes/ui/`: unstamped and behind (`kit-adoption.py` section 1). `site/privacy.html` is a hand-styled page.

## Findings (checked in the code), worst first

| # | Where | What | Kit part to use |
|---|---|---|---|
| 1 | `shared/.../bicharada/Ui.kt:177`, `193`, `217`, `226` | Own `Btn`, `Card`, `TopBar`, `Segmented`. | `BvButton`, `BvCard`, `BvSeg` (in the kit since 2026-12-12) |
| 2 | `shared/.../bicharada/Theme.kt:79-83` | `MaterialTheme` with its own colours. | `BvTheme` with app tokens |
| 3 | `shared/.../bicharada/Ui.kt:308-309` | Literal Google button colours. | the kit's Compose Google button |
| 4 | `site/privacy.html:11-22` | Own colours, buttons and fonts on a web page. | kit prose page |

## What the kit lacks for this app

Nothing found.

## Chunks, in order

1. **Re-vendor the Compose kit and check it builds.** Done when: `kit-adoption.py` section 1 is 0; previews and screenshot tests pass.
2. **Replace the four parts and the theme (needs #36).** Done when: no private `Btn`/`Card`/`Segmented`; screenshots light and dark.
3. **Privacy page on the kit.** Done when: 0 literal colours in `site/`.

## Not confirmed, and scanner noise

- Nothing was built or rendered.
- Adoption task exists: #148.

Earlier, longer report (screens looked at, per-screen task list, written against 1.0.0-alpha): `git show 4c03979:docs/adoption/bicharada.md`.
