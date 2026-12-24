// Drives the demo page through every interactive state, light + dark. Run via scripts/states.sh (Playwright in Docker).
/* global bvToast */
import { chromium, firefox, webkit } from "playwright";
const BASE = process.env.BASE;
const OUT = "/out";
const ENGINE = process.env.BROWSER || "chromium"; // chromium | firefox | webkit (scripts/states.sh passes BROWSER)
const browser = await { chromium, firefox, webkit }[ENGINE].launch();
let fails = 0;

// Wait for what the last action started to finish (hover/focus transitions, enter/leave animations), never a fixed time (#490: a loaded CI machine is slower than any number):
// two frames so the style change has begun its transition, then until no finite animation is still running (a spinner that loops forever does not count).
const settle = async (pg) => {
  await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await pg.waitForFunction(() => !document.getAnimations().some((a) => a.playState === "running" && Number.isFinite(a.effect?.getComputedTiming().endTime)), null, { timeout: 8000 }).catch(() => {});
};
// Independent scheme/viewport runs (each has its own context) go through a small pool: at most POOL at once in this one browser (default 4).
const pool = async (items, fn) => { const q = [...items]; const worker = async () => { while (q.length) await fn(q.shift()); }; await Promise.all(Array.from({ length: Math.min(+process.env.POOL || 4, q.length) }, worker)); };
const failed = [];
const check = (ok, msg) => { if (!ok) { fails++; failed.push(msg); } console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); };

