// Scaffold check (scripts/scaffold-test.sh): every page template vendored into a fresh kit project (/site/<name>/<name>.html) loads
// from there with no console or page errors and no failed requests, renders its content from bv-mock, and has no sideways scroll on a phone.
import { chromium } from "playwright";

const BASE = process.env.BASE;
const NAMES = ["dashboard", "table", "board", "form", "detail", "states"];
let fails = 0;
const check = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); };
const browser = await chromium.launch();
for (const name of NAMES) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const bad = [];
  page.on("pageerror", (e) => bad.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") bad.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${BASE}${name}/${name}.html`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const s = await page.evaluate(() => ({ h1: document.querySelector("h1")?.textContent.trim(), kids: document.querySelectorAll("main *").length, loading: document.querySelectorAll("main [data-bv-state='loading']").length, links: [...document.querySelectorAll("a[data-tpl]")].length, sw: document.documentElement.scrollWidth, cw: innerWidth }));
  check(!!s.h1 && s.kids > 10 && (name === "states" || s.loading === 0), `scaffold ${name}: renders (${s.kids} elements, h1 "${s.h1}")`);
  check(s.links === 1, `scaffold ${name}: only its own nav entry is kept (${s.links})`);
  check(s.sw <= s.cw, `scaffold ${name}: no sideways scroll on a phone (${s.sw} <= ${s.cw})`);
  check(bad.length === 0, `scaffold ${name}: no console errors or failed requests${bad[0] ? ` (${bad[0]})` : ""}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
