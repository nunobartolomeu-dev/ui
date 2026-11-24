// Drives the demo page through every interactive state, light + dark. Run via scripts/states.sh (Playwright in Docker).
import { chromium } from "playwright";
const BASE = process.env.BASE;
const OUT = "/out";
const browser = await chromium.launch();
let fails = 0;
const check = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); };

for (const scheme of ["light", "dark"]) {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1.5 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => check(false, `${scheme} page error: ${e.message}`));
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
  await page.evaluate(() => document.fonts.ready);
  const snap = async (loc, name, pad = 0) => {
    await loc.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(350);
    await loc.screenshot({ path: `${OUT}/${scheme}-${name}.png` });
  };
  const pressed = (loc) => loc.getAttribute("aria-pressed");
  const demo = (section, n = 0) => page.locator(`#${section} .doc-demo`).nth(n);
  const away = () => page.mouse.move(2, 2);

  check(await page.evaluate(() => CSS.supports("appearance", "base-select")), `${scheme}: base-select supported by this Chromium`);
  check(await page.evaluate(() => document.fonts.check('16px Fredoka')), `${scheme}: Fredoka loaded`);

  // hero
  await snap(page.locator(".doc-hero"), "01-hero");

  // button group: before, hover, after click, toggle
  const grp = demo("buttons", 1);
  const week = grp.getByRole("button", { name: "Week" });
  const day = grp.getByRole("button", { name: "Day" });
  const bold = grp.getByRole("button", { name: "Bold" });
  const ital = grp.getByRole("button", { name: "Italic" });
  await snap(grp, "02a-group-before");
  await week.hover(); await page.waitForTimeout(250); await snap(grp, "02b-group-hover-week");
  await week.click(); await away(); await page.waitForTimeout(250);
  check((await pressed(week)) === "true" && (await pressed(day)) === "false", `${scheme}: segmented click moves aria-pressed`);
  await snap(grp, "02c-group-after-click-week");
  await bold.click(); await ital.hover(); await page.waitForTimeout(250);
  check((await pressed(bold)) === "true", `${scheme}: toggle Bold -> pressed`);
  await snap(grp, "02d-group-bold-on-hover-italic");
  await bold.click(); await away(); await page.waitForTimeout(200);
  check((await pressed(bold)) === "false", `${scheme}: toggle Bold again -> unpressed`);
  await snap(page.locator("#ic-seg, .bv-group[aria-label=View]").first(), "02e-segmented-showcase");

  // forms
  const f1 = page.locator("#f1"); await f1.click(); await page.waitForTimeout(250);
  await snap(demo("forms", 0), "03a-forms-focus-input");
  const ring = await f1.evaluate((el) => { const c = getComputedStyle(el); return { shadow: c.boxShadow, outline: `${c.outlineStyle} ${c.outlineWidth}`, border: c.borderColor }; });
  console.log(`     ${scheme} focus ring: ${JSON.stringify(ring)}`);
  check(!/(11, 91, 211|158, 201, 255|0, 0, 255)/.test(JSON.stringify(ring)), `${scheme}: focus ring not blue`);
  await page.locator("#f5").click(); await page.waitForTimeout(250); await snap(page.locator("#f5"), "03b-focus-textarea");
  // open select
  const sel = page.locator("#f3");
  await sel.evaluate((el) => el.scrollIntoView({ block: "center" })); await page.waitForTimeout(200);
  await sel.click(); await page.waitForTimeout(500);
  const bb = await sel.boundingBox();
  await page.screenshot({ path: `${OUT}/${scheme}-03c-select-open.png`, clip: { x: Math.max(0, bb.x - 20), y: Math.max(0, bb.y - 230), width: 380, height: 380 } });
  await page.keyboard.press("ArrowDown"); await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/${scheme}-03d-select-open-kbd.png`, clip: { x: Math.max(0, bb.x - 20), y: Math.max(0, bb.y - 230), width: 380, height: 380 } });
  await page.keyboard.press("Escape"); await away();
  await snap(sel, "03e-select-closed");

  // checkbox / radio / switch / range
  await snap(demo("forms", 1), "04-check-radio-switch-range");
  await page.getByLabel("Remember me").hover(); await page.waitForTimeout(150);
  await page.getByLabel("Sound").check(); await away(); await page.waitForTimeout(300);
  await snap(demo("forms", 1), "04b-after-checks");

  // cards (stripes) + tabs
  await snap(demo("surfaces", 0), "05-cards");
  const tabsWrap = demo("surfaces", 2);
  const tabs = page.locator("#tabs");
  await snap(tabsWrap, "06a-tabs");
  await tabs.getByRole("tab", { name: "Details" }).hover(); await page.waitForTimeout(250); await snap(tabsWrap, "06b-tabs-hover");
  await tabs.getByRole("tab", { name: "Settings" }).click(); await away(); await page.waitForTimeout(250);
  check(await page.locator("#p3").isVisible(), `${scheme}: tab click shows panel`);
  await snap(tabsWrap, "06c-tabs-after-click");
  const tabBox = await tabs.getByRole("tab", { name: "Settings" }).boundingBox();
  const barBox = await tabs.boundingBox();
  check(tabBox.y >= barBox.y + 1, `${scheme}: tab top inside the tab bar (not clipped)`);

  // toasts
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator("#feedback").evaluate((el) => el.scrollIntoView());
  for (const t of ["success", "danger", "info"]) await page.locator(`[data-toast=${t}]`).click();
  await page.waitForTimeout(500);
  const n = await page.locator(".bv-toast").count();
  check(n === 3 && (await page.locator(".bv-toast").first().isVisible()), `${scheme}: 3 toasts visible (${n})`);
  const tb = await page.locator(".bv-toasts").boundingBox();
  check(tb.x + tb.width <= 1200 && tb.y + tb.height <= 900 && tb.y > 0, `${scheme}: toasts inside viewport`);
  await page.screenshot({ path: `${OUT}/${scheme}-07a-toasts.png`, clip: { x: 700, y: 520, width: 500, height: 380 } });
  await page.locator(".bv-toast .bv-close").first().click(); await page.waitForTimeout(500);
  check((await page.locator(".bv-toast").count()) === 2, `${scheme}: toast close button removes it`);
  await page.waitForTimeout(4600);
  check((await page.locator(".bv-toast").count()) === 0, `${scheme}: toasts auto-dismiss`);

  // banners
  await snap(page.locator("#banners"), "08a-banners-inline");
  await page.locator("#banners .bv-close").first().click(); await page.waitForTimeout(100);
  check(!(await page.locator("#banners .bv-banner").first().isVisible()), `${scheme}: inline banner dismisses`);
  await page.locator("#banners-reset").click();
  await page.locator("#page-banner-btn").click(); await page.waitForTimeout(300);
  check(await page.locator("#page-banner").isVisible(), `${scheme}: page banner shows`);
  await page.screenshot({ path: `${OUT}/${scheme}-08b-banner-page.png`, clip: { x: 0, y: 0, width: 1200, height: 200 } });
  await page.locator("#page-banner .bv-close").click();
  check(!(await page.locator("#page-banner").isVisible()), `${scheme}: page banner dismisses`);

  // lists + menu + bare html
  const lm = page.locator("#data .doc-demo").nth(1);
  await snap(lm, "09a-list-menu");
  await lm.locator(".bv-list__item").nth(1).hover(); await lm.locator(".bv-menu button").first().hover(); await page.waitForTimeout(250);
  await snap(lm, "09b-list-menu-hover");
  await snap(page.locator("#layout .doc-demo--panel"), "09c-bare-lists");

  await ctx.close();
}
await browser.close();
console.log(fails ? `${fails} FAILED` : "all checks passed");
process.exit(fails ? 1 : 0);