await pool(["light", "dark"], async (scheme) => {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1.5 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => check(false, `${scheme} page error: ${e.message}`));
  let here = "";
  const go = async (url) => { if (url === here) return; here = url; await page.goto(BASE + url, { waitUntil: "load" }); await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" }); await page.evaluate(() => document.fonts.ready); };
  await go("index.html");
  const snap = async (loc, name) => {
    await loc.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await settle(page);
    await loc.screenshot({ path: `${OUT}/${scheme}-${name}.png` });
  };
  const pressed = (loc) => loc.getAttribute("aria-pressed");
  const demo = (n = 0) => page.locator("[data-live]").nth(n); // the live examples of the current page, in order
  const away = () => page.mouse.move(2, 2);

  if (ENGINE === "chromium") check(await page.evaluate(() => CSS.supports("appearance", "base-select")), `${scheme}: base-select supported by this Chromium`); // other engines fall back to the native select
  check(await page.evaluate(() => document.fonts.check('16px Fredoka')), `${scheme}: Fredoka loaded`);

  // hero
  await snap(page.locator(".home-hero"), "01-hero");

  // button group: before, hover, after click, toggle
  await go("components/seg.html");
  const grp = demo(0);
  const week = grp.getByRole("button", { name: "Week" });
  const day = grp.getByRole("button", { name: "Day" });
  const bold = grp.getByRole("button", { name: "Bold" });
  const ital = grp.getByRole("button", { name: "Italic" });
  await snap(grp, "02a-group-before");
  await week.hover(); await settle(page); await snap(grp, "02b-group-hover-week");
  await week.click(); await away(); await settle(page);
  check((await pressed(week)) === "true" && (await pressed(day)) === "false", `${scheme}: segmented click moves aria-pressed`);
  await snap(grp, "02c-group-after-click-week");
  await bold.click(); await ital.hover(); await settle(page);
  check((await pressed(bold)) === "true", `${scheme}: toggle Bold -> pressed`);
  await snap(grp, "02d-group-bold-on-hover-italic");
  await bold.click(); await away(); await settle(page);
  check((await pressed(bold)) === "false", `${scheme}: toggle Bold again -> unpressed`);
  await go("index.html");
  await snap(page.locator("#home-looks"), "02e-segmented-showcase");

  // forms
  await go("forms.html");
  const f1 = page.locator("#f1"); await f1.click(); await settle(page);
  await snap(demo(0), "03a-forms-focus-input");
  const ring = await f1.evaluate((el) => { const c = getComputedStyle(el); return { shadow: c.boxShadow, outline: `${c.outlineStyle} ${c.outlineWidth}`, border: c.borderColor }; });
  console.log(`     ${scheme} focus ring: ${JSON.stringify(ring)}`);
  check(!/(11, 91, 211|158, 201, 255|0, 0, 255)/.test(JSON.stringify(ring)), `${scheme}: focus ring not blue`);
  await page.locator("#f5").click(); await settle(page); await snap(page.locator("#f5"), "03b-focus-textarea");
  // open select
  const sel = page.locator("#f3");
  await sel.evaluate((el) => el.scrollIntoView({ block: "center" })); await settle(page);
  await sel.click(); await settle(page);
  const bb = await sel.boundingBox();
  await page.screenshot({ path: `${OUT}/${scheme}-03c-select-open.png`, clip: { x: Math.max(0, bb.x - 20), y: Math.max(0, bb.y - 230), width: 380, height: 380 } });
  await page.keyboard.press("ArrowDown"); await settle(page);
  await page.screenshot({ path: `${OUT}/${scheme}-03d-select-open-kbd.png`, clip: { x: Math.max(0, bb.x - 20), y: Math.max(0, bb.y - 230), width: 380, height: 380 } });
  await page.keyboard.press("Escape"); await away();
  await snap(sel, "03e-select-closed");

  // checkbox / radio / switch / range
  await snap(demo(1), "04-check-radio-switch-range");
  await page.getByLabel("Remember me").hover(); await settle(page);
  await page.getByLabel("Sound").check(); await away(); await settle(page);
  await snap(demo(1), "04b-after-checks");

  // cards (stripes) + tabs
  await go("components/card.html");
  await snap(demo(0), "05-cards");
  await go("components/shell.html");
  const tabsWrap = demo(1);
  const tabs = page.locator("#tabs");
  await snap(tabsWrap, "06a-tabs");
  await tabs.getByRole("tab", { name: "Details" }).hover(); await settle(page); await snap(tabsWrap, "06b-tabs-hover");
  await tabs.getByRole("tab", { name: "Settings" }).click(); await away(); await settle(page);
  check(await page.locator("#p3").isVisible(), `${scheme}: tab click shows panel`);
  await snap(tabsWrap, "06c-tabs-after-click");
  const tabBox = await tabs.getByRole("tab", { name: "Settings" }).boundingBox();
  const barBox = await tabs.boundingBox();
  check(tabBox.y >= barBox.y + 1, `${scheme}: tab top inside the tab bar (not clipped)`);

  // toasts
  await go("components/alert.html");
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator("#banners").evaluate((el) => el.scrollIntoView());
  /* the kit auto-dismisses each toast after 4s (setTimeout): freeze the clock while the toasts are counted, so a slow runner cannot lose one; resumed below */
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000); /* well ahead: on a busy computer one second had passed before the pause, and it cannot go back */
  for (const t of ["success", "danger", "info"]) await page.locator(`[data-toast=${t}]`).click();
  await page.clock.runFor(100); /* advance a frame, dismisses nothing */
  const n = await page.locator(".bv-toast").count();
  check(n === 3 && (await page.locator(".bv-toast").first().isVisible()), `${scheme}: 3 toasts visible (${n})`);
  const tb = await page.locator(".bv-toasts").boundingBox();
  check(tb.x + tb.width <= 1200 && tb.y + tb.height <= 900 && tb.y > 0, `${scheme}: toasts inside viewport`);
  await page.screenshot({ path: `${OUT}/${scheme}-07a-toasts.png`, clip: { x: 700, y: 520, width: 500, height: 380 } });
  await page.clock.resume();
  await page.locator(".bv-toast .bv-close").first().click(); await page.waitForFunction(() => document.querySelectorAll(".bv-toast").length === 2, null, { timeout: 4000 }).catch(() => {}); /* removal is animated: poll, a loaded machine is slower than a fixed wait */
  check((await page.locator(".bv-toast").count()) === 2, `${scheme}: toast close button removes it`);
  await page.waitForFunction(() => document.querySelectorAll(".bv-toast").length === 0, null, { timeout: 9000 }).catch(() => {}); // auto-dismiss: poll, never a fixed wait
  check((await page.locator(".bv-toast").count()) === 0, `${scheme}: toasts auto-dismiss`);

  // banners
  await snap(page.locator("#banners"), "08a-banners-inline");
  await page.locator("#banners .bv-close").first().click(); await settle(page);
  check(!(await page.locator("#banners .bv-banner").first().isVisible()), `${scheme}: inline banner dismisses`);
  await page.locator("#banners-reset").click();
  await page.locator('[data-banner="info"]').click(); await page.locator('[data-banner="warning"]').click(); await settle(page);
  check(await page.locator(".bv-banners .bv-banner").count() === 2, `${scheme}: floating banners stack`);
  const hbb = await page.locator(".bv-app__top").boundingBox(); const hb = hbb.y + hbb.height;
  const fb = (await page.locator(".bv-banners .bv-banner").first().boundingBox()).y;
  check(Math.abs(fb - Math.max(0, hb)) < 3, `${scheme}: floating banner sits right under the top bar`);
  await page.screenshot({ path: `${OUT}/${scheme}-08b-banner-page.png`, clip: { x: 0, y: 0, width: 1200, height: 220 } });
  await page.locator(".bv-banners .bv-close").first().click(); await settle(page);
  check(await page.locator(".bv-banners .bv-banner").count() === 1, `${scheme}: floating banner dismisses`);
  await page.locator(".bv-banners .bv-close").first().click(); await settle(page);

  // lists + menu + bare html
  await go("components/list.html");
  const lm = demo(0);
  await snap(lm, "09a-list-menu");
  await lm.locator(".bv-list__item").nth(1).hover(); await lm.locator(".bv-menu button").first().hover(); await settle(page);
  await snap(lm, "09b-list-menu-hover");
  await go("components/layout.html");
  await snap(page.locator("#bare [data-live]"), "09c-bare-lists");

  await ctx.close();
});

