// Frozen public API: regenerates api/current.json (scripts/gen-api.mjs) and compares it with api/baseline.json.
// Removed/renamed -> fail (needs a Massive bump). Added -> fail until deliberately accepted: node scripts/gen-api.mjs && node scripts/api-check.mjs --accept
import { readFileSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/gen-api.mjs"], { stdio: "ignore" });
const load = (f) => JSON.parse(readFileSync(f, "utf8"));
const items = (m) => new Set(Object.entries(m).flatMap(([k, v]) => (Array.isArray(v) ? v : Object.keys(v)).map((x) => `${k}: ${x}`)));
const A = items(load("api/baseline.json"));
const B = items(load("api/current.json"));
const removed = [...A].filter((x) => !B.has(x));
const added = [...B].filter((x) => !A.has(x));

if (removed.length) {
  console.error(`removed/renamed public API (needs a Massive bump; see README "Versioning promise"):\n  ${removed.join("\n  ")}`);
  process.exit(1);
}
if (process.argv.includes("--accept")) {
  copyFileSync("api/current.json", "api/baseline.json");
  console.log(`api/baseline.json updated (+${added.length})`);
} else if (added.length) {
  console.error(`new public API (run node scripts/api-check.mjs --accept to add it to the baseline):\n  ${added.join("\n  ")}`);
  process.exit(1);
} else console.log("api: unchanged");
