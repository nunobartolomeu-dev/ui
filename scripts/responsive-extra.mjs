// ui-specific phone interactions on the shell demo (More sheet, dialog sheet, tab bar). Called by the kit responsive gate.
export default async ({ page, scheme, name, w, h, BASE, OUT, fail }) => {
  if (name === "phone") {
      await page.goto(`${BASE}templates/shell.html`, { waitUntil: "load" });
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
      const last = await page.evaluate(() => { const m = document.querySelector(".bv-app__main").getBoundingClientRect();
const n = document.querySelector(".bv-app__nav").getBoundingClientRect(); return n.top - m.bottom; });
      if (last < -1) fail(`tabbar-${scheme}: covers the end of the content by ${-last}px`);
      await page.screenshot({ path: `${OUT}/shell-phone-bottom-${scheme}.png` });
      await page.focus(".bv-app__main input[type=text]");
      if (await page.locator(".bv-app__nav").isVisible()) fail(`tabbar-${scheme}: still visible while typing`);
    }
};