// ---- Theming: every preset must change the representative elements, and nothing may stay orange / Fredoka ----
await pool(["light", "dark"], async (scheme) => {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => check(false, `theming ${scheme} page error: ${e.message}`));
  await page.goto(`${BASE}theming.html`, { waitUntil: "load" });
  await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
  await page.evaluate(() => document.fonts.ready);
  const probe = () => page.evaluate(() => {
    const cs = (el, pe) => getComputedStyle(el, pe);
    const pick = (sel) => document.querySelector(sel);
    const snapEl = (el, pe) => { const c = cs(el, pe); return { bg: c.backgroundColor, color: c.color, bw: c.borderTopWidth, bc: c.borderTopColor, bl: c.borderLeftColor, r: c.borderTopLeftRadius, sh: c.boxShadow, ff: c.fontFamily, ol: c.outlineColor }; };
    const out = {};
    out.primary = snapEl(pick(".bv-btn--primary"));
    out.checkbox = snapEl([...document.querySelectorAll('input[type=checkbox]')].find((e) => e.checked && !e.classList.contains("bv-switch")));
    out.tab = snapEl(pick('.bv-tab[aria-selected="true"]'));
    out.marker = { color: cs(pick("#try li"), "::marker").color };
    out.slider = { fill: cs(pick('input[type=range]')).getPropertyValue("--_c"), c: cs(pick('input[type=range]'), "::-webkit-slider-thumb").backgroundColor };
    out.banner = snapEl(pick("#try .bv-banner"));
    out.h1 = snapEl(pick("h1"));
    out.body = { ff: getComputedStyle(document.body).fontFamily };
    out.card = snapEl(pick(".bv-card"));
    out.window = snapEl(pick(".bv-window"));
    out.switchOn = snapEl(pick(".bv-switch"));
    return out;
  });
  const focusProbe = async () => { await page.locator("#f1").click(); await settle(page);
    const r = await page.locator("#f1").evaluate((el) => { const c = getComputedStyle(el); return { sh: c.boxShadow, bc: c.borderTopColor }; });
    await page.locator("#f1").blur(); return r; };
  const toastProbe = async () => { await page.evaluate(() => bvToast("probe", { title: "probe", type: "info" })); await settle(page);
    const r = await page.evaluate(() => { const c = getComputedStyle(document.querySelector(".bv-toast")); return { bg: c.backgroundColor, bw: c.borderTopWidth, r: c.borderTopLeftRadius, sh: c.boxShadow, bl: c.borderLeftColor }; });
    await page.evaluate(() => { for (const t of document.querySelectorAll(".bv-toast")) t.remove(); }); return r; };
  const orangeScan = () => page.evaluate(() => {
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = (v) => { if (!v || v === "none" || v === "transparent") return null; cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = v; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return d[3] < 200 ? null : d; };
    const near = (d) => d && Math.hypot(d[0] - 255, d[1] - 166, d[2] - 73) < 45;
    const bad = []; let fred = 0; const fredEls = [];
    for (const el of document.querySelectorAll("body *")) {
      const c = getComputedStyle(el); if (c.display === "none") continue;
      for (const p of ["backgroundColor", "color", "borderTopColor", "borderLeftColor", "borderBottomColor", "outlineColor", "fill"]) if (near(rgb(c[p]))) bad.push(`${el.tagName.toLowerCase()}.${(el.className.baseVal ?? el.className) || el.id}:${p}`);
      if (c.fontFamily.includes("Fredoka") && el.textContent.trim()) { fred++; fredEls.push(`${el.tagName.toLowerCase()}.${el.className}`); }
    }
    return { bad: [...new Set(bad)].slice(0, 12), fred, fredEls: [...new Set(fredEls)].slice(0, 6) };
  });
  const shots = { presets: "#presets", try: "#try" };
  const base = {};
  for (const preset of ENGINE === "chromium" ? ["", "olive", "mono"] : [""]) { // every preset on Chromium, the default theme on all engines (#481)
    const name = preset || "default";
    await page.locator(`#presets [data-preset="${preset}"]`).click(); await page.mouse.move(2, 2); await settle(page);
    check((await page.evaluate(() => document.documentElement.dataset.preset || "")) === preset, `${scheme}/${name}: preset applied`);
    const r = { ...(await probe()), focus: await focusProbe(), toast: await toastProbe() };
    for (const [k, sel] of Object.entries(shots)) { const loc = page.locator(sel).first(); await loc.evaluate((el) => el.scrollIntoView({ block: "start" })); await settle(page); await loc.screenshot({ path: `${OUT}/theme-${scheme}-${name}-${k}.png` }); }
    if (!preset) {
      Object.assign(base, r);
      const o = await orangeScan(); console.log(`     ${scheme}/default fredoka elements: ${o.fred}, orange hits (detector sanity, must be > 0): ${o.bad.length}`);
      continue;
    }
    const chg = (k, props) => props.filter((p) => r[k][p] !== base[k][p]);
    check(chg("primary", ["bg"]).length === 1, `${scheme}/${name}: primary button background changes`);
    check(chg("focus", ["sh"]).length === 1 || chg("focus", ["bc"]).length === 1, `${scheme}/${name}: focus ring changes`);
    check(chg("checkbox", ["bg"]).length === 1, `${scheme}/${name}: checked checkbox changes`);
    check(chg("tab", ["bg"]).length === 1, `${scheme}/${name}: selected tab changes`);
    check(r.marker.color !== base.marker.color, `${scheme}/${name}: list marker changes`);
    check(r.slider.fill !== base.slider.fill, `${scheme}/${name}: slider fill changes`);
    check(chg("banner", ["bw", "r", "sh", "ff"]).length > 0 || r.banner.bg !== base.banner.bg, `${scheme}/${name}: banner changes`);
    check(chg("toast", ["bg", "bw", "r", "sh"]).length > 0, `${scheme}/${name}: toast changes`);
    check(r.h1.ff !== base.h1.ff && !/Fredoka/.test(r.h1.ff), `${scheme}/${name}: h1 font-family changes (${r.h1.ff.split(",")[0]})`);
    check(r.body.ff !== base.body.ff && r.body.ff.split(",")[0] !== r.h1.ff.split(",")[0] || preset === "mono", `${scheme}/${name}: body font-family changes with its own token (${r.body.ff.split(",")[0]})`);
    check(r.window.r !== base.window.r || r.card.r !== base.card.r, `${scheme}/${name}: radius changes (${base.card.r} -> ${r.card.r})`);
    check(r.card.sh !== base.card.sh || r.window.sh !== base.window.sh, `${scheme}/${name}: shadow changes`);
    if (preset === "mono") check(r.primary.bw === "1px" && r.window.bw === "1px", `${scheme}/mono: border width is thin (${r.primary.bw})`);
    const o = await orangeScan();
    check(o.bad.length === 0, `${scheme}/${name}: nothing stays orange ${o.bad.join(" ")}`);
    check(o.fred === 0, `${scheme}/${name}: no Fredoka left ${o.fredEls.join(" ")}`);
  }
  // extras: language picker (keyboard), theme switch (persist), stacked cards gap, footer year
  await page.evaluate(() => document.documentElement.removeAttribute("data-preset"));
  await page.goto(`${BASE}components/settings.html`, { waitUntil: "load" });
  const lang = page.locator("#lang-demo");
  await lang.scrollIntoViewIfNeeded();
  await lang.locator(".bv-lang__btn").focus(); await page.keyboard.press("ArrowDown");
  check(await lang.locator(".bv-lang__list").isVisible(), `${scheme}: language list opens with ArrowDown`);
  check((await lang.locator(".bv-flag").count()) >= 8, `${scheme}: language flags rendered`);
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  check(!(await lang.locator(".bv-lang__list").isVisible()) && (await lang.locator(".bv-lang__name").textContent()) === "English", `${scheme}: language pick by keyboard`);
  await page.locator('[data-bv-theme-switch] [data-value="dark"]').click();
  check((await page.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem("bv-theme")].join())) === "dark,dark", `${scheme}: theme switch dark persists`);
  check((await page.locator('[data-bv-theme-switch] [data-value="dark"]').getAttribute("aria-checked")) === "true", `${scheme}: theme switch marks checked`);
  await page.locator('[data-bv-theme-switch] [data-value="system"]').click();
  check((await page.evaluate(() => [document.documentElement.dataset.theme ?? "", localStorage.getItem("bv-theme") ?? ""].join())) === ",", `${scheme}: theme switch system clears`);
  await page.goto(`${BASE}forms.html`, { waitUntil: "load" });
  const gap = await page.evaluate(() => { const c = document.querySelectorAll("#stacked article.bv-card"); return c[1].getBoundingClientRect().top - c[0].getBoundingClientRect().bottom; });
  check(gap >= 7.5, `${scheme}: stacked cards do not touch (gap ${gap}px)`);
  await page.goto(`${BASE}components/shell.html`, { waitUntil: "load" });
  check(/^\d{4}$/.test(await page.locator("[data-bv-year]").first().textContent()), `${scheme}: footer year filled`);
  await ctx.close();
});

