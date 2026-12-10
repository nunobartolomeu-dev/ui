# Data views and app patterns: plan for the kit

What the kit should grow next so every app (dashboards, tools, admin pages, games' stats screens) gets data
views, states, identity and page layouts from the kit instead of hand-building them. These are well-known
patterns, adapted to our kit's rules: one style, tokens only, light + dark, phone first.

## 1. Concepts

### 1.1 Charts from tables
- **The data is a real `<table>` inside a `<figure>`.** A small kit script draws an SVG chart from it. The table is
  the thing you edit, the accessible fallback ("view as table") and what search/print/screen readers see. No
  hand-drawn SVG, no chart library, no build step.
- **Two ways in:** declarative (table in the markup) or one JS call with `{ type, labels, series }` for fetched data.
- **One chart, one job:**

| Type | Job | Typical use in our apps |
|---|---|---|
| line | trend over time | scores per week, money per month (Moni) |
| area | trend where volume matters | activity, time played |
| bar | compare categories; stacked / 100% for parts of a whole | spending per category, wins per mode |
| ranked bar (horizontal) | rank things; signed = gains vs losses | leaderboard, biggest expenses, what changed most |
| donut | share of a whole, few slices | budget split |
| spark | tiny trend inside a stat card, no axes | under a big number |
| heat | two dimensions at once | activity by weekday × hour |
| waterfall | how a number moved from start to end | month start → income → expenses → month end |
| funnel | drop-off stage to stage | onboarding steps, sign-up → first game |
| gauge | actual against a target | budget used, daily goal |
| scatter / bubble | two measures + a size, optional labelled quadrants | player skill vs games played |
| map | where things are (scale or category) | players per country |

- **Guidelines enforced in code, not in review:** cap series/slices (about 5) and bars (about 12); extra data is
  folded into "Other" or warned about in the console. A time axis is the explicit exception (one column per day,
  labels thin themselves).
- **A chart palette separate from the brand accent.** One series = one neutral colour; several = a fixed order of
  distinct hues, each with a darker same-hue stroke so light fills stay visible on light and dark surfaces;
  status series (good / in progress / bad) get fixed meaning colours. All as tokens.
- **Meaning per row, not per chart:** highlight one row ("you", "this month"), mark totals (waterfall), add a
  tooltip note, draw a per-column target tick, dashed reference lines ("goal", "average").
- **Charts as filters:** marks can be buttons; clicking emits an event with the selected labels so the page filters.
- **Numbers read cleanly:** compact units (`€48.2k`, not `48200`), tabular figures, right-aligned in tables,
  locale formatting via `Intl.NumberFormat` (PT/EN/ES/RU).

### 1.2 Four states for every view that loads data
1. **Loading:** skeleton shaped like the content (no lone spinner for whole pages).
2. **Empty:** says why and gives the next step ("No recipes yet · Add the first one").
3. **Error:** human sentence + retry + a reference the user can send.
4. **No access:** names what is missing and who can grant it; a read-only variant ("You can view, but not edit").

### 1.3 Identity and auth, the same way everywhere
- The server owns identity; the page asks one endpoint (`/api/me`) and the kit fills shell slots (user name/avatar,
  app name). Apps write no login UI of their own beyond the kit's sign-in screen.
- One shared sign-in flow per stack (Supabase auth, OAuth provider buttons: see the provider-button task).
- "No access" and "signed out" are kit states, not per-app pages.
- An **environment badge** in the shell on non-prod (`dev`) so nobody mistakes dev for prod.

### 1.4 Page patterns (start from a template, not a blank page)
| Template | For |
|---|---|
| dashboard | headline sentence → one strong row of stats (with sparks) → charts → "needs attention" list |
| table | search, sort, filter, select; bulk-action bar appears when rows are selected; pager |
| board / cards | items as tiles, status lanes |
| form | create/edit, inline validation, error summary; optional "continue with N problems?" confirm |
| detail | one record: header, facts list, tabs, history timeline |
| states | every component and the four states, the reference page |

- **Dashboards lead with one sentence** that says what matters now, then the numbers.
- **Deltas split direction from judgement:** arrow = up/down, colour = good/bad (fewer bugs is down + good).

### 1.5 Honest-data cues (small, never banners)
- "Demo" tag next to the title when the data isn't real; dashed outline around a demo block inside a live page.
- "AI" tag on generated or placeholder content.
- One source/freshness pill: live / stale / broken, with source and time in the tooltip.

### 1.6 Behaviour wired by attributes
- Tabs, segmented controls, chips, sortable/selectable/filterable tables, dialogs, toasts, progress values: all
  opt-in through `data-*` / ARIA attributes, wired by `bv.js`.
- A `MutationObserver` wires markup rendered later (SPAs), each element once. Apps write no glue JS.
- Sizes from data (`data-value="62"` → `--value: 62%`), so no inline styles and a strict CSP stays possible.

### 1.7 Discipline
- **One primary button per view;** the rest secondary or ghost.
- **Ration strong colour:** the accent is for the one main action and the active state; dark/strong surfaces at most
  once per page (e.g. one headline stat row).
- **Status is a word:** badges always carry text; colour alone never carries meaning.
- **Shell by size:** header nav for a few pages, side rail for many, collapsing on phones.

### 1.8 Enforcement and "done"
- **A conventions test in every app** (shipped by the kit, run by `scripts/check.sh`): vendored kit files unchanged
  (hash pinned), no inline styles in HTML or JS, no inline event handlers, no external fonts/CDNs, app CSS uses
  `--bv-*` tokens only, no `.bv-*` overrides, images have alt text. The test is the bar; apps never skip it.
- **Done means looked at:** every changed page at full width and at phone width, light + dark, in all four states,
  no console errors or chart warnings; the report lists which pages/states were checked.
- **An agent skill** wraps it: check the vendored kit is current → copy the closest template → follow the rules →
  run the done list.

## 2. Proposed kit additions
1. `bv-chart`: table-driven SVG charts (types above), chart palette tokens, limits + warnings, select events.
2. Number formatting helper (compact, percent, currency, locale).
3. State components: skeleton shapes, empty, error-with-retry, no-access / read-only.
4. Identity: `/api/me` contract, shell slots, env badge; together with the provider sign-in button.
5. Stat card with delta (direction + judgement) and spark.
6. Table upgrades: sort, filter, select, bulk-action bar, pager, sticky head, numeric columns.
7. Honest-data cues: demo tag, demo block, AI tag, source pill.
8. Page templates: dashboard, table, board, form, detail, plus the states reference page.
9. Auto-wiring in `bv.js` (MutationObserver, wire once) and `data-value` sizing.
10. Conventions test shipped to apps (replaces most of `kit-audit.py` as a hard gate).
11. Agent skill: "build a screen with the kit", with the done checklist.

## 3. How we use it and what improves

| Area | Today | With this |
|---|---|---|
| **Time** | each app hand-builds charts, empty/error screens, tables, login bits | copy a template, fill a table, done; an agent brief becomes "use the dashboard template" |
| **Consistency** | every app solves states and numbers differently | same states, same number format, same chart look in every app and both themes |
| **Quality** | missing empty/error states found by the user | four states required and checked; charts accessible by construction (the table) |
| **Accessibility** | depends on the app | tables behind charts, status as words, keyboard tabs, AA colours from tokens |
| **Enforcement** | `kit-audit.py` run by hand before UI merges | conventions test fails `check.sh` automatically in every app's CI |
| **Agent cost** | Sonnet workers re-derive layouts per screen | short briefs pointing at a template + skill; fewer review rounds |
| **Security** | inline styles/handlers block a strict CSP | no inline code → strict CSP possible everywhere |
| **Trust** | demo or stale data looks real | demo/AI/source cues make it obvious |

Where it pays first: Moni (budgets: waterfall, donut, gauge, tables), the todo app (lists, states, identity),
game stats/leaderboards (ranked bars, heat, stat cards), any admin page.

## 4. Prior art and further reading

Public sources that document these patterns; read them before building each part.

| Concept | Sources |
|---|---|
| Pick the chart by its job (ranking, change over time, part-to-whole, flow, spatial…) | [FT Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md), [EU data visualisation guide](https://data.europa.eu/apps/data-visualisation-guide/visual-vocabulary), [Royal Statistical Society: choosing a visualisation](https://royal-statistical-society.github.io/datavisguide/docs/choosing.html) |
| Charts drawn from a real HTML table (accessible fallback) | [Filament Group: jQuery Visualize](https://www.filamentgroup.com/lab/update-to-jquery-visualize-accessible-charts-with-html5-from-designing-with), [GOV.UK pe-charts](https://github.com/alphagov/pe-charts), [Canada WET-BOEW charts](https://wet-boew.github.io/wet-boew-legacy/v3.1/docs/ref/charts/charts-en.html), [data-chart](https://ryo-manba.github.io/data-chart/docs/getting-started), [A List Apart: accessible data visualisation](https://alistapart.com/article/accessibledatavisualization) |
| Separate chart palette, few categories | [Carbon: data-viz colour palettes](https://carbondesignsystem.com/data-visualization/color-palettes/), [EU guide: colour for categories](https://data.europa.eu/apps/data-visualisation-guide/colour-for-categories) (about 7 at most) |
| Sparklines, actual vs target, dashboard design | [Bullet graph (Stephen Few)](https://en.wikipedia.org/wiki/Bullet_graph), [Few: Why Most Dashboards Fail](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf) |
| Compact numbers, locale formatting | [MDN: Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat), [V8: Intl.NumberFormat](https://v8.dev/features/intl-numberformat) |
| Loading / empty / error states | [Carbon: empty states](https://carbondesignsystem.com/patterns/empty-states-pattern/), [Australian Agriculture DS: loading, error, empty](https://design-system.agriculture.gov.au/patterns/loading-error-empty-states), [Cloudscape: empty states](https://cloudscape.design/patterns/general/empty-states/), [NN/g: skeleton screens](https://nngroup.com/articles/skeleton-screens/) |
| Error summary in forms | [GOV.UK: error summary](https://design-system.service.gov.uk/components/error-summary), [GOV.UK: error message](https://design-system.service.gov.uk/components/error-message) |
| Status is a word, not colour alone | [WCAG 2.2 SC 1.4.1 Use of Color](https://w3.org/WAI/WCAG22/Understanding/use-of-color.html), [Red Hat: badge accessibility](https://ux.redhat.com/elements/badge/accessibility/) |
| One primary button per view | [Carbon: button usage](https://carbondesignsystem.com/components/button/usage), [Elastic EUI: buttons](https://eui.elastic.co/docs/components/navigation/buttons/guidelines), [Visa DS: button](https://design.visa.com/components/button/usage/) |
| Identity from the server, one "who am I" call | [Cloudflare Access: get-identity](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/application-token/), [Cloudflare Pages Access plugin](https://developers.cloudflare.com/pages/functions/plugins/cloudflare-access/), [oauth2-proxy: userinfo endpoint](https://oauth2-proxy.github.io/oauth2-proxy/features/endpoints) |
| Environment / test-data indicator | [Stripe: sandboxes and test mode](https://docs.stripe.com/sandboxes/dashboard/manage) |
| Behaviour wired by data attributes, including later DOM | [GitHub Catalyst: actions](https://github.github.com/catalyst/guide/actions) |
| No inline styles/handlers, strict CSP | [MDN: CSP style-src](https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy/style-src), [web.dev: CSP](https://web.dev/csp/) |
| Tokens enforced by a linter, not review | [stylelint-declaration-strict-value](https://npmjs.com/package/stylelint-declaration-strict-value), [Mozilla: use-design-tokens rule](https://firefox-source-docs.mozilla.org/code-quality/lint/linters/stylelint-plugin-mozilla/rules/use-design-tokens.html) |

Leverage notes: the conventions test can start from `stylelint-declaration-strict-value` (raw colours) plus a
few greps; number formatting is just `Intl.NumberFormat`; for identity on Cloudflare-hosted apps, Access already
exposes a get-identity endpoint.

## 5. Kit v1.0.0: the plan as tasks (2026-12-10)

Target: a kit good enough to sell. Easy theming (colours, fonts, every size), modern platform CSS, premade pages
with mocks, a clean contract with apps, and a strict gate. Tasks live in the task list (`todo.sh list -p ui`); each
group is one PR.

Corrections to the sections above:
- Several parts already exist: `bv-empty`, `bv-skeleton`, `bv-stat`, `bv-table`, `bv-status-page`, `templates.html` and `shell.html`. Extend them; don't re-add them.
- Charts: evaluate Charts.css (charts from `<table>` markup, pure CSS) before hand-rolling SVG (leverage first).
- Identity is a shell-slot contract filled by adapters (`/api/me`, Supabase, Cloudflare Access), not `/api/me` only.
- "No inline styles" applies to HTML and handwritten JS, not to framework-rendered style bindings.

| Group (one PR each) | Tasks |
|---|---|
| Theming | #317, #432 sizes + scale knob, #433 fonts, #434 token tiers, #435 theme builder |
| Platform | #436 cascade layers, #437 forced-colors, #438 reduced motion + RTL, #439 anchor positioning + container queries |
| Behaviour | #440 ES module + types + auto-wiring, #441 event API, #442 strict CSP, #443 SvelteKit/React |
| Data | #444 format, #445 four states, #446 stat card, #447 table, #448 chart palette, #449–#450 charts, #451 honest-data cues, #452 forms |
| Identity | #453 shell-slot contract + env badge, #224 sign-in button |
| Templates | #454 templates, #455 mocks, #456 scaffold |
| Gate | #457 stylelint/eslint, #458 visual regression, #459 axe + contrast, #460 keyboard, #461 3 browsers, #462 budgets, #463 conventions test for apps (+#146), #464 check.sh output |
| Docs | #465 component reference, #466 versioning + migration, #467 Compose parity, #468 agent skill |
| User | #469 approve scope, #470 review before release, #471 go for 1.0.0 |

Order: Gate (#457, #459, #458 first, so every later PR is checked) → Theming → Platform → Behaviour → Data → Identity → Templates → Docs.
