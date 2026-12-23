// Validates the `complete` record of docs/components.mjs (run by check-quick): every dimension is a pointer "file::needle" to a test that exists
// (the file has the needle), "n/a: reason", or { gap: "reason" }. A bare false, an empty reason or a pointer to nothing fails.
// It also fails when responsive.conf leaves out a component page.
import { readFileSync, existsSync } from "node:fs";
import entries from "../docs/components.mjs";

const DIMS = ["dark", "forced", "motion", "keyboard", "name", "phone"];
const errs = [];
const cache = {};
const ok = (id, key, v) => {
  const at = `${id}.${key}`;
  if (v && typeof v === "object" && "gap" in v) return typeof v.gap === "string" && v.gap.trim().length > 8 ? null : `${at}: gap needs a one-line reason`;
  if (typeof v !== "string") return `${at}: must be a "file::needle" pointer, "n/a: reason" or gap("reason"), got ${JSON.stringify(v)}`;
  if (v.startsWith("n/a:")) return v.slice(4).trim() ? null : `${at}: n/a needs a reason`;
  const i = v.indexOf("::");
  if (i < 0) return `${at}: "${v}" is not a file::needle pointer`;
  const [f, needle] = [v.slice(0, i), v.slice(i + 2)];
  if (!existsSync(f)) return `${at}: ${f} does not exist`;
  cache[f] ??= readFileSync(f, "utf8");
  return needle && cache[f].includes(needle) ? null : `${at}: no "${needle}" in ${f}`;
};
let gaps = 0;
for (const e of entries) {
  const c = e.complete;
  if (!c) { errs.push(`${e.id}: no complete record`); continue; }
  for (const d of DIMS) { const r = ok(e.id, d, c[d]); if (r) errs.push(r); else if (c[d]?.gap) gaps++; }
  if (!c.states || typeof c.states !== "object") errs.push(`${e.id}.states: must be an object`);
  else for (const [k, v] of Object.entries(c.states)) { const r = ok(e.id, `states.${k}`, v); if (r) errs.push(r); else if (v?.gap) gaps++; }
}
// the responsive gate visits the pages listed in responsive.conf: a component page missing there is not tested on any size (and an empty list tests nothing)
const pages = readFileSync("responsive.conf", "utf8").split("\n").filter((l) => /^page\s+\S/.test(l)).map((l) => l.replace(/^page\s+/, "").trim());
if (!pages.length) errs.push("responsive.conf lists no page: the responsive gate would check nothing");
for (const e of entries) if (!pages.includes(`components/${e.id}.html`)) errs.push(`${e.id}: components/${e.id}.html is not in responsive.conf, so the responsive gate skips it`);
if (errs.length) { console.error(`completeness: ${errs.length} problems\n  ${errs.join("\n  ")}`); process.exit(1); }
if (process.argv.includes("--gaps")) for (const e of entries) { for (const d of DIMS) if (e.complete[d]?.gap) console.log(`${e.id}.${d}: ${e.complete[d].gap}`); for (const [k, v] of Object.entries(e.complete.states)) if (v?.gap) console.log(`${e.id}.states.${k}: ${v.gap}`); }
console.log(`completeness: ${entries.length} components ok, ${gaps} gaps listed`);