// ---- 0.3 additions (survey 2026-12-02): sheet, backdrop close, touch sizes; desktop + phone, light + dark ----
await pool(["light", "dark"].flatMap((sc) => [[1200, 900, "desk"], [390, 800, "phone"]].map(([w, h, lb]) => [sc, w, h, lb])), async ([scheme, vw, vh, label]) => {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: vw, height: vh }, deviceScaleFactor: 1.5, hasTouch: label === "phone" });
  const page = await ctx.newPage();
  const tag = `${scheme}/${label}`;
  page.on("pageerror", (e) => check(false, `${tag} page error: ${e.message}`));
  let here = "";
  const go = async (url) => { if (url === here) return; here = url; await page.goto(BASE + url, { waitUntil: "load" }); await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" }); await page.evaluate(() => document.fonts.ready); };
  const demo = (n = 0) => page.locator("[data-live]").nth(n);
  await go("components/dialog.html");
  const shot = (name) => page.screenshot({ path: `${OUT}/add-${scheme}-${label}-${name}.png` });
  // sheet: opens via commandfor, side panel on desktop / bottom sheet on phone, closes on backdrop click
  const sheet = page.locator("#sheet");
  await page.locator('[commandfor="sheet"][command="show-modal"]').click(); await settle(page);
  check(await sheet.evaluate((d) => d.open), `${tag}: sheet opens via commandfor`);
  const sb = await sheet.boundingBox(); const cw = await page.evaluate(() => document.documentElement.clientWidth);
  if (label === "desk") check(sb.x + sb.width >= cw - 16 && sb.height >= vh - 2 && sb.width < vw / 2, `${tag}: sheet is a full-height side panel at the end edge`);
  else check(Math.abs(sb.y + sb.height - vh) < 2 && sb.width >= cw - 1 && sb.y > 0, `${tag}: sheet is a bottom sheet (box ${JSON.stringify(sb)}, viewport ${vw}x${vh})`);
  await shot("sheet-open");
  await page.mouse.click(label === "desk" ? 50 : vw / 2, label === "desk" ? vh / 2 : 20); await settle(page);
  check(!(await sheet.evaluate((d) => d.open)), `${tag}: sheet closes on backdrop click`);
  await page.locator("#dlg-btn").click(); await settle(page);
  const db = await page.locator("#dlg").boundingBox();
  await page.mouse.move(db.x + 20, db.y + db.height - 10); await page.mouse.down(); await page.mouse.move(5, 5); await page.mouse.up();
  check(await page.locator("#dlg").evaluate((d) => d.open), `${tag}: drag from inside the dialog to the backdrop keeps it open`);
  await page.mouse.click(5, 5); await settle(page);
  check(!(await page.locator("#dlg").evaluate((d) => d.open)), `${tag}: dialog closes on backdrop click`);
  // page header: back, title and actions on one row on desktop; actions may wrap below on phones but never overlap the title
  await go("components/shell.html");
  const ph = page.locator("[data-live] .bv-page-head").first();
  await ph.evaluate((el) => el.scrollIntoView({ block: "center" })); await settle(page);
  const [bk, tt, ac] = await Promise.all([".bv-page-head__back", ".bv-page-head__text", ".bv-page-head__actions"].map((q) => ph.locator(q).boundingBox()));
  check(bk.x < tt.x && Math.abs((bk.y + bk.height / 2) - (tt.y + tt.height / 2)) < 12, `${tag}: page head back sits left of the title block, centred`);
  check(ac.y >= tt.y + tt.height - 2 || ac.x >= tt.x + tt.width, `${tag}: page head actions do not overlap the title`);
  await ph.screenshot({ path: `${OUT}/add-${scheme}-${label}-page-head.png` });
  // avatar sizes + stack
  await go("components/avatar.html");
  const av = await page.evaluate(() => [...document.querySelectorAll("[data-live] .bv-cluster > .bv-avatar")].map((a) => Math.round(a.getBoundingClientRect().width)));
  check(av[0] < av[1] && av[1] < av[2], `${tag}: avatar sizes sm < default < lg (${av})`);
  await page.locator("[data-live] .bv-avatar-stack").evaluate((el) => el.closest("[data-live]").scrollIntoView({ block: "center" }));
  await demo(0).screenshot({ path: `${OUT}/add-${scheme}-${label}-avatars.png` });
  await go("components/menu.html");
  // popover menu: opens under its button, inside the screen, arrow keys, picking closes it, Esc closes it
  check(await page.locator("#menu-demo").evaluate((m) => getComputedStyle(m).display === "none"), `${tag}: a closed popover menu is display:none (never catches clicks)`);
  const mb = page.locator('[popovertarget="menu-demo"]'); const menu = page.locator("#menu-demo");
  await mb.evaluate((el) => el.scrollIntoView({ block: "center" })); await mb.click(); await settle(page);
  check(await menu.evaluate((m) => m.matches(":popover-open")), `${tag}: menu opens`);
  const [bb2, mm] = [await mb.boundingBox(), await menu.boundingBox()];
  check(mm.y >= bb2.y + bb2.height && mm.y - (bb2.y + bb2.height) < 12 && mm.x >= 0 && mm.x + mm.width <= vw, `${tag}: menu sits under its button, inside the screen`);
  check(await page.evaluate(() => document.activeElement?.textContent.trim()) === "Edit", `${tag}: first menu item focused`);
  await page.keyboard.press("ArrowUp");
  check(await page.evaluate(() => document.activeElement?.textContent.trim()) === "Delete", `${tag}: ArrowUp wraps to the last item`);
  await demo(0).screenshot({ path: `${OUT}/add-${scheme}-${label}-menu.png` }).catch(() => {});
  await page.screenshot({ path: `${OUT}/add-${scheme}-${label}-menu-open.png`, clip: { x: Math.max(0, bb2.x - 20), y: Math.max(0, bb2.y - 20), width: Math.min(320, vw - Math.max(0, bb2.x - 20)), height: 260 } });
  await page.keyboard.press("Escape"); await settle(page);
  check(!(await menu.evaluate((m) => m.matches(":popover-open"))), `${tag}: Esc closes the menu`);
  await mb.click(); await settle(page); await menu.getByText("Share").click(); await settle(page);
  check(!(await menu.evaluate((m) => m.matches(":popover-open"))), `${tag}: picking an item closes the menu`);
  // empty state + error lines
  await go("components/state.html");
  const ee = demo(1);
  await ee.evaluate((el) => el.scrollIntoView({ block: "center" })); await settle(page);
  await ee.screenshot({ path: `${OUT}/add-${scheme}-${label}-empty-error.png` });
  const ec = await page.evaluate(() => getComputedStyle(document.querySelector("#err1-msg")).color !== getComputedStyle(document.body).color);
  check(ec, `${tag}: error line uses the danger colour`);
  // 0.5: choice cards, rank/podium, stepper, combobox, disclosure, carousel, footer, print
  const at = (sel) => page.locator(sel).first().evaluate((el) => el.scrollIntoView({ block: "center" }));
  await go("forms.html");
  await at(".bv-choices");
  await page.locator(".bv-choice").nth(1).click(); await settle(page);
  const ch = await page.evaluate(() => [...document.querySelectorAll(".bv-choice")].map((l) => getComputedStyle(l).borderTopColor));
  check(ch[1] !== ch[0] && ch[0] === ch[2], `${tag}: picked choice card gets the accent outline`);
  await page.locator(".bv-choices").screenshot({ path: `${OUT}/add-${scheme}-${label}-choices.png` });
  await go("components/avatar.html");
  await at(".bv-podium");
  const pod = await page.evaluate(() => [...document.querySelectorAll(".bv-podium > li")].map((li) => li.getBoundingClientRect().x));
  check(pod[1] < pod[0] && pod[0] < pod[2], `${tag}: podium shows 2nd, 1st, 3rd`);
  const cur = await page.evaluate(() => getComputedStyle(document.querySelector(".bv-rank > li[aria-current]")).boxShadow);
  check(/inset/.test(cur), `${tag}: current rank row has the accent bar`);
  await page.locator(".bv-podium").evaluate((el) => el.closest("[data-live]")).then(() => page.locator(".bv-podium").locator("xpath=..").screenshot({ path: `${OUT}/add-${scheme}-${label}-rank.png` }));
  await go("components/combo.html");
  await at(".bv-stepper");
  const plus = page.locator('.bv-stepper [data-bv-step="1"]');
  for (let k = 0; k < 9; k++) if (!(await plus.isDisabled())) await plus.click();
  check((await page.locator("#servings").inputValue()) === "12" && (await plus.isDisabled()), `${tag}: stepper stops at max and disables +`);
  await page.locator('.bv-stepper [data-bv-step="-1"]').click();
  check((await page.locator("#servings").inputValue()) === "11" && !(await plus.isDisabled()), `${tag}: stepper steps down`);
  const cat = page.locator("#cat");
  await at("#cat"); await cat.click(); await cat.fill("cafe"); await settle(page);
  const shown = await page.locator('#cat-list [role="option"]:not([hidden])').allTextContents();
  check(shown.length === 1 && shown[0] === "Café and snacks", `${tag}: combobox filters ignoring accents (${shown})`);
  { const b = await cat.boundingBox(); await page.screenshot({ path: `${OUT}/add-${scheme}-${label}-combo-open.png`, clip: { x: Math.max(0, b.x - 10), y: b.y - 10, width: Math.min(b.width + 20, vw - Math.max(0, b.x - 10)), height: 260 } }); }
  await cat.fill("a"); await settle(page);
  { const b = await cat.boundingBox(); await page.screenshot({ path: `${OUT}/add-${scheme}-${label}-combo-many.png`, clip: { x: Math.max(0, b.x - 10), y: b.y - 10, width: Math.min(b.width + 20, vw - Math.max(0, b.x - 10)), height: 300 } }); }
  await page.evaluate(() => { window.__combo = null; document.getElementById("combo-demo").addEventListener("bv-combo-change", (e) => { window.__combo = e.detail.value; }, { once: true }); });
  await cat.fill(""); await cat.press("ArrowDown"); await cat.press("ArrowDown"); await cat.press("Enter");
  check((await cat.inputValue()) === "Rent" && (await page.evaluate(() => window.__combo)) === "rent" && (await page.locator("#cat-list").isHidden()), `${tag}: combobox keyboard pick fires bv-combo-change`);
  await cat.fill("zzz"); await settle(page);
  check(await page.locator("#cat-list .bv-combo__empty").isVisible(), `${tag}: combobox shows the empty message`);
  await cat.press("Escape");
  check(await page.locator("#cat-list").isHidden(), `${tag}: Esc closes the combobox`);
  await go("components/disclosure.html");
  await at("[data-live] .bv-disclosure");
  const d2 = page.locator("[data-live] .bv-disclosure").nth(1);
  await d2.locator("summary").click(); await settle(page);
  check(await d2.evaluate((d) => d.open), `${tag}: disclosure opens`);
  await d2.locator("xpath=..").screenshot({ path: `${OUT}/add-${scheme}-${label}-disclosure.png` });
  await at(".bv-carousel");
  const dots = page.locator(".bv-carousel__dots > button");
  check((await dots.count()) === 4, `${tag}: carousel has 4 dots`);
  await dots.nth(2).click(); await dots.nth(2).evaluate((b) => new Promise((ok) => { const t0 = Date.now(); (function w() { if (b.getAttribute("aria-current") === "true" || Date.now() - t0 > 4000) ok(); else setTimeout(w, 100); })(); })); /* smooth scroll: poll, do not wait a fixed time */
  check((await dots.nth(2).getAttribute("aria-current")) === "true", `${tag}: carousel dot moves to slide 3`);
  await page.locator(".bv-carousel").screenshot({ path: `${OUT}/add-${scheme}-${label}-carousel.png` });
  if (label === "desk") {
    await go("components/shell.html");
    const ft = await page.evaluate(() => { const f = document.querySelector("[data-live] .bv-footer"); const m = f.children[1].getBoundingClientRect(); const r = f.getBoundingClientRect(); return Math.abs((m.x + m.width / 2) - (r.x + r.width / 2)); });
    check(ft < 3, `${tag}: footer middle part is centred (${ft}px off)`);
    await page.emulateMedia({ media: "print" });
    check(await page.locator("[data-live] .bv-header").first().isHidden(), `${tag}: print hides the header`);
    await page.emulateMedia({ media: "screen" });
  }
  // touch sizes: phone-width layouts get 44px controls and phone card padding without any app override
  if (label === "phone") {
    const h = [];
    for (const [url, q] of [["components/button.html", "[data-live] .bv-btn"], ["forms.html", "#f1"], ["forms.html", "#f3"], ["components/list.html", "[data-live] .bv-list__item"]]) { await go(url); h.push(await page.evaluate((q) => Math.round(document.querySelector(q).getBoundingClientRect().height), q)); }
    check(h.every((x) => x >= 44), `${tag}: button/input/select/list row are >= 44px (${h})`);
    const pad = await page.evaluate(() => getComputedStyle(document.querySelector(".bv-card")).paddingTop);
    check(pad === "16px", `${tag}: card padding is 16px on phones (${pad})`);
  }
  await ctx.close();
});

