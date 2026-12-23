---
name: kit-screen
description: Build or change a screen in an app with the Bona Vulpes UI kit (vendor the current kit, copy the closest template, follow the rules, run the conventions test and the done list). Use for any new page, dialog or state in a kit app.
---

# Build a screen with the kit

The kit lives in `~/personal/ui` (`README.md`, `site/templates.html`, `site/templates/`, `site/components/`). Screens are composed from kit parts; the app adds content, never its own look.

## 1. Vendor the current kit
`~/personal/ui/scripts/vendor.sh <app>/<vendor-dir>`; confirm with `python3 -I ~/personal/ui/scripts/kit-audit.py <app>` that the copy says `current`. Never edit vendored files. A missing part or a bug is a kit fix in `ui` first (small task in the task list), then re-vendor.

## 2. Pick the closest template
Open `~/personal/ui/site/templates.html` (screen sections) and `site/templates/` (full pages: shell, board, dashboard, detail, form, states, table). Copy the nearest one and edit the content. For a single part, read its page in `site/components/<name>.html` (markup, events, a11y, do/don't). Data views: `site/data.html` (stat, four states, table, cues) and `charts.html`.

## 3. Rules
- Kit classes only; no `.bv-*` overrides, no `style=`, no `on*=`, no literal colours (use `var(--bv-*)` or an app token declared on `:root`), `alt` on every image. Layout through `bv-stack`, `bv-cluster`, `bv-grid`, `bv-split`.
- App look = tokens on `:root` (colours as `light-dark(day, night)`, fonts, radius). Nothing else.
- Every view that loads data has all four states: `data-bv-state="loading|empty|error|noaccess"` (+ `readonly`) with the `data-empty-*` / `data-error-*` text. Say why it is empty, show an error reference, offer a retry.
- Honest data: label demo and generated content (`bv-tag--demo`, `bv-tag--ai`), show source and age (`bv-source`).
- Behaviour comes from bv.js (auto-wired, `bv:*` events); load `bv-data.js` after `bv.js`, in `<head>` with `defer blocking="render"` (no layout jump), only on pages with data parts. Dialogs are `<dialog>` opened with `commandfor`/`command`.
- Text: one `<h1>` per page, labelled controls, icon-only buttons have `aria-label`; PT is European Portuguese, strings go in the app's translation file, not the markup.

## 4. Run the checks
1. `python3 -I <vendor-dir>/app-conventions.py <app>` (also called by the app's `scripts/check.sh`): must print `ok`.
2. The app's `scripts/check.sh` green.
3. Done list, looked at for real (screenshots you actually view, headless Firefox/Playwright, audio muted, never Chrome): every changed page at **phone (390 px) and desktop (1440 px)**, **light and dark**, in **all four states**, plus a click on every control you touched (state changes, no page errors); **no console errors or chart warnings**.
4. Report which pages and states you checked. Anything you could not check goes in the report, not in silence.

Missing part or kit bug: file it the way `~/personal/ui/docs/KIT-REQUESTS.md` says (one task per gap, in project `ui`), use the closest kit part meanwhile, never hand-build it.

Out of scope: restyling the kit, adding style variants, new components without a kit task.
