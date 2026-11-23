// Remove Open Props custom properties (--size-*, --ease-*, --radius-*, --border-size-*) that nothing references.
import { readFileSync, writeFileSync } from "node:fs";
const f = process.argv[2];
let css = readFileSync(f, "utf8");
const own = /--(?:size|ease|ease-in|ease-out|ease-in-out|ease-elastic|ease-squish|ease-spring|radius|border-size)-[\w-]+/;
const decl = new RegExp(`(?<=[{;])(${own.source}):[^;}]+;?`, "g");
for (let i = 0; i < 4; i++) {
  css = css.replace(decl, (m, name) => ((css.includes(`var(${name})`) || css.includes(`var(${name},`)) ? m : ""));
}
writeFileSync(f, css);