// ---- templates page: auth, chat, settings (desktop + phone, light + dark) ----
await pool(["light", "dark"].flatMap((sc) => [[1200, 900, "desk"], [390, 800, "phone"]].map(([w, h, lb]) => [sc, w, h, lb])), async ([scheme, vw, vh, label]) => {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: vw, height: vh }, deviceScaleFactor: 1.5, hasTouch: label === "phone" });
  const page = await ctx.newPage();
  const tag = `${scheme}/${label}/templates`;
  page.on("pageerror", (e) => check(false, `${tag} page error: ${e.message}`));
  await page.goto(`${BASE}templates.html`, { waitUntil: "load" });
  await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
  await page.evaluate(() => document.fonts.ready);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: no sideways scroll`);
  const screens = page.locator("[data-live]");
  for (let i = 0; i < await screens.count(); i++) {
    const sc = screens.nth(i); await sc.evaluate((el) => { el.scrollIntoView({ block: "start" }); scrollBy(0, -80); }); await settle(page);
    await sc.screenshot({ path: `${OUT}/tpl-${scheme}-${label}-${i}.png` });
  }
  // auth: card centred, primary + provider buttons full card width
  const card = await page.locator("#auth .bv-auth__card").first().boundingBox();
  const scr = await page.locator("#auth [data-live]").first().boundingBox();
  check(Math.abs((card.x + card.width / 2) - (scr.x + scr.width / 2)) < 3, `${tag}: auth card centred`);
  const [prov, sub] = [await page.locator("#auth .bv-auth__card > :is(.bv-btn, .bv-provider)").first().boundingBox(), await page.locator("#auth form .bv-btn--primary").first().boundingBox()];
  check(Math.abs(prov.width - sub.width) < 2 && sub.width > card.width * .8, `${tag}: auth buttons span the card`);
  // chat: theirs on the left, mine on the right, composer at the bottom of the screen
  const chat = await page.locator(".doc-frame-chat").boundingBox();
  const theirs = await page.locator(".bv-msg:not(.bv-msg--mine) .bv-msg__bubble").first().boundingBox();
  const mine = await page.locator(".bv-msg--mine .bv-msg__bubble").first().boundingBox();
  check(theirs.x < chat.x + chat.width / 3 && mine.x + mine.width > chat.x + chat.width * .8, `${tag}: chat bubbles: theirs left, mine right`);
  const comp = await page.locator(".bv-chat__composer").boundingBox();
  check(Math.abs(comp.y + comp.height - (chat.y + chat.height)) < 3, `${tag}: composer sits at the bottom`);
  const mb = page.locator('[popovertarget="msg-menu"]'); await mb.evaluate((el) => el.scrollIntoView({ block: "center" })); await mb.click(); await settle(page);
  const mm = await page.locator("#msg-menu").boundingBox();
  check(mm && mm.x >= 0 && mm.x + mm.width <= vw, `${tag}: message menu opens inside the screen`);
  await page.keyboard.press("Escape");
  const cl = await page.evaluate(() => { const l = document.querySelector(".bv-chat__list"); return l.scrollHeight - l.scrollTop - l.clientHeight; });
  check(cl < 2, `${tag}: chat opens at the newest message (${cl}px from the end)`);
  // settings: switch on the same row as its label, inside the group
  const row = page.locator(".bv-settings .bv-setting").filter({ hasText: "New recipes" });
  const [rb, sw] = [await row.boundingBox(), await row.locator(".bv-switch").boundingBox()];
  check(sw.x + sw.width <= rb.x + rb.width && sw.x > rb.x + rb.width / 2 && sw.y > rb.y && sw.y + sw.height < rb.y + rb.height, `${tag}: setting switch sits at the row end`);
  check(rb.height >= 44, `${tag}: setting row is touch-sized (${rb.height})`);
  await ctx.close();
});
// ---- templates page 2: status, profile, notifications, list+detail, onboarding, lobby, prose ----
await pool(["light", "dark"].flatMap((sc) => [[1200, 900, "desk"], [390, 800, "phone"]].map(([w, h, lb]) => [sc, w, h, lb])), async ([scheme, vw, vh, label]) => {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: vw, height: vh }, deviceScaleFactor: 1.5, hasTouch: label === "phone" });
  const page = await ctx.newPage();
  const tag = `${scheme}/${label}/templates2`;
  page.on("pageerror", (e) => check(false, `${tag} page error: ${e.message}`));
  await page.goto(`${BASE}templates.html`, { waitUntil: "load" });
  await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
  await page.evaluate(() => document.fonts.ready);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: no sideways scroll`);
  const ids = ["status", "profile", "notifications", "master-detail", "onboarding", "lobby", "legal"];
  for (const id of ids) {
    const screens = page.locator(`#${id} [data-live]`);
    for (let i = 0; i < await screens.count(); i++) {
      const sc = screens.nth(i); await sc.evaluate((el) => { el.scrollIntoView({ block: "start" }); scrollBy(0, -80); }); await settle(page);
      await sc.screenshot({ path: `${OUT}/tpl2-${scheme}-${label}-${id}-${i}.png` });
    }
  }
  const box = (q) => page.locator(q).first().boundingBox();
  // status page: the empty block is centred in its frame, button reachable
  const [sp, se, sf] = [await box("#status .bv-status-page"), await box("#status .bv-empty"), await box("#status .bv-empty .bv-btn")];
  check(Math.abs((se.x + se.width / 2) - (sp.x + sp.width / 2)) < 3 && sf.height >= 40, `${tag}: status content centred`);
  check(await page.locator("#status .bv-skeleton").first().evaluate((el) => el.getBoundingClientRect().width > 50), `${tag}: loading skeleton has width`);
  // profile: avatar left of name on desktop, stats in one row
  const [pa, pn] = [await box("#profile .bv-profile__head .bv-avatar"), await box("#profile .bv-profile__name")];
  check(pa.x + pa.width <= pn.x + 1 && (label === "phone" || Math.abs((pa.y + pa.height / 2) - (pn.y + pn.height / 2)) < pa.height), `${tag}: profile avatar left of name`);
  const st = await page.locator("#profile .bv-stat").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  check(new Set(st).size === 1, `${tag}: profile stats share one row`);
  // notifications: unread dot visible + accent coloured, read dot hidden, highlight is not orange-tinted
  const dot = await page.locator("#notifications [data-unread] .bv-notif__dot").first().evaluate((d) => { const r = d.getBoundingClientRect(); const c = getComputedStyle(d); const probe = document.createElement("i"); probe.style.color = "var(--bv-accent)"; document.body.append(probe); const a = getComputedStyle(probe).color; probe.remove(); return { w: r.width, vis: c.visibility, same: c.backgroundColor === a }; });
  check(dot.w > 6 && dot.vis === "visible" && dot.same, `${tag}: unread dot visible in the accent`);
  check(await page.locator("#notifications .bv-notif:not([data-unread]) .bv-notif__dot").first().evaluate((d) => getComputedStyle(d).visibility === "hidden"), `${tag}: read row has no dot`);
  // list + detail: wide frame puts detail beside the list; phone screens exist (list only, detail with back)
  const [ml, md] = [await box("#master-detail .bv-split .bv-list"), await box("#master-detail .bv-split .bv-detail")];
  check(vw < 700 || md.x > ml.x + ml.width - 2, `${tag}: detail sits beside the list on wide screens`);
  check(await page.locator("#master-detail .bv-list__item[aria-current]").count() === 1 && await page.locator("#master-detail .bv-page-head__back").count() === 1, `${tag}: current row marked, detail screen has back`);
  // onboarding: dots, current one wider, buttons full width
  const dots = await page.locator("#onboarding .bv-dots li").evaluateAll((l) => l.map((e) => e.getBoundingClientRect().width));
  check(dots[0] > dots[1] * 1.5, `${tag}: current onboarding dot is wider`);
  const [ob, onx] = [await box("#onboarding .bv-onboard__foot .bv-btn--primary"), await box("#onboarding .bv-onboard__foot .bv-btn--ghost")];
  check(ob.width > 200 && Math.abs(ob.width - onx.width) < 2, `${tag}: onboarding buttons share width`);
  // lobby: code readable, seats wrap, nothing wider than the frame
  const code = await page.locator("#lobby .bv-code__text").evaluate((e) => ({ fs: Number.parseFloat(getComputedStyle(e).fontSize), ff: getComputedStyle(e).fontFamily, w: e.getBoundingClientRect().width }));
  check(code.fs >= 32 && /fredoka/i.test(code.ff), `${tag}: lobby code is big, display font (${code.fs}px)`);
  const seatsX = await page.locator("#lobby .bv-seat").evaluateAll((l) => new Set(l.map((e) => Math.round(e.getBoundingClientRect().top))).size);
  check(label === "phone" ? seatsX >= 2 : seatsX >= 1, `${tag}: seats grid wraps (${seatsX} rows)`);
  const lf = await box("#lobby [data-live]");
  check(await page.locator("#lobby .bv-seat, #lobby .bv-code").evaluateAll((l, r) => l.every((e) => { const b = e.getBoundingClientRect(); return b.left >= r.x - 1 && b.right <= r.x + r.width + 1; }), lf), `${tag}: lobby stays inside its frame`);
  // prose: line length
  const ch = await page.locator("#legal .bv-prose p").first().evaluate((p) => { const m = document.createElement("span"); m.style.cssText = "position:absolute;visibility:hidden;width:100ch"; p.append(m); const w = m.getBoundingClientRect().width; m.remove(); return p.getBoundingClientRect().width / (w / 100); });
  check(ch <= 75, `${tag}: prose line length <= 75ch (${ch.toFixed(0)})`);
  await ctx.close();
});
await browser.close();
if (fails) console.log(`FAILED checks:\n  ${failed.join("\n  ")}`); // last lines: check.sh shows only a log tail
console.log(fails ? `${fails} FAILED` : "all checks passed");
process.exit(fails ? 1 : 0);
