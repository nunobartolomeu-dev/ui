// Component reference generator: docs/components.mjs (+ parts, modifiers and tokens read from src/*.css) -> site/components/<id>.html + index.html.
// Fails (exit 1) when a `.bv-*` class used in src/*.css is in no entry, or an entry lists a class that does not exist. Run by scripts/build.sh.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import entries from "../docs/components.mjs";

const css = readdirSync("src").filter((f) => f.endsWith(".css")).map((f) => readFileSync(`src/${f}`, "utf8")).join("\n");
const used = new Set(css.match(/\.bv-[a-z0-9]+(?:-[a-z0-9]+)*/g)?.map((c) => c.slice(1)));
const listed = new Set(entries.flatMap((e) => e.classes));
const missing = [...used].filter((c) => !listed.has(c));
const stale = [...listed].filter((c) => !used.has(c));
if (missing.length || stale.length) {
  if (missing.length) console.error(`components: no entry in docs/components.mjs for: ${missing.join(", ")}`);
  if (stale.length) console.error(`components: entries list classes that do not exist in src/*.css: ${stale.join(", ")}`);
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const md = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const uniq = (a) => [...new Set(a)].sort();
const parts = (cls) => uniq(css.match(new RegExp(`\\.${cls}__[a-z0-9]+(?:-[a-z0-9]+)*`, "g")) ?? []).map((x) => x.slice(1));
const mods = (cls) => uniq(css.match(new RegExp(`\\.${cls}--[a-z0-9]+(?:-[a-z0-9]+)*`, "g")) ?? []).map((x) => x.slice(1));
const tokens = (cls) => uniq(css.match(new RegExp(`--${cls}(?:-[a-z0-9]+)*(?=\\s*:)`, "g")) ?? []);
const list = (items, empty) => (items.length ? `<ul>${items.map((i) => `<li>${md(i)}</li>`).join("")}</ul>` : `<p class="bv-muted">${empty}</p>`);
const codes = (items, empty) => (items.length ? `<p>${items.map((i) => `<code>${esc(i)}</code>`).join(" ")}</p>` : `<p class="bv-muted">${empty}</p>`);

const page = (title, body, nav) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}, Bona Vulpes UI</title>
  <meta name="color-scheme" content="light dark">
  <script src="../v1/bv.js"></script>
  <script src="../v1/bv-data.js" defer></script>
  <link rel="stylesheet" href="../v1/bv.css">
  <link rel="stylesheet" href="doc.css">
</head>
<body>
  <nav class="bv-cluster doc-top" aria-label="Site"><a href="../index.html">Bona Vulpes UI</a><a href="index.html">Components</a><a href="../layouts.html">Layouts</a><a href="../data.html">Data</a><a href="../charts.html">Charts</a><a href="../templates.html">Templates</a><a href="../templates/dashboard.html">Page templates</a><a href="../theme.html">Theme builder</a><button class="bv-btn bv-btn--sm" type="button" data-bv-theme-toggle>Theme</button></nav>
  <main class="bv-container bv-stack bv-gap-3 doc-ref">
${body}
${nav}
  </main>
</body>
</html>
`;

mkdirSync("site/components", { recursive: true });
for (const [i, e] of entries.entries()) {
  const all = e.classes;
  const body = `    <h1>${esc(e.name)}</h1>
    <p>${md(e.what)}</p>
    <h2>When</h2><p>${md(e.when)}</p>
    <h2>Example</h2>
    <div class="bv-card doc-live">${e.markup}</div>
    <pre class="bv-code"><code>${esc(e.markup)}</code></pre>
    <h2>Classes</h2>${codes(all, "")}
    <h2>Parts and modifiers</h2>${codes(uniq(all.flatMap((c) => [...parts(c), ...mods(c)])), "None: the base class is enough.")}
    <h2>Tokens</h2>${codes(uniq(all.flatMap((c) => tokens(c))), "No component tokens: it is themed through the shared tokens (colours, radius, border, shadow; see the README Theming section).")}
    <h2>Events</h2>${list(e.events, "None.")}
    <h2>Accessibility</h2><p>${md(e.a11y)}</p>
    <div class="doc-dd"><div><h2>Do</h2>${list(e.dos, "")}</div><div><h2>Don't</h2>${list(e.donts, "")}</div></div>
    <p>Demo: <a href="../${e.see}">${e.see}</a></p>`;
  const prev = entries[i - 1];
  const next = entries[i + 1];
  const nav = `    <nav class="bv-cluster" aria-label="Components">${prev ? `<a href="${prev.id}.html">&larr; ${esc(prev.name)}</a>` : ""}<a href="index.html">All components</a>${next ? `<a href="${next.id}.html">${esc(next.name)} &rarr;</a>` : ""}</nav>`;
  writeFileSync(`site/components/${e.id}.html`, page(e.name, body, nav));
}
const idx = `    <h1>Components</h1>
    <p>One page per component: what it is, when to use it, markup, tokens, events, accessibility, do and don't. Generated from <code>docs/components.mjs</code> and <code>src/*.css</code>; a build fails when a <code>.bv-*</code> class has no entry.</p>
    <ul class="bv-list">${entries.map((e) => `<li class="bv-list__item"><a class="bv-list__main" href="${e.id}.html">${esc(e.name)}</a><span class="bv-list__sub">${esc(e.classes.join(" "))}</span></li>`).join("")}</ul>`;
writeFileSync("site/components/index.html", page("Components", idx, ""));
console.log(`components: ${entries.length} pages, ${used.size} classes covered`);
