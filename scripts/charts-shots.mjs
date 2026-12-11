// Run by scripts/charts-shots.sh inside the Playwright image: one screenshot per charts.html section, phone + desktop, light + dark.
import { chromium } from "playwright";
const BASE = process.env.BASE;
const browser = await chromium.launch();
for (const [vp, viewport] of [["desktop", { width: 1200, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ colorScheme: scheme, viewport, reducedMotion: "reduce", deviceScaleFactor: 1.5 });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(`FAIL page error: ${e.message}`));
    page.on("console", (m) => { if (["error", "warning"].includes(m.type())) console.log(`console ${m.type()}: ${m.text()}`); });
    await page.goto(`${BASE}charts.html`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
    for (const id of await page.$$eval("main section[id]", (s) => s.map((x) => x.id))) {
      const sec = page.locator(`#${id} .doc-demo`);
      await sec.evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(300);
      await sec.screenshot({ path: `/out/${vp}-${scheme}-${id}.png` });
    }
    await ctx.close();
  }
}
await browser.close();
