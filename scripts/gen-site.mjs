// Site generator: docs/site.mjs (nav) + docs/components.mjs (+ parts, modifiers and tokens read from src/*.css) -> site/components/<id>.html + index.html, each inside the kit app shell.
// Fails (exit 1) when a `.bv-*` class used in src/*.css is in no entry, or an entry lists a class that does not exist. Run by scripts/build.sh.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { mdToHtml } from "./md.mjs";
import entries from "../docs/components.mjs";
import { groups, componentScripts } from "../docs/site.mjs";
import { homeApps } from "../docs/home-app.mjs";

const css = readdirSync("src").filter((f) => f.endsWith(".css")).map((f) => readFileSync(`src/${f}`, "utf8")).join("\n");
const used = new Set(css.match(/\.bv-[a-z0-9]+(?:-[a-z0-9]+)*/g)?.map((c) => c.slice(1)));
const listed = new Set(entries.flatMap((e) => e.classes));
const missing = [...used].filter((c) => !listed.has(c));
const stale = [...listed].filter((c) => !used.has(c));
if (missing.length || stale.length) {
  if (missing.length) console.error(`site: no entry in docs/components.mjs for: ${missing.join(", ")}`);
  if (stale.length) console.error(`site: entries list classes that do not exist in src/*.css: ${stale.join(", ")}`);
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const md = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const uniq = (a) => [...new Set(a)].sort();
const parts = (cls) => uniq(css.match(new RegExp(`\\.${cls}__[a-z0-9]+(?:-[a-z0-9]+)*`, "g")) ?? []).map((x) => x.slice(1));
const mods = (cls) => uniq(css.match(new RegExp(`\\.${cls}--[a-z0-9]+(?:-[a-z0-9]+)*`, "g")) ?? []).map((x) => x.slice(1));
const tokens = (cls) => uniq(css.match(new RegExp(`--${cls}(?:-[a-z0-9]+)*(?=\\s*:)`, "g")) ?? []);
const list = (items, empty) => (items.length ? `<ul class="bv-list">${items.map((i) => `<li class="bv-list__item">${md(i)}</li>`).join("")}</ul>` : `<p class="bv-muted">${empty}</p>`);

// Completeness table + States strip (bar 4): what is proven for the component and by which test, plus live examples of its states.
const DIM_LABELS = [["dark", "Dark"], ["forced", "Forced colours"], ["motion", "Reduced motion"], ["keyboard", "Keyboard"], ["name", "Screen-reader name"], ["phone", "Phone"]];
const cell = (v) => {
  if (v && typeof v === "object") return `<span class="bv-badge bv-badge--yellow">Gap</span> <small>${esc(v.gap)}</small>`;
  if (v.startsWith("n/a:")) return `<span class="bv-muted">n/a</span> <small>${esc(v.slice(4).trim())}</small>`;
  const [f, ...n] = v.split("::");
  const name = n.join("::").replace(/\$\{[^}]*\}/g, "").replace(/\s+([:,])/g, "$1").replace(/\s+/g, " ").replace(/^:\s*|[:\s]+$/g, "").trim();
  const file = f === "responsive.conf" ? "responsive gate" : f.replace(/^.*\//, "").replace(/\.(mjs|conf)$/, "");
  return `<span class="bv-badge bv-badge--success">Proven</span> <small><a href="https://github.com/nunobartolomeu-dev/ui/blob/main/${esc(f)}">${esc(file)}</a> · ${esc(PRETTY[v] ?? (/^\["hover /.test(name) ? "each part changes under the mouse" : /^\["focus /.test(name) ? "each part shows the focus ring" : name))}</small>`;
};
const PRETTY = { "tests/gate.mjs::axe ${name}:": "accessibility scan, light and dark", "tests/gate.mjs::motion ${file}: reduced motion": "reduced motion leaves nothing moving", "tests/gate.mjs::forced ${name}: states differ": "forced colours: states stay distinguishable" };
const completeness = (c) => {
  const row = (label, v) => `<tr><th scope="row">${label}</th><td>${cell(v)}</td></tr>`;
  const rows = DIM_LABELS.map(([k, l]) => row(l, c[k])).join("");
  const st = Object.entries(c.states);
  const strip = st.length ? `<div class="bv-grid">${st.map(([k, v]) => `<div class="bv-card bv-stack"><h3 class="bv-section-title">${k[0].toUpperCase()}${k.slice(1)}</h3>${c.demos[k] ? `<div class="${c.demos[k].wide ? "bv-stack" : "bv-cluster"}">${c.demos[k].wide ?? c.demos[k]}</div>` : `<p class="bv-muted">No static example: see the live example above.</p>`}<p>${cell(v)}</p></div>`).join("")}</div>` : `<p class="bv-muted">No states of its own.</p>`;
  return `${section("Completeness", `<div class="bv-table-wrap"><table class="bv-table"><caption class="bv-sr-only">What is proven for this component</caption><thead><tr><th scope="col">Check</th><th scope="col">Proof</th></tr></thead><tbody>${rows}</tbody></table></div>`)}
${section("States", strip)}`;
};

const ICONS = {
  fox: `<symbol id="i-fox" viewBox="0 0 32 32"><path d="M3 3l9 5.5h8L29 3v15c0 6.5-6.5 11-13 11S3 24.5 3 18z" fill="var(--bv-accent)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="11.5" cy="15" r="1.6" fill="currentColor"/><circle cx="20.5" cy="15" r="1.6" fill="currentColor"/></symbol>`,
  home: `<symbol id="i-home" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></symbol>`,
  cube: `<symbol id="i-cube" viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></symbol>`,
  doc: `<symbol id="i-doc" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></symbol>`,
  brush: `<symbol id="i-brush" viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.400 0 2-.8 2-1.700 0-1.300-1-1.500-1-2.600 0-1 .8-1.700 1.800-1.700H17a4 4 0 004-4c0-4-4-8-9-8z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="8" cy="11" r="1.300" fill="currentColor"/><circle cx="12" cy="7.500" r="1.300" fill="currentColor"/><circle cx="16" cy="10" r="1.300" fill="currentColor"/></symbol>`,
  dots: `<symbol id="i-dots" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></symbol>`,
  sun: `<symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900l2.100 2.100M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></symbol>`,
};
const FAVICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M4 4l8 5h8l8-5v14c0 6-6 10-12 10S4 24 4 18z' fill='%23ffa649' stroke='%231d1a16' stroke-width='2.5' stroke-linejoin='round'/%3E%3C/svg%3E`;
const SPRITE = readFileSync("docs/sprite.svg", "utf8").trim().split("\n"); // the icons the live examples use (#i-plus, #i-trash...)
const ico = (n) => `<svg><use href="#i-${n}"/></svg>`;

// The home page is a story: a light top bar instead of the side menu, and its own headings. Its script runs in the head (it marks the page as scripted before the first paint), after the stylesheets: a script waits for those before it, and home.js reads bv.css's tokens.
const storyShell = (body) => `<header class="bv-header home-top">
  <a class="bv-header__logo" href="#top">${ico("fox")}<span>UI Kit</span></a>
  <nav class="home-nav" aria-label="Main"><a href="components/index.html">Components</a><a href="templates.html">Templates</a><a href="install.html">Guides</a></nav>
  <button class="bv-btn bv-btn--ghost bv-btn--icon home-js" type="button" data-bv-theme-toggle aria-label="Theme"><svg width="20" height="20"><use href="#i-sun"/></svg></button>
</header>
<main class="home-main">
${homeApps(body)}
</main>
<footer class="home-foot bv-muted">Bona Vulpes UI Kit. Made for my own apps; no guarantees.</footer>`;

// Every page lives in site/<dir>/; `root` is the way back to site/ ("" or "../").
// current = the href (as in docs/site.mjs) of the entry that gets aria-current="page".
const page = ({ title, sub, actions, current, body, scripts = [], root = "../", story = false }) => {
  const link = (href) => root + href;
  const item = (i) => `<a class="bv-app__nav-item" href="${link(i.href)}"${i.tab ? " data-bv-tab" : ""}${i.href === current ? ' aria-current="page"' : ""}>${i.tab ? ico(i.tab) : ""}${i.short ? `<span class="bv-hide-phone">${esc(i.name)}</span><span class="bv-hide-tablet bv-hide-desktop">${esc(i.short)}</span>` : `<span>${esc(i.name)}</span>`}</a>`;
  const moreHtml = groups.map((g, n) => `<div class="bv-app__nav-group" role="group" aria-labelledby="nav-g${n}">
        <div class="bv-app__nav-heading" id="nav-g${n}">${esc(g.name)}</div>
        ${g.items.map(item).join("\n        ")}
      </div>`).join("\n      ");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
  <title>${story ? esc(title) : `${esc(title)}, Bona Vulpes UI`}</title>
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="${FAVICON}">
  <script src="${root}v1/bv.js"></script>
${story ? "" : `  <script src="${root}v1/bv-data.js" defer blocking="render"></script>`}
${scripts.map((f) => `  <script src="${root}${f}" defer blocking="render"></script>`).join("\n")}
  <link rel="preload" href="${root}v1/fonts/fredoka-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${root}v1/bv.css">
  <link rel="stylesheet" href="${root}doc.css">${story ? `\n  <script src="${root}home.js"></script>` : ""}
</head>
<body>
<svg width="0" height="0" class="bv-sr-only" aria-hidden="true">
  ${[...Object.values(ICONS), ...SPRITE].join("\n  ")}
</svg>
${story ? storyShell(body) : `<div class="bv-app">
  <nav class="bv-app__nav" aria-label="Main">
    <a class="bv-app__brand" href="${root}index.html">${ico("fox")}<span>Bona Vulpes UI</span></a>
    <div class="bv-app__nav-more">
      ${moreHtml}
    </div>
    <button class="bv-app__more-btn" type="button" data-bv-more aria-expanded="false" aria-label="More">${ico("dots")}<span>More</span></button>
    <button class="bv-app__collapse" type="button" data-bv-nav-toggle aria-expanded="true" aria-label="Collapse menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
    <div class="bv-app__nav-footer"><span class="bv-list__main">Bona Vulpes UI<small class="bv-list__sub" data-bv-slot="version" data-src="${root}version.json"></small></span></div>
  </nav>
  <div class="bv-app__body">
    <header class="bv-app__top">
      <p class="bv-app__title">${esc(title)}</p>
      <div class="bv-app__actions">
        <button class="bv-btn bv-btn--ghost bv-btn--icon" type="button" data-bv-theme-toggle aria-label="Theme"><svg width="20" height="20"><use href="#i-sun"/></svg></button>
      </div>
    </header>
    <main class="bv-app__main bv-app__main--contained bv-stack">
      <header class="bv-page-head"><div class="bv-page-head__text"><h1 class="bv-page-head__title">${esc(title)}</h1><p class="bv-page-head__sub">${md(sub)}</p></div>${actions ? `<div class="bv-page-head__actions">${actions}</div>` : ""}</header>
${body}
    </main>
  </div>
</div>`}
</body>
</html>
`;
};

const section = (title, inner) => `      <section class="bv-stack"><h2 class="bv-section-title">${title}</h2>${inner}</section>`;
const card = (inner) => `<div class="bv-card bv-stack">${inner}</div>`;
const tags = (items, empty) => (items.length ? `<div class="bv-cluster">${items.map((i) => `<code class="bv-tag">${esc(i)}</code>`).join("")}</div>` : `<p class="bv-muted">${empty}</p>`);

// <div data-demo ...>live example</div> -> a bv-card with the example, then its code (from the same markup) in a bv-disclosure with a copy button.
const dedent = (s) => { const L = s.replace(/^\n+|\s+$/g, "").split("\n"); const n = Math.min(...L.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length)); return L.map((l) => l.slice(n)).join("\n"); };
let demoN = 0;
const demos = (src) => {
  let html = src;
  for (;;) {
    const m = /<div data-demo(?:="([a-z]*)")?([^>]*)>/.exec(html);
    if (!m) return html;
    let depth = 1;
    let i = m.index + m[0].length;
    for (const t of html.slice(i).matchAll(/<(\/?)div\b/g)) { depth += t[1] ? -1 : 1; if (!depth) { i += t.index; break; } }
    const inner = html.slice(m.index + m[0].length, i);
    const end = i + "</div>".length;
    const attrs = m[2].replace(/\sclass="([^"]*)"/, (_, c) => ` class="bv-card${m[1] === "bleed" ? " bv-card--flush" : ""} ${c}"`);
    const open = ` data-live${/class="/.test(attrs) ? attrs : `${attrs} class="bv-card${m[1] === "bleed" ? " bv-card--flush" : ""}"`}`;
    const id = `code-d${++demoN}`;
    const block = `<div${open}>${inner}</div>
<details class="bv-disclosure"><summary>Code</summary><div class="bv-disclosure__body bv-stack"><pre><code id="${id}">${esc(dedent(inner))}</code></pre><div><button class="bv-btn bv-btn--sm" type="button" data-bv-copy="#${id}">Copy</button></div></div></details>`;
    html = html.slice(0, m.index) + block + html.slice(end);
  }
};
const fragment = (name) => demos(readFileSync(`docs/pages/${name}.html`, "utf8"));
const first = (s) => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s;

const WIDE = new Set(["card", "stat", "state", "chart", "chat", "shell", "dense"]); // examples that fill their container: a cluster would squeeze them to a sliver
mkdirSync("site/components", { recursive: true });
for (const e of entries) {
  const all = e.classes;
  const extra = `docs/pages/components/${e.id}.html`;
  const body = [
    section("What", `<p>${md(e.what)}</p>`),
    section("When", `<p>${md(e.when)}</p>`),
    section("Example", `<div class="bv-card ${WIDE.has(e.id) ? "bv-stack" : "bv-cluster"}" data-example>${e.markup}</div>
      <details class="bv-disclosure"><summary>Code</summary><div class="bv-disclosure__body bv-stack"><pre><code id="code-${e.id}">${esc(e.markup)}</code></pre><div><button class="bv-btn bv-btn--sm" type="button" data-bv-copy="#code-${e.id}">Copy</button></div></div></details>`),
    existsSync(extra) ? fragment(`components/${e.id}`) : "",
    section("Classes", tags(all, "")),
    section("Parts and modifiers", tags(uniq(all.flatMap((c) => [...parts(c), ...mods(c)])), "None: the base class is enough.")),
    section("Tokens", tags(uniq(all.flatMap((c) => tokens(c))), "No component tokens: it is themed through the shared tokens (colours, radius, border, shadow; see Theming).")),
    section("Events", list(e.events, "None.")),
    section("Accessibility", `<p>${md(e.a11y)}</p>`),
    completeness(e.complete),
    `      <div class="bv-grid">${card(`<h2 class="bv-section-title">Do</h2>${list(e.dos, "")}`)}${card(`<h2 class="bv-section-title">Don't</h2>${list(e.donts, "")}`)}</div>`,
  ].filter(Boolean).join("\n");
  writeFileSync(`site/components/${e.id}.html`, page({ title: e.title ?? e.name, group: "Components", sub: first(e.what), current: `components/${e.id}.html`, body, scripts: componentScripts[e.id] ?? [] }));
}
const idx = `      <ul class="bv-list">${entries.map((e) => `<li class="bv-list__item"><a class="bv-list__main" href="${e.id}.html">${esc(e.name)}<small class="bv-list__sub">${esc(e.classes.join(" "))}</small></a></li>`).join("")}</ul>
      <p class="bv-muted">Generated from <code>docs/components.mjs</code> and <code>src/*.css</code>; the build fails when a <code>.bv-*</code> class has no entry.</p>`;
writeFileSync("site/components/index.html", page({ title: "Components", group: "Components", sub: "One page per component: what it is, when to use it, markup, tokens, events, accessibility, do and don't.", current: "components/index.html", body: idx }));

// Every other page: the fragment docs/pages/<page>.html in the shell (a fragment may start with <!--actions: ...--> for the page head buttons).
let pages = 0;
for (const g of groups) for (const it of g.items) {
  if (!it.page && !it.md) continue;
  let html = it.md ? [it.md, it.also].filter(Boolean).map((f) => mdToHtml(readFileSync(`docs/${f}`, "utf8"))).join("\n") : fragment(it.page);
  const actions = html.match(/^<!--actions:([\s\S]*?)-->\n?/);
  if (actions) html = html.slice(actions[0].length);
  writeFileSync(`site/${it.href}`, page({ title: it.title ?? it.name, group: g.name, sub: it.sub, actions: actions?.[1].trim(), current: it.href, body: html, scripts: it.scripts ?? [], root: "", story: it.story }));
  pages++;
}
console.log(`site: ${entries.length + 1 + pages} pages, ${used.size} classes covered`);
