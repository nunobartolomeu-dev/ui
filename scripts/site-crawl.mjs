// Lists the interactive elements of every demo page (site/**/*.html, minus site/v1 and site/csp) as one TSV line each:
//   page <TAB> tag <TAB> label <TAB> bv/commandfor attributes
// Static HTML only (regex tag scan, no browser). Also lists the controls the page scripts build at runtime
// (createElement("button"|"input"|...) in site/*.js) so JS-generated controls are not missed.
// Usage: node scripts/site-crawl.mjs [site-dir]   (default: <repo>/site)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = process.argv[2] || join(ROOT, "site");
const SKIP = ["v1", "csp"];
const MAX = 40;

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return SKIP.includes(f) && dir === SITE ? [] : walk(p);
    return p.endsWith(".html") ? [p] : [];
  });

const INTERACTIVE = new Set(["button", "a", "input", "select", "textarea", "details", "summary", "label"]);
const ATTR_RE = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>/g;

const parseAttrs = (s) => {
  const out = {};
  for (const m of s.matchAll(ATTR_RE)) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return out;
};
const clean = (s) =>
  s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/g, " ")
    .replace(/\s+/g, " ").trim();
const trim = (s) => (s.length > MAX ? `${s.slice(0, MAX - 1)}…` : s);

// Inner text of an element: from its start tag to the next matching close tag (same name, depth-aware).
function innerText(html, start, tag) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  re.lastIndex = start;
  let depth = 1;
  for (const m of html.matchAll(re)) { // matchAll starts at re.lastIndex (start)
    if (m[1]) { if (--depth === 0) return html.slice(start, m.index); }
    else if (!/\/>$/.test(m[0])) depth++;
  }
  return html.slice(start, start + 200);
}

const ids = (html) => {
  const map = new Map();
  for (const m of html.matchAll(/<([a-zA-Z][\w-]*)\b[^>]*?\sid\s*=\s*["']([^"']+)["'][^>]*>/g)) {
    map.set(m[2], clean(innerText(html, m.index + m[0].length, m[1]))); // label text of the id'd element
  }
  return map;
};

// Visible label: aria-label > aria-labelledby text > label[for] text > text content > title/placeholder/value/name.
function labelOf(el, html, idMap, text) {
  if (el.attrs["aria-label"]) return el.attrs["aria-label"];
  if (el.attrs["aria-labelledby"]) {
    const t = el.attrs["aria-labelledby"].split(/\s+/).map((i) => idMap.get(i) ?? "").join(" ").trim();
    if (t) return t;
  }
  if (el.tag === "input" || el.tag === "select" || el.tag === "textarea") {
    const forId = el.attrs.id && html.match(new RegExp(`<label[^>]*\\sfor\\s*=\\s*["']${el.attrs.id}["'][^>]*>([\\s\\S]*?)</label>`, "i"));
    if (forId) return clean(forId[1]);
    const pre = html.slice(0, el.pos);
    const open = pre.lastIndexOf("<label");
    if (open >= 0 && !/<\/label>/i.test(pre.slice(open))) {
      const gt = html.indexOf(">", open);
      const close = html.indexOf("</label>", el.pos);
      return clean(html.slice(gt + 1, close < 0 ? el.pos + 200 : close));
    }
  }
  const t = clean(text);
  if (t) return t;
  return el.attrs.title || el.attrs.placeholder || el.attrs.value || el.attrs.name || el.attrs.src || el.attrs.href || "";
}

function scan(html) {
  const idMap = ids(html);
  const rows = [];
  for (const m of html.matchAll(TAG_RE)) {
    if (m[1]) continue; // close tags
    const tag = m[2].toLowerCase();
    const attrs = parseAttrs(m[3] || "");
    const dataBv = Object.keys(attrs).filter((k) => k.startsWith("data-bv-"));
    const isHashLink = tag === "a" && (attrs.href || "").startsWith("#");
    const interactive = INTERACTIVE.has(tag) || tag === "a" && attrs.href !== undefined || attrs.role === "tab" ||
      attrs.contenteditable !== undefined || attrs.commandfor !== undefined || dataBv.length > 0 ||
      attrs.role === "button" || attrs.tabindex === "0" || isHashLink;
    if (!interactive) continue;
    if (tag === "label" && dataBv.length === 0 && !attrs.commandfor) continue; // plain labels are not controls
    const el = { tag, attrs, pos: m.index };
    const isVoid = ["input", "select", "textarea"].includes(tag);
    const text = isVoid ? "" : innerText(html, m.index + m[0].length, tag);
    if (tag === "a" && !attrs.href && dataBv.length === 0 && !attrs.role) continue;
    if (tag === "label") continue;
    const label = trim(labelOf(el, html, idMap, text));
    const extra = [
      ...dataBv.map((k) => (attrs[k] ? `${k}=${attrs[k]}` : k)),
      ...(attrs.commandfor ? [`commandfor=${attrs.commandfor}`] : []),
      ...(attrs.command ? [`command=${attrs.command}`] : []),
      ...(attrs.role === "tab" ? ["role=tab"] : []),
      ...(attrs.contenteditable !== undefined ? ["contenteditable"] : []),
      ...(tag === "input" || tag === "select" || tag === "textarea" ? [`type=${attrs.type || tag}`] : []),
      ...(attrs.href && tag === "a" ? [`href=${trim(attrs.href)}`] : []),
    ];
    rows.push([tag, label, extra.join(" ")]);
  }
  return rows;
}

const pages = walk(SITE).sort();
const out = [];
for (const file of pages) {
  const page = relative(SITE, file);
  const html = readFileSync(file, "utf8");
  for (const [tag, label, extra] of scan(html)) out.push([page, tag, label, extra].join("\t"));
}

// Runtime-built controls: createElement("button" | "input" | ...) in the page scripts.
for (const f of readdirSync(SITE).filter((n) => n.endsWith(".js"))) {
  const src = readFileSync(join(SITE, f), "utf8");
  const hits = [...src.matchAll(/createElement\(\s*["'](button|input|select|textarea|details|summary|a)["']\s*\)/g)];
  if (hits.length) out.push(`# runtime (${f}): ${hits.map((h) => h[1]).join(", ")} created by script`);
}

console.log(out.join("\n"));
