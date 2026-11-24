// bv-scoped.css: bv.css minus everything that styles bare elements (reset, base, and :where(input...) etc. inside
// components). Only rules whose selectors mention a .bv- class survive, plus tokens, @font-face and @keyframes.
// For pages that embed foreign-looking content (the bonavulpes.com fox OS and its parody websites).
import { readFileSync, writeFileSync } from "node:fs";
import postcss from "postcss";
import parser from "postcss-selector-parser";
// Inside :where()/:is() lists drop the alternatives without a .bv- class (":where(.bv-input, input)" -> ":where(.bv-input)").
const narrow = parser((sels) => sels.walkPseudos((p) => {
  if (![":where", ":is"].includes(p.value) || p.parent?.parent?.type !== "root") return; // only top-level lists
  if (p.parent.toString().replace(p.toString(), "").includes(".bv-")) return; // already scoped by a class outside
  p.each((alt) => { if (!alt.toString().includes(".bv-")) alt.remove(); });
  if (!p.nodes.length) p.parent.remove();
}));
const [src, out] = process.argv.slice(2);
const root = postcss.parse(readFileSync(src, "utf8"));
root.walkAtRules("layer", (l) => { if (l.nodes && /^(reset|base)$/.test(l.params)) l.remove(); });
root.walkRules((r) => {
  if (r.parent.type === "atrule" && /keyframes$/.test(r.parent.name)) return;
  let up = r.parent; while (up && !(up.type === "atrule" && up.name === "layer")) up = up.parent;
  if (up && up.params === "tokens") return;
  const keep = r.selectors.map((s) => (s.includes(":where(") || s.includes(":is(") ? narrow.processSync(s) : s)).filter((s) => s.includes(".bv-"));
  if (keep.length) r.selectors = keep; else r.remove();
});
root.walkAtRules((a) => { if (a.nodes && a.nodes.length === 0) a.remove(); });
writeFileSync(out, root.toString());
