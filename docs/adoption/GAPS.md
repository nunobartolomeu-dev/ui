# Kit gaps across the adoption reports (2026-12-22)

Rebuilt from the "What the kit lacks" sections, against `main` `17db88b`. Count = reports that need it. The 2026-12-12
ranking (G1 to G16): `git show 4c03979:docs/adoption/GAPS.md`.

## Still missing

| # | Gap | Count | Apps | Note |
|---|---|---|---|---|
| 1 | Countdown timer (ring or text, urgent state, expiry event) | 3 | tricky-snatchers, CastleRun_v2, sumoduel | was G10 |
| 2 | Toast inside a content script's shadow root | 2 | RedirectBlocker, rato | was G11; user kept it app-side 2026-12-06: ask first |
| 3 | Picture choice cards / avatar picker | 2 | tricky-snatchers, sumoduel | was G15 |
| 4 | Stamp that tells builds apart: `bv.version` says `1.0.0-alpha.2` for every build since 2026-12-12 (add the commit) | 2 | todo-v2, bv-accounts | tooling |
| 5 | Using kit behaviour and `data-bv-state` from React / Svelte, written down | 2 | Moni, cookbook | docs |
| 6 | Refill a range after a programmatic value | 1 | SoundBooster | bug-like |
| 7 | Popup header tooltips default below | 1 | SoundBooster | bug-like |
| 8 | Icon swap by `aria-pressed` | 1 | SoundBooster | |
| 9 | Keyboard grid (roving tabindex); compact readout | 1 | MineSweeper | |
| 10 | Editor workspace shell | 1 | SvgMaker | |
| 11 | Landing / install page template | 1 | hotdrop | |
| 12 | Floating add button | 1 | todo-v2 | |
| 13 | Non-modal docked sheet | 1 | CastleRun_v2 | |
| 14 | Neutral and large static banner | 1 | tricky-snatchers | |
| 15 | Vertical tab rail, current table row | 1 | sumoduel | user picks in #326 |
| 16 | Media card; sheet header with close | 1 | cookbook | |
| 17 | Closable, draggable tabs; art folders ignored by `kit-audit.py` | 1 | bonavulpes-site | ask first |
| 18 | Money input | 1 | Moni | ask first |

## Shipped since 2026-12-12 (apps only need to re-vendor)

Copy (`data-bv-copy`), `vendor.sh --only`, `.kit-adoption.json` ignore list, version slot, `bvConfirm`, toast action and
key, dense and media rows, popup template, swatch, identity dot, chips, property rows, `bvChart` from plain data, and in
Compose `Theme.Bv`, `BvSeg`, text field, progress and the Google button.

## Not kit gaps

Game boards, maps, canvases, the cookbook Book, the parody OS on bonavulpes.com, F1Lights' look: app art, on tokens where
it is on the kit at all.
