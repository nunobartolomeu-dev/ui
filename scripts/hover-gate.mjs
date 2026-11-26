// Gate every :hover rule behind @media (hover: hover) so touch screens never get a sticky hover state after a tap.
// Runs on the bundled bv.css (build.sh). Selectors with :hover inside :is()/:not() (e.g. ":is(:hover, :focus-visible)") are
// kept without the :hover alternative and duplicated, complete, inside the media query.
import { readFileSync, writeFileSync } from "node:fs";
import postcss from "postcss";
import parser from "postcss-selector-parser";

const FN = new Set([":is", ":where", ":not", ":has", ":matches"]);
const insideFn = (n) => { for (let p = n.parent; p; p = p.parent) if (p.type === "pseudo" && FN.has(p.value)) return true; return false; };
const info = (sel) => {
  let top = false;
  let nested = false;
  parser((r) => r.walkPseudos((p) => { if (p.value === ":hover") { if (insideFn(p)) nested = true; else top = true; } })).processSync(sel);
  return { top, nested };
};
// the selector without its nested :hover alternatives, or null when that would leave an empty :is()/:not()
const withoutNested = (sel) => {
  let empty = false;
  const out = parser((r) => {
    r.walkPseudos((p) => { if (p.value === ":hover" && insideFn(p)) p.remove(); });
    r.walkPseudos((p) => {
      if (!FN.has(p.value)) return;
      if (p.nodes.every((x) => x.nodes.length === 0)) empty = true;
      else for (const x of [...p.nodes]) if (x.nodes.length === 0) x.remove();
    });
  }).processSync(sel);
  return empty ? null : out;
};

const [file] = process.argv.slice(2);
const root = postcss.parse(readFileSync(file, "utf8"));
const rules = [];
root.walkRules((r) => { if (!(r.parent.type === "atrule" && /keyframes$/.test(r.parent.name)) && r.selector.includes(":hover")) rules.push(r); });
for (const r of rules) {
  if (r.parent.type === "atrule" && r.parent.name === "media" && r.parent.params.includes("hover: hover")) continue;
  const keep = []; // selectors that stay outside the media query
  for (const s of r.selectors) {
    const { top, nested } = info(s);
    if (!top && !nested) keep.push(s);
    else if (!top) { const w = withoutNested(s); if (w) keep.push(w); }
  }
  const media = postcss.atRule({ name: "media", params: "(hover:hover)" });
  media.append(r.clone());
  r.after(media);
  if (keep.length) r.selectors = keep; else r.remove();
}
writeFileSync(file, root.toString());
