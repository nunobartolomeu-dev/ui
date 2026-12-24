// Public API manifest: src/*.css + src/*.js -> api/current.json (sorted, deterministic; commit the output).
// api-check.mjs compares it with api/baseline.json (the frozen API). Run: node scripts/gen-api.mjs
// apiOf() is the one reading of the sources; api-diff.mjs uses it on older versions too.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** css and js: every src/*.css and src/*.js joined; tok: src/tokens.css */
export function apiOf({ css, js, tok }) {
  const sets = { classes: new Set(), parts: new Set(), modifiers: new Set(), tokens: new Set(), attributes: new Set(), events: new Set(), functions: new Set() };

  // classes: .bv-x (base), .bv-x__y (part), .bv-x--y / .bv-x__y--z (modifier); selectors in CSS only (strip comments and strings first)
  const sel = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, c] of sel.matchAll(/\.(bv-[a-z0-9]+(?:-[a-z0-9]+)*(?:__[a-z0-9]+(?:-[a-z0-9]+)*)?(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?)/g)) {
    const [head, mod] = c.split(/--(.+)/);
    const [base, part] = head.split("__");
    sets.classes.add(base);
    if (part) sets.parts.add(`${base}__${part}`);
    if (mod) sets.modifiers.add(c);
  }

  // tokens: custom properties declared in tokens.css (--bv-*), with the tier in effect
  const tierAt = [...tok.matchAll(/@tier (\w+)/g)].map((m) => [m.index, m[1]]);
  const tokens = {};
  for (const m of tok.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)) {
    const t = tierAt.filter(([i]) => i < m.index).pop();
    tokens[m[1]] = t ? t[1] : "other";
  }

  // attributes: data-bv-* in CSS selectors or read/written by JS
  // (minus state flags bv.js sets itself: they are internals, not markup an app writes)
  const INTERNAL_ATTRS = new Set(["data-bv-anchored", "data-bv-chart", "data-bv-ready"]);
  for (const [, a] of (`${sel}\n${js}`).matchAll(/\b(data-bv-[a-z0-9-]+)/g)) if (!INTERNAL_ATTRS.has(a)) sets.attributes.add(a);
  // events: bv:* dispatched (emit("x") or literal "bv:x")
  for (const [, e] of js.matchAll(/["'`]bv:([a-z-]+)["'`]/g)) sets.events.add(`bv:${e}`);
  for (const [, e] of js.matchAll(/\bemit\(\s*[^,()]+,\s*["']([a-z-]+)["']/g)) sets.events.add(`bv:${e}`);
  // functions: the public bv* names only (exports and window globals); unprefixed exports (draw, format, limit, wire) are internal helpers
  for (const [, n] of js.matchAll(/^export (?:const|function|async function|class) (bv[A-Z]\w*)/gm)) sets.functions.add(n);
  for (const [, n] of js.matchAll(/^\s*g\.(bv\w+)\s*=/gm)) sets.functions.add(n);

  const out = {};
  for (const [k, v] of Object.entries(sets)) if (k !== "tokens") out[k] = [...v].sort();
  out.tokens = Object.fromEntries(Object.entries(tokens).sort(([a], [b]) => (a < b ? -1 : 1)));
  const ordered = { classes: out.classes, parts: out.parts, modifiers: out.modifiers, tokens: out.tokens, attributes: out.attributes, events: out.events, functions: out.functions };
  return ordered;
}

const read = (f) => readFileSync(f, "utf8");
const files = (ext) => readdirSync("src").filter((f) => f.endsWith(ext)).sort().map((f) => `src/${f}`);
export const workingSources = () => ({ css: files(".css").map(read).join("\n"), js: files(".js").map(read).join("\n"), tok: read("src/tokens.css") });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ordered = apiOf(workingSources());
  mkdirSync("api", { recursive: true });
  writeFileSync("api/current.json", `${JSON.stringify(ordered, null, 1)}\n`);
  console.log("api/current.json:", Object.entries(ordered).map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : Object.keys(v).length}`).join(", "));
}
