// Loads every demo page at phone / tablet / desktop sizes, light + dark, saves screenshots and FAILS on horizontal overflow
// (document wider than the viewport, or a visible element sticking out that no scroller clips) and, on the touch profile,
// on small tap targets or sub-16px form fields (iOS zoom). Pages come from responsive.conf (via scripts/responsive-check.sh).
// Optional project-owned scripts/responsive-extra.mjs: default export async ({page, scheme, name, w, h, mobile, BASE, OUT, fail})
// runs once per size+scheme after the pages, for project-specific interactions.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE;
const OUT = "/out";
const PAGES = process.env.PAGES.split(/\s+/).filter(Boolean);
const NO_TOUCH = (process.env.NO_TOUCH || "").split(/\s+/);
const extra = await import("./responsive-extra.mjs").then((m) => m.default, () => null);
const SIZES = [["phone", 390, 844, true], ["tablet", 768, 1024, true], ["desktop", 1440, 900, false]];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let fails = 0;
const fail = (m) => { fails++; console.log("FAIL", m); };

const probe = () => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX; if (o !== "visible") { const r = p.getBoundingClientRect(); if (r.left >= -1 && r.right <= vw + 1) return true; } } return false; };
  for (const el of document.body.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || el.closest("svg:not(svg)") || el instanceof SVGElement && el.ownerSVGElement) continue;
    if (cs.clipPath !== "none" && el.offsetWidth <= 1) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) { if (!clipped(el)) out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? `.${el.className.trim().split(/\s+/).join(".")}` : ""} [${Math.round(r.left)},${Math.round(r.right)}] vw=${vw}`); }
  }
  return { sw: document.documentElement.scrollWidth, cw: vw, offenders: out.slice(0, 6) };
};
const touch = () => {
  const bad = [];
  for (const el of document.querySelectorAll("button, a.bv-btn, input:not([type=hidden]), select, textarea, [role=tab], .bv-app__nav-item")) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.display === "none" || cs.visibility === "hidden" || r.width === 0 || el.closest("[hidden], [inert]") || el.closest(".bv-app__nav-more") || el.matches(".bv-window__btn, .bv-close, [type=range]")) continue; // these get a bigger invisible hit area (::after) or a big thumb
    const box = el.matches("input[type=checkbox],input[type=radio]") ? 0 : 1;
    if (box && r.height < 43.5) bad.push(`${el.tagName.toLowerCase()}.${(el.className || "").toString().split(" ")[0]} h=${Math.round(r.height)}`);
    if (el.matches("input:not([type=checkbox],[type=radio],[type=range],[type=color]), select, textarea") && Number.parseFloat(cs.fontSize) < 16) bad.push(`font ${cs.fontSize} on ${el.tagName.toLowerCase()}`);
  }
  return bad.slice(0, 6);
};

for (const scheme of ["light", "dark"]) for (const [name, w, h, mobile] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, hasTouch: mobile, isMobile: mobile && name === "phone", deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: "load" });
    await page.addStyleTag({ content: "*{animation:none!important;transition:none!important}" });
    await page.waitForTimeout(250);
    const tag = `${p.replace(/\.html$/, "").replace(/[^\w-]+/g, "_")}-${name}-${scheme}`;
    const r = await page.evaluate(probe);
    if (r.sw > r.cw) fail(`${tag}: scrollWidth ${r.sw} > clientWidth ${r.cw}`);
    for (const o of r.offenders) fail(`${tag}: overflows viewport: ${o}`);
    if (mobile && !NO_TOUCH.includes(p)) for (const b of await page.evaluate(touch)) fail(`${tag}: touch: ${b}`);
    await page.screenshot({ path: `${OUT}/${tag}.png`, fullPage: p === "layouts.html" });
  }
  if (extra) await extra({ page, scheme, name, w, h, mobile, BASE, OUT, fail });
  await ctx.close();
}
await browser.close();
console.log(fails ? `${fails} responsive problem(s)` : "responsive: all checks passed");
process.exit(fails ? 1 : 0);
