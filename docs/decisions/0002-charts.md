# 0002: charts are SVG drawn by bv-data.js from a table (not Charts.css)

Evaluated Charts.css (pure CSS charts from table markup) against our needs. From what I know of it, not re-verified in this task: it covers bar, column, line, area and
stacked, but has no donut, gauge, scatter, waterfall or funnel, draws marks with its own `--color-*` variables and fixed sizes (we need our tokens, `--bv-scale`, dark mode and
no px literals), has no hook for click-to-filter buttons, reference lines or a JS entry for fetched data, and adds its own CSS (we are near the bv.css budget).
Decision: draw SVG in `bv-data.js` (`src/charts.js`, about 6KB gzip), geometry in font-size units, colours from `--bv-chart-*` tokens through `data-c`, no inline styles (CSP-safe).
The `<table>` inside `figure.bv-chart` stays the source of truth: screen readers read it, "View as table" shows it, `bvChart(el, {type, labels, series})` builds it for fetched data.
Limits live in code: donut > 5 slices and unsigned ranked bars > 12 fold into "Other" with a console warning; other overflows (series > 5, bars > 12) only warn; `data-axis="time"` is exempt.
