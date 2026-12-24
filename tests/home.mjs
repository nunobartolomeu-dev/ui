// The home page's story (docs/pages/index.html, site/home.js); part of `scripts/gate-browser.sh behaviour`, alone: `scripts/gate-browser.sh home`.
import AxeBuilder from "@axe-core/playwright";

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1280, height: 900 };

export async function homePage({ browser, engine, BASE, check }) {
  const open = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: DESK, reducedMotion: "reduce", colorScheme: "light", ...opts });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => check(false, `home page error: ${e.message}`));
    await page.goto(`${BASE}index.html`, { waitUntil: "load" });
    if (opts.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready);
    return { ctx, page };
  };
  const names = (page, sel) => page.locator(`${sel} [data-home-list] .bv-list__main`).allTextContents();
  const bg = (page, sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  // Transitions run on colours: wait for the value instead of guessing a time.
  const until = async (fn, want) => { let v; for (let i = 0; i < 40; i++) { v = await fn(); if (want(v)) return v; await new Promise((r) => setTimeout(r, 50)); } return v; };
  const ORANGE = "rgb(255, 166, 73)";

  // ---- adding and ticking: one list in every step ----
  {
    const { ctx, page } = await open();
    const app = page.locator("#top");
    await page.locator("#button [data-home-add]").click();
    check((await page.locator("#button [data-home-note]").textContent()) === "It works, but there is nothing to add yet.", "home: the first button answers although there is no field");
    await app.locator(".bv-input").fill("<b>Tea</b>");
    await app.locator("[data-home-add]").click();
    const lists = await Promise.all(["#top", "#list", "#yours", "#screens", "#everyone"].map((s) => names(page, s)));
    check(lists.every((l) => l[0] === "<b>Tea</b>"), "home: what is added shows in every copy of the list, as plain text");
    check((await app.locator("[data-home-msg]").textContent()) === "<b>Tea</b>: added. 3 things left to buy.", "home: the message says what was added");
    check((await page.locator("[role=status].bv-sr-only").count()) === 1 && (await page.locator("[role=status].bv-sr-only").textContent()).includes("added"), "home: one status line speaks for all copies");
    await app.locator("[data-home-add]").click();
    check((await app.locator("[data-home-msg]").textContent()) === "Type something first." && (await names(page, "#top")).length === 4, "home: an empty field adds nothing and says so");
    await page.locator("#message .bv-input").fill("Rice"); await page.keyboard.press("Enter");
    check((await names(page, "#top"))[0] === "Rice", "home: Enter in a later step adds too");
    const milk = app.locator("input[type=checkbox]").nth(3);
    await milk.focus(); await page.keyboard.press("Space");
    check(await page.locator("#yours input[type=checkbox]").nth(3).isChecked(), "home: ticking with Space ticks it in every copy");
    check(await milk.evaluate((e) => e === document.activeElement), "home: ticking keeps the keyboard's place");
    for (const b of await app.locator("input[type=checkbox]").all()) await b.check();
    check((await app.locator("[data-home-msg]").textContent()).endsWith("All done. Time to go home."), "home: the last tick says all done");
    await page.locator("#pressme").click();
    check((await page.locator("#pressed").textContent()) === "You felt that. That is the rule.", "home: the rule's button answers");
    await ctx.close();
  }

  // ---- looks, colours, day and night, bigger text, copy ----
  {
    const { ctx, page } = await open(engine === "chromium" ? { permissions: ["clipboard-read", "clipboard-write"] } : {});
    const add = "#yours [data-home-add]";
    const logo = ".home-top svg";
    const accent = (sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).getPropertyValue("--bv-accent").trim());
    const y = () => page.locator("#home-looks").evaluate((e) => e.getBoundingClientRect().top);
    await page.locator("#home-looks").scrollIntoViewIfNeeded();
    const y0 = await y();
    const logo0 = await accent(logo);
    check((await until(() => bg(page, add), (v) => v === ORANGE)) === ORANGE, "home: starts in the kit's orange");
    await page.locator("[data-home-look=sumo]").click();
    await page.waitForTimeout(400); // colours fade: a wrong one would show by now
    check((await bg(page, add)) === ORANGE, "home: Sumo Duel's look keeps the kit's orange, like the game");
    check((await page.locator("#home-line").textContent()).includes("Zen Maru Gothic"), "home: Sumo Duel's code names its letters");
    await page.locator("[data-home-look=receitas]").click();
    const GREEN = "rgb(99, 107, 47)";
    for (const s of [add, "#top [data-home-add]", ".home-phone [data-home-add]"]) check((await until(() => bg(page, s), (v) => v === GREEN)) === GREEN, `home: Receitas' look turns ${s} green`);
    check((await accent(logo)) === logo0, "home: the logo keeps its colour");
    check((await page.locator("#home-line").textContent()).includes("--bv-accent: #636b2f"), "home: the code says what changed");
    await page.evaluate(() => document.fonts.ready);
    check(Math.abs((await y()) - y0) <= 2, `home: the pressed look stays where it is (${((await y()) - y0).toFixed(1)}px)`);
    for (const look of ["todo", "receitas", "sumo"]) {
      await page.locator(`[data-home-look=${look}]`).click();
      if (engine === "chromium") for (const scheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.waitForTimeout(400); // colours fade
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
        check(violations.length === 0, `home: axe in the ${look} look, ${scheme}: ${violations.map((v) => `${v.id} ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("; ") || "clean"}`);
      }
      await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    }
    await page.locator("[data-home-look=todo]").click();
    check((await until(() => bg(page, add), (v) => v === ORANGE)) === ORANGE, "home: TODO's look goes back to orange");
    await page.getByRole("button", { name: "Teal" }).click();
    check((await until(() => bg(page, add), (v) => v === "rgb(63, 184, 165)")) === "rgb(63, 184, 165)", "home: a swatch colours the button");
    await page.locator("#home-any").evaluate((e) => { e.value = "#102040"; e.dispatchEvent(new Event("input", { bubbles: true })); });
    check((await page.locator(add).evaluate((e) => getComputedStyle(e).color)) === "rgb(255, 255, 255)" || (await until(() => page.locator(add).evaluate((e) => getComputedStyle(e).color), (v) => v === "rgb(255, 255, 255)")) === "rgb(255, 255, 255)", "home: a dark colour of your own gets white letters");

    const [night, day] = [await bg(page, ".home-computer"), await bg(page, ".home-phone")];
    const cards = [await bg(page, ".home-computer .home-app"), await bg(page, ".home-phone .home-app")];
    check(night !== day && cards[0] !== cards[1], `home: computer at night, phone by day (${night} / ${day})`);
    check(day === (await bg(page, "body")) || day === (await bg(page, "html")), "home: the day screen has the page's own light colours");
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    check((await until(() => bg(page, "body"), (v) => v !== day)) !== day && (await bg(page, ".home-rule")) === day, "home: on a dark page the rule's example stands on a light patch, so its dark outline shows");
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.locator("#home-swap").click();
    check((await until(() => bg(page, ".home-computer"), (v) => v === day)) === day && (await bg(page, ".home-phone")) === night, "home: swap changes day and night over");

    const size = () => page.locator("#everyone .home-app").evaluate((e) => Number.parseFloat(getComputedStyle(e.querySelector(".bv-input")).fontSize));
    const before = await size();
    await page.locator("#home-big").click();
    check(Math.abs((await size()) / before - 1.25) < 0.02 && (await page.locator("#home-big").getAttribute("aria-pressed")) === "true", "home: bigger text makes the letters a quarter bigger");
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "home: bigger text fits the width");
    await page.locator("#home-big").click();
    check((await size()) === before, "home: and back");
    const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    const toggle = page.locator(".home-top [data-bv-theme-toggle]");
    const paper = await bg(page, "html") === "rgba(0, 0, 0, 0)" ? "body" : "html";
    const was = await bg(page, paper);
    await toggle.click();
    check((await theme()) === "dark" && (await until(() => bg(page, paper), (v) => v !== was)) !== was, "home: the first press on the top bar's button changes light to dark");
    await toggle.click();
    check((await theme()) === undefined && (await until(() => bg(page, paper), (v) => v === was)) === was, "home: the second goes back to the device's own light");
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    const night0 = await until(() => bg(page, paper), (v) => v !== was);
    await toggle.click();
    check((await theme()) === "light" && (await until(() => bg(page, paper), (v) => v === was)) === was && night0 !== was, "home: on a dark device the first press gives light");
    await toggle.click(); await toggle.click();
    check((await theme()) === undefined, "home: and the device's own setting comes round again");
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    if (engine === "chromium") {
      await page.locator("[data-bv-copy]").click();
      await page.locator(".bv-toast").first().waitFor();
      check((await page.evaluate(() => navigator.clipboard.readText())) === '<link rel="stylesheet" href="https://ui.bonavulpes.com/v1/bv.css">\n<script src="https://ui.bonavulpes.com/v1/bv.js"></script>', "home: copy gives the two lines");
    }
    await ctx.close();
  }

  // ---- the guides: the lines to copy carry no build number ----
  for (const f of ["install.html", "index.html"]) {
    const html = await (await fetch(BASE + f)).text();
    check(html.includes("ui.bonavulpes.com/v1/bv.css") && !/bonavulpes\.com\/v1\/[\w.-]+\?v=/.test(html), `${f}: the lines to copy have no build number`);
  }

  // ---- phone: "Make it yours" on one screen, no keyboard hints, nothing wider than the screen ----
  {
    const { ctx, page } = await open({ viewport: PHONE, hasTouch: true, ...(engine === "firefox" ? {} : { isMobile: true }) });
    await page.evaluate(() => document.getElementById("yours").scrollIntoView({ behavior: "instant" }));
    const box = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { bar: r(".home-top").bottom, title: r("#yours .home-title").top, looks: r("#home-looks").top, add: r("#yours [data-home-add]").bottom, row2: r("#yours li:nth-child(2)").bottom, h: innerHeight, wide: document.documentElement.scrollWidth - innerWidth };
    });
    check(box.title >= box.bar && box.looks > box.bar && box.add < box.h && box.row2 <= box.h, `home on a phone: title, looks, button and two rows together (row 2 ends at ${Math.round(box.row2)} of ${box.h})`);
    check(box.wide <= 0, `home on a phone: nothing sticks out (${box.wide}px)`);
    if (engine !== "firefox") check(!(await page.locator(".home-keys").isVisible()), "home on a phone: no keyboard hints"); // Playwright's Firefox has no phone mode
    await ctx.close();
  }
  { const { ctx, page } = await open(); if (await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)) check(await page.locator(".home-keys").isVisible(), "home on a computer: the keys are named"); await ctx.close(); }

  // ---- every width: the cards of the real apps are wide with their pictures, the small ones line up, and no letters leave their box ----
  for (const viewport of [DESK, { width: 1440, height: 900 }, PHONE]) for (const big of [false, true]) {
    const { ctx, page } = await open({ viewport });
    const at = `${viewport.width}${big ? ", bigger text" : ""}`;
    if (big) await page.locator("#home-big").click();
    const shots = page.locator(".home-shot");
    for (const s of await shots.all()) await s.scrollIntoViewIfNeeded();
    const cards = await until(() => shots.evaluateAll((all) => all.map((c) => { const i = c.querySelector("img");
const r = i.getBoundingClientRect(); return { w: Math.round(c.getBoundingClientRect().width), pic: i.complete && i.naturalWidth > 0 && r.width > 150 && r.height > 150 }; })), (v) => v.every((c) => c.pic));
    check(cards.length === 3 && cards.every((c) => c.w >= 220 && c.pic), `home at ${at}: three wide cards with their pictures (${cards.map((c) => `${c.w}px${c.pic ? "" : " no picture"}`).join(", ")})`);
    const minis = await page.locator(".home-mini").evaluateAll((all) => all.map((c) => { const r = c.getBoundingClientRect(); return [r.top, r.height]; }));
    check(minis.length === 4 && [0, 2].every((i) => Math.abs(minis[i][0] - minis[i + 1][0]) < 1) && minis.every((m) => Math.abs(m[1] - minis[0][1]) < 1), `home at ${at}: the four small cards line up in two rows (${minis.map((m) => m.map(Math.round).join("+")).join(", ")})`);
    // A box = whatever draws an edge, paints a surface or cuts off what sticks out. What scrolls inside its box is not outside it.
    const { read, out } = await page.evaluate(() => {
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const out = [];
      let read = 0;
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        if (!t.data.trim() || !t.parentElement.checkVisibility({ visibilityProperty: true }) || t.parentElement.closest(".bv-sr-only, svg, script")) continue;
        const range = document.createRange(); range.selectNodeContents(t);
        const rects = [...range.getClientRects()].filter((r) => r.width);
        if (rects.length) read++;
        for (let e = t.parentElement; e && e !== document.body; e = e.parentElement) {
          const c = getComputedStyle(e);
          const b = e.getBoundingClientRect();
          if (c.clipPath !== "none" || /auto|scroll/.test(c.overflowX + c.overflowY)) break;
          if (c.display === "inline" || (c.borderTopWidth === "0px" && c.backgroundColor === "rgba(0, 0, 0, 0)" && !/hidden|clip/.test(c.overflowX + c.overflowY))) continue;
          if (rects.some((r) => r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1)) { out.push(`"${t.data.trim().slice(0, 24)}" in .${e.className}`); break; }
        }
      }
      return { read, out };
    });
    check(read > 60 && out.length === 0, `home at ${at}: no text outside its box (${read} read; ${out.slice(0, 4).join("; ") || "none"})`);
    await ctx.close();
  }

  // ---- movement allowed: the new part arrives, and nothing changes its height ----
  {
    const { ctx, page } = await open({ reducedMotion: "no-preference" });
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const h0 = await height();
    check((await page.locator("#list .home-wait").count()) === 1, "home: the new part waits for its step");
    await page.locator("#list").scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById("list").scrollIntoView({ block: "start", behavior: "instant" }));
    check((await until(() => page.locator("#list .home-wait").count(), (n) => n === 0)) === 0, "home: and arrives with it");
    check((await height()) === h0, "home: the page keeps its height");
    await ctx.close();
  }

  // ---- no JavaScript: the same steps, stacked, nothing hidden, no dead controls of the story ----
  {
    const { ctx, page } = await open({ javaScriptEnabled: false });
    check((await page.locator("main > section").count()) === 14 && (await page.locator("main > section").evaluateAll((s) => s.every((x) => x.getBoundingClientRect().height > 100))), "home without JavaScript: all 14 sections show");
    check((await names(page, "#top")).join() === "Bread,Milk,Apples" && (await page.locator("#list .home-new").first().isVisible()), "home without JavaScript: the list is there");
    check((await page.locator(".home-js:visible").count()) === 0, "home without JavaScript: no buttons that need it");
    await ctx.close();
  }
}
