// ui-specific phone interactions on the shell demo (More sheet, dialog sheet, tab bar). Called by the kit responsive gate.
import { readdirSync } from "node:fs";
import entries from "../docs/components.mjs";

// a missing page answers 404, which has no overflow and would pass: every page of the list must be there, and the list must hold every component page
const listed = async ({ page, BASE, fail }) => {
  const pages = (process.env.PAGES || "").split(/\s+/).filter(Boolean);
  if (!pages.length) fail("pages: none checked");
  for (const p of pages) { const r = await page.request.get(BASE + p); if (!r.ok()) fail(`pages: ${p} answers ${r.status()}`); }
  for (const e of entries) if (!pages.includes(`components/${e.id}.html`)) fail(`pages: components/${e.id}.html is not in responsive.conf`);
};

export default async ({ page, scheme, name, w, h, BASE, OUT, fail }) => {
  // the live example of every component page: a short word broken over two lines means a block squeezed to a sliver, which is no overflow and so passes the kit probe
  if (name === "phone" && scheme === "light") await listed({ page, BASE, fail });
  for (const f of readdirSync("/w/site/components").filter((x) => x.endsWith(".html") && x !== "index.html")) {
    await page.goto(`${BASE}components/${f}`, { waitUntil: "load" });
    if (!(await page.locator("[data-example]").count())) fail(`example-${f}-${name}-${scheme}: no live example to measure`);
    const broken = await page.evaluate(() => {
      const out = []; const range = document.createRange();
      for (const box of document.querySelectorAll("[data-example]")) {
        const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const n = walk.currentNode;
          if (getComputedStyle(n.parentElement).clipPath !== "none") continue; // screen-reader text
          for (const m of n.data.matchAll(/\p{L}{2,12}/gu)) {
            range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
            if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) out.push(m[0]);
          }
        }
      }
      return out;
    });
    // 44px list and menu rows that are links: the kit probe measures buttons, fields and tabs only
    if (name === "phone") {
      const small = await page.evaluate(() => [...document.querySelectorAll("[data-example] :is(.bv-menu > a, a.bv-list__item)")]
        .filter((e) => e.checkVisibility()).map((e) => [e.className || e.tagName, Math.round(e.getBoundingClientRect().height)]).filter(([, px]) => px < 44).map((x) => x.join(" ")));
      if (small.length) fail(`tap-${f}-${scheme}: under 44px: ${[...new Set(small)].slice(0, 6).join(", ")}`);
    }
    if (broken.length) fail(`example-${f}-${name}-${scheme}: words broken over lines, the example is squeezed: ${broken.slice(0, 5).join(", ")}`);
  }
  // an open menu stays on the screen and adds no sideways scroll (dialog and More sheet: below)
  await page.goto(`${BASE}components/menu.html`, { waitUntil: "load" });
  await page.click("[popovertarget=menu-demo]");
  const open = await page.evaluate(() => { const r = document.getElementById("menu-demo").getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width, view: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }; });
  if (!open.width || open.left < 0 || open.right > open.view + 1 || open.scroll > open.view + 1) fail(`menu-open-${name}-${scheme}: off the screen ${JSON.stringify(open)}`);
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
