// Loads every demo page at phone / tablet / desktop sizes, light + dark, saves screenshots and FAILS on horizontal overflow
// (document wider than the viewport, or a visible element sticking out that no scroller clips) and, on the touch profile,
// on small tap targets or sub-16px form fields (iOS zoom).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE, OUT = "/out";
const PAGES = ["index.html", "layouts.html", "shell.html", "fonts.html"];
const SIZES = [["phone", 390, 844, true], ["tablet", 768, 1024, true], ["desktop", 1440, 900, false]];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let fails = 0;
const fail = (m) => { fails++; console.log("FAIL", m); };

const probe = () => {
  const vw = document.documentElement.clientWidth, out = [];
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX; if (o !== "visible") { const r = p.getBoundingClientRect(); if (r.left >= -1 && r.right <= vw + 1) return true; } } return false; };
  for (const el of document.body.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || el.closest("svg:not(svg)") || el instanceof SVGElement && el.ownerSVGElement) continue;
    if (cs.clipPath !== "none" && el.offsetWidth <= 1) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) { if (!clipped(el)) out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""} [${Math.round(r.left)},${Math.round(r.right)}] vw=${vw}`); }
  }
  return { sw: document.documentElement.scrollWidth, cw: vw, offenders: out.slice(0, 6) };
};
const touch = () => {
  const bad = [];
  for (const el of document.querySelectorAll("button, a.bv-btn, input:not([type=hidden]), select, textarea, [role=tab], .bv-app__nav-item")) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === "none" || cs.visibility === "hidden" || r.width === 0 || el.closest("[hidden]") || el.closest(".bv-app__nav-more") || el.matches(".bv-window__btn, .bv-close, [type=range]")) continue; // these get a bigger invisible hit area (::after) or a big thumb
    const box = el.matches("input[type=checkbox],input[type=radio]") ? 0 : 1;
    if (box && r.height < 43.5) bad.push(`${el.tagName.toLowerCase()}.${(el.className || "").toString().split(" ")[0]} h=${Math.round(r.height)}`);
    if (el.matches("input:not([type=checkbox],[type=radio],[type=range],[type=color]), select, textarea") && parseFloat(cs.fontSize) < 16) bad.push(`font ${cs.fontSize} on ${el.tagName.toLowerCase()}`);
  }
  return bad.slice(0, 6);
};

for (const scheme of ["light", "dark"]) for (const [name, w, h, mobile] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, hasTouch: mobile, isMobile: mobile && name === "phone", deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "*{animation:none!important;transition:none!important}" });
    await page.waitForTimeout(250);
    const tag = `${p.replace(".html", "")}-${name}-${scheme}`;
    const r = await page.evaluate(probe);
    if (r.sw > r.cw) fail(`${tag}: scrollWidth ${r.sw} > clientWidth ${r.cw}`);
    for (const o of r.offenders) fail(`${tag}: overflows viewport: ${o}`);
    if (mobile && p !== "fonts.html") for (const b of await page.evaluate(touch)) fail(`${tag}: touch: ${b}`);
    await page.screenshot({ path: `${OUT}/${tag}.png`, fullPage: p === "layouts.html" });
  }
  if (name === "phone") { // phone-only interactions: More sheet and dialog sheet on the shell
    await page.goto(BASE + "shell.html", { waitUntil: "networkidle" });
    await page.click("[data-bv-more]"); await page.waitForTimeout(400);
    if (!(await page.locator(".bv-app__nav-more").isVisible())) fail(`more-sheet-${scheme}: did not open`);
    await page.screenshot({ path: `${OUT}/shell-phone-more-${scheme}.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    if (await page.locator(".bv-app__nav-more").isVisible()) fail(`more-sheet-${scheme}: Escape did not close`);
    await page.click("#dlg-btn"); await page.waitForTimeout(500);
    const box = await page.locator("#dlg").boundingBox();
    if (!box || Math.abs(box.x) > 1 || Math.abs(box.width - w) > 1 || box.y + box.height < h - 1) fail(`dialog-sheet-${scheme}: not a full-width bottom sheet ${JSON.stringify(box)}`);
    await page.screenshot({ path: `${OUT}/shell-phone-dialog-${scheme}.png` });
    await page.keyboard.press("Escape");
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(200);
    const last = await page.evaluate(() => { const m = document.querySelector(".bv-app__main").getBoundingClientRect(), n = document.querySelector(".bv-app__nav").getBoundingClientRect(); return n.top - m.bottom; });
    if (last < -1) fail(`tabbar-${scheme}: covers the end of the content by ${-last}px`);
    await page.screenshot({ path: `${OUT}/shell-phone-bottom-${scheme}.png` });
    await page.focus(".bv-app__main input[type=text]");
    if (await page.locator(".bv-app__nav").isVisible()) fail(`tabbar-${scheme}: still visible while typing`);
  }
  await ctx.close();
}
await browser.close();
console.log(fails ? `${fails} responsive problem(s)` : "responsive: all checks passed");
process.exit(fails ? 1 : 0);
