// Browser gate (run by scripts/gate-browser.sh inside the Playwright image): axe a11y + keyboard on Chromium/Firefox/WebKit, token contrast, scale, visual regression, size/CLS budget.
import { chromium, firefox, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { parse, wcagContrast } from "culori";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import fs from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { colourRoles } from "./colour-roles.mjs";
import { themeGate } from "./theme-gate.mjs";

const BASE = process.env.BASE;
const MODE = process.env.MODE || "all";
const UPDATE = !!process.env.UPDATE;
const want = (m) => MODE === "all" || MODE === m;
// Cross-browser modes (a11y, keyboard) run on every engine in BROWSERS; the rest (contrast, scale, visual) are engine-independent or pixel-pinned: Chromium only.
const ENGINES = { chromium, firefox, webkit };
const BROWSERS = (process.env.BROWSERS || "chromium,firefox,webkit").split(",");
let engine = "chromium";
const SCHEMES = ["light", "dark"];
const PAGES = ["", "components/", "templates/"].flatMap((d) => fs.readdirSync(`/w/site/${d}`).filter((f) => f.endsWith(".html")).map((f) => d + f)).sort(); // the site pages, the component pages and the page templates
const slug = (file) => file.replace(/\.html$/, "").replace(/\//g, "-");
const PRESETS = ["", "olive", "mono"]; // only theming.html has the preset switcher
let browser;
// Independent pages (each has its own context) go through a small pool: at most POOL at once in this one browser (default 4); results do not depend on the order.
const pool = async (items, fn) => { const q = [...items]; const worker = async () => { while (q.length) await fn(q.shift()); }; await Promise.all(Array.from({ length: Math.min(+process.env.POOL || 4, q.length) }, worker)); };
let fails = 0;
const check = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "FAIL"} ${engine === "chromium" ? "" : `[${engine}] `}${msg}`); };

// The release version (site/version.json) changes on every release and would change the pixels around #ver: every context serves
// a fixed one, so a release never moves the baselines (the mask in visualMode hides the text itself).
const fixVersion = (ctx) => ctx.route("**/version.json", (r) => r.fulfill({ json: { version: "0.0.0" } }));

async function open(scheme, url, viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport, reducedMotion: "reduce", deviceScaleFactor: 1 });
  await fixVersion(ctx);
  // offline on purpose: fonts.html pulls Google Fonts, whose arrival time changed pixels from run to run (#477)
  await ctx.route((u) => /^https?:$/.test(u.protocol) && u.origin !== new URL(BASE).origin, (r) => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", (e) => check(false, `${url} page error: ${e.message}`));
  await page.clock.setFixedTime(new Date("2026-12-11T12:00:00Z")); // Date is fixed: data.html's relative times ("3 days ago") and [data-bv-year] must not drift with the calendar
  await page.goto(BASE + url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page };
}

// ---- axe: every demo page, light + dark (+ every preset on the theming page) ----
async function a11yMode() {
  const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  await pool(SCHEMES.flatMap((scheme) => PAGES.flatMap((file) => (file === "theming.html" && engine === "chromium" ? PRESETS : [""]).map((preset) => ({ scheme, file, preset })))), async ({ scheme, file, preset }) => {
    const { ctx, page } = await open(scheme, file);
    if (preset) await page.evaluate((p) => { document.documentElement.dataset.preset = p; }, preset);
    const res = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const name = `${scheme} ${file}${preset ? ` [${preset}]` : ""}`;
    check(res.violations.length === 0, `axe ${name}: ${res.violations.length} violations`);
    for (const v of res.violations) console.log(`     ${v.id} (${v.impact}): ${v.help}\n${v.nodes.slice(0, 6).map((n) => `       ${n.target.join(" ")}  ${(n.any[0]?.message || n.failureSummary || "").split("\n")[0]}`).join("\n")}${v.nodes.length > 6 ? `\n       ... +${v.nodes.length - 6} more` : ""}`);
    await ctx.close();
  });
}

// ---- keyboard: every interactive component driven with the keyboard only (Tab / Shift+Tab / Enter / Space / arrows / Home / End / Esc) ----
const activeIs = (page, sel) => page.evaluate((s) => !!document.activeElement?.matches(s), sel);
// Tab from the top of the page until the element matching `sel` has focus (false if it never does within `max` presses).
async function tabTo(page, sel, max = 250) {
  for (let i = 0; i < max; i++) { await page.keyboard.press("Tab"); if (await activeIs(page, sel)) return true; }
  return false;
}
async function keyboardMode() {
  // 1. No positive tabindex; Tab visits visible controls in DOM order, each with a visible focus indicator (first 60 stops per page).
  for (const file of PAGES) {
    const { ctx, page } = await open("light", file);
    await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" }); // read the focus ring, not its fade-in
    const bad = await page.evaluate(() => document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length);
    check(bad === 0, `keyboard ${file}: no positive tabindex (${bad})`);
    const issues = [];
    let stops = 0;
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab");
      const r = await page.evaluate(() => {
        const el = document.activeElement; if (!el || el === document.body || el === document.documentElement) return { body: true };
        const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        const ring = !el.matches(":focus-visible") /* inner part of a native widget (date picker button) holds the UA ring */ || (cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none" || !!el.closest(".bv-menu") /* menu items show focus as the filled accent row (surfaces.css) */;
        const prev = window.__kbPrev;
        const inOrder = !prev || !(prev.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) || !!el.closest("dialog,[popover]");
        window.__kbPrev = el;
        if (el.tagName === "IFRAME") return { frame: true };
        return { id: `${el.id || String(el.className) || el.tagName}${el.type ? `[${el.type}]` : ""}`, visible: b.width > 0 && b.height > 0, ring, inOrder };
      });
      if (r.body) break;
      if (r.frame) continue; // embedded previews (layouts.html) are checked on their own pages
      stops++;
      if (!r.visible) issues.push(`invisible focus: ${r.id}`);
      if (!r.ring) issues.push(`no focus indicator: ${r.id}`);
      if (!r.inOrder) issues.push(`out of DOM order: ${r.id}`);
    }
    check(stops > 0 && issues.length === 0, `keyboard ${file}: Tab order, ${stops} stops${issues.length ? ` -> ${issues.slice(0, 4).join("; ")}` : ""}`);
    await ctx.close();
  }

  // each scenario runs on the page that has its component's live examples
  const WHERE = { "theme switch": "components/settings.html", "language picker": "components/settings.html", tabs: "components/shell.html", segmented: "components/seg.html", "toggle button": "components/seg.html",
    dialog: "components/dialog.html", sheet: "components/dialog.html", menu: "components/menu.html", combobox: "components/combo.html", stepper: "components/combo.html",
    switch: "forms.html", radio: "forms.html", "shell more": "templates/shell.html",
    "alert dismiss": "components/alert.html", disclosure: "components/disclosure.html", carousel: "components/disclosure.html", pager: "data.html", "sort header": "data.html", chat: "templates.html" };
  const scenario = async (name, fn, { file = WHERE[name], viewport } = {}) => {
    const { ctx, page } = await open("light", file, viewport);
    try { await fn(page); } catch (e) { check(false, `keyboard ${name}: ${e.message.split("\n")[0]}`); }
    await ctx.close();
  };
  const val = (page, sel, prop) => page.evaluate(([s, p]) => document.querySelector(s)?.[p], [sel, prop]);

  // 2. Theme switch (radio group, roving tabindex): arrows move + select, wrap around.
  await scenario("theme switch", async (page) => {
    check(await tabTo(page, "[data-bv-theme-switch] [data-value][aria-checked=true]"), "keyboard theme switch: Tab reaches the checked option");
    const a = await page.evaluate(() => document.activeElement.dataset.value);
    await page.keyboard.press("ArrowRight");
    const b = await page.evaluate(() => ({ v: document.activeElement.dataset.value, c: document.activeElement.getAttribute("aria-checked") }));
    check(b.v !== a && b.c === "true", `keyboard theme switch: ArrowRight ${a} -> ${b.v} (selected)`);
    await page.keyboard.press("ArrowLeft");
    check((await page.evaluate(() => document.activeElement.dataset.value)) === a, "keyboard theme switch: ArrowLeft goes back");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
    check(await activeIs(page, "[data-bv-theme-switch] [data-value]"), "keyboard theme switch: arrows wrap and keep focus inside the group");
  });

  // 3. Tabs (WAI-ARIA tabs pattern, bv.js): Tab reaches the selected tab only (roving tabindex); arrows move + select, Home/End jump, wrap.
  await scenario("tabs", async (page) => {
    check(await tabTo(page, '#tabs [role=tab][aria-selected="true"]'), "keyboard tabs: Tab reaches the selected tab");
    check((await page.evaluate(() => [...document.querySelectorAll("#tabs [role=tab]")].map((t) => t.tabIndex).join())) === "0,-1,-1", "keyboard tabs: roving tabindex (only the selected tab is a Tab stop)");
    await page.keyboard.press("ArrowRight");
    check(await activeIs(page, "#tabs [role=tab]:nth-child(2)") && (await val(page, "#p2", "hidden")) === false && (await val(page, "#p1", "hidden")) === true, "keyboard tabs: ArrowRight focuses and shows the next tab");
    await page.keyboard.press("End");
    check(await activeIs(page, "#tabs [role=tab]:nth-child(3)") && (await val(page, "#p3", "hidden")) === false, "keyboard tabs: End jumps to the last tab");
    await page.keyboard.press("ArrowRight");
    check(await activeIs(page, "#tabs [role=tab]:nth-child(1)"), "keyboard tabs: ArrowRight wraps to the first");
    await page.keyboard.press("ArrowLeft");
    check(await activeIs(page, "#tabs [role=tab]:nth-child(3)"), "keyboard tabs: ArrowLeft wraps to the last");
    await page.keyboard.press("Home");
    check(await activeIs(page, "#tabs [role=tab]:nth-child(1)") && (await val(page, "#p1", "hidden")) === false, "keyboard tabs: Home jumps to the first tab");
    await page.keyboard.press("Tab");
    check(!(await activeIs(page, "#tabs [role=tab]")), "keyboard tabs: Tab leaves the tab list");
  });

  // 3b. Segmented control (data-bv-single group of aria-pressed buttons): same roving + arrows.
  await scenario("segmented", async (page) => {
    check(await tabTo(page, ".bv-group[data-bv-single] > [aria-pressed=true]"), "keyboard segmented: Tab reaches the pressed segment");
    const pressed = () => page.evaluate(() => document.activeElement.getAttribute("aria-pressed"));
    await page.keyboard.press("ArrowRight");
    check((await pressed()) === "true" && (await activeIs(page, ".bv-group[data-bv-single] > button")), "keyboard segmented: ArrowRight moves focus and presses the next segment");
    await page.keyboard.press("Home");
    check((await pressed()) === "true" && (await page.evaluate(() => document.activeElement.previousElementSibling === null)), "keyboard segmented: Home presses the first segment");
  });

  // 4. Modal dialog / sheet: Enter opens, focus moves inside and stays (Tab cycle), Esc closes, focus returns to the opener.
  const modal = (btnSel, dlgSel, name) => scenario(name, async (page) => {
    // focus may only be in the dialog or leave the page (browser chrome: activeElement is body); never on an element behind the modal
    const inside = () => page.evaluate((s) => { const a = document.activeElement; return a === document.body || document.querySelector(s).contains(a); }, dlgSel);
    const into = () => page.evaluate((s) => document.querySelector(s).contains(document.activeElement), dlgSel);
    check(await tabTo(page, btnSel), `keyboard ${name}: Tab reaches the opener`);
    await page.keyboard.press("Enter");
    await page.waitForFunction((s) => document.querySelector(s)?.open, dlgSel, { timeout: 2000 });
    check(await into(), `keyboard ${name}: focus moves into the dialog`);
    let stays = true;
    for (let i = 0; i < 8; i++) { await page.keyboard.press("Tab"); stays &&= await inside(); }
    check(stays, `keyboard ${name}: Tab stays inside the modal`);
    await page.keyboard.press("Shift+Tab");
    check(await inside(), `keyboard ${name}: Shift+Tab stays inside the modal`);
    await page.keyboard.press("Escape");
    check(await page.evaluate((s) => !document.querySelector(s).open, dlgSel), `keyboard ${name}: Esc closes`);
    check(await activeIs(page, btnSel), `keyboard ${name}: focus returns to the opener`);
  });
  await modal("#dlg-btn", "#dlg", "dialog");
  await modal("button[commandfor=sheet]", "#sheet", "sheet");

  // 5. Popover menu: Enter opens with the first item focused; arrows, Home, End; Esc closes and returns focus.
  await scenario("menu", async (page) => {
    const btn = "button[popovertarget=menu-demo]";
    check(await tabTo(page, btn), "keyboard menu: Tab reaches the trigger");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("#menu-demo")?.matches(":popover-open"), null, { timeout: 2000 });
    const idx = () => page.evaluate(() => [...document.querySelectorAll("#menu-demo > :is(button, a)")].indexOf(document.activeElement));
    const n = await page.evaluate(() => document.querySelectorAll("#menu-demo > :is(button, a):not(:disabled)").length);
    check((await idx()) === 0, "keyboard menu: opens with the first item focused");
    await page.keyboard.press("ArrowDown"); check((await idx()) === 1, "keyboard menu: ArrowDown -> next item");
    await page.keyboard.press("End"); check((await idx()) === n - 1, "keyboard menu: End -> last item");
    await page.keyboard.press("ArrowDown"); check((await idx()) === 0, "keyboard menu: ArrowDown wraps to first");
    await page.keyboard.press("ArrowUp"); check((await idx()) === n - 1, "keyboard menu: ArrowUp wraps to last");
    await page.keyboard.press("Home"); check((await idx()) === 0, "keyboard menu: Home -> first item");
    await page.keyboard.press("Escape");
    check(await page.evaluate(() => !document.querySelector("#menu-demo").matches(":popover-open")), "keyboard menu: Esc closes");
    check(await activeIs(page, btn), "keyboard menu: focus returns to the trigger");
  });

  // 6. Combobox: typing filters and opens, arrows move the active option, Enter picks, Esc closes (focus stays in the input).
  await scenario("combobox", async (page) => {
    check(await tabTo(page, "#cat"), "keyboard combobox: Tab reaches the input");
    const open = () => page.evaluate(() => !document.querySelector("#cat-list").hidden);
    await page.keyboard.type("g");
    check(await open(), "keyboard combobox: typing opens the list");
    await page.keyboard.press("ArrowDown");
    const act = await page.evaluate(() => document.querySelector("#cat-list [data-active]")?.textContent.trim());
    check(!!act, `keyboard combobox: ArrowDown activates an option (${act})`);
    await page.keyboard.press("Enter");
    check((await val(page, "#cat", "value")) === act && !(await open()), "keyboard combobox: Enter picks it and closes");
    await page.keyboard.press("ArrowDown");
    check(await open(), "keyboard combobox: ArrowDown reopens");
    await page.keyboard.press("Escape");
    check(!(await open()) && (await activeIs(page, "#cat")), "keyboard combobox: Esc closes, focus stays in the input");
  });

  // 7. Language picker (listbox popover).
  await scenario("language picker", async (page) => {
    const btn = "#lang-demo .bv-lang__btn";
    check(await tabTo(page, btn), "keyboard language picker: Tab reaches the button");
    const isOpen = () => page.evaluate(() => document.querySelector("#lang-demo .bv-lang__list").matches(":popover-open"));
    await page.keyboard.press("ArrowDown");
    check((await isOpen()) && (await activeIs(page, '#lang-demo [role="option"]')), "keyboard language picker: ArrowDown opens, focus on an option");
    const before = await page.evaluate(() => document.activeElement.dataset.value);
    await page.keyboard.press("ArrowDown");
    check((await page.evaluate(() => document.activeElement.dataset.value)) !== before, "keyboard language picker: ArrowDown moves");
    await page.keyboard.press("Escape");
    check(!(await isOpen()) && (await activeIs(page, btn)), "keyboard language picker: Esc closes and returns focus to the button");
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    check(!(await isOpen()) && (await activeIs(page, btn)), "keyboard language picker: Enter picks and returns focus to the button");
  });

  // 8. Stepper, switch (Space), radios (arrows), toggle button (Space).
  await scenario("stepper", async (page) => {
    check(await tabTo(page, '[data-bv-step="1"]'), "keyboard stepper: Tab reaches +");
    await page.keyboard.press("Enter");
    check((await val(page, "#servings", "value")) === "5", "keyboard stepper: Enter on + adds one");
  });
  await scenario("switch", async (page) => {
    check(await tabTo(page, "input[role=switch]:not(:checked)"), "keyboard switch: Tab reaches an off switch");
    await page.keyboard.press("Space");
    check(await page.evaluate(() => document.activeElement.checked), "keyboard switch: Space turns it on");
  });
  await scenario("radio", async (page) => {
    check(await tabTo(page, "input[type=radio][name=r]:checked"), "keyboard radio: Tab reaches the checked radio");
    await page.keyboard.press("ArrowDown");
    check(await page.evaluate(() => document.activeElement.checked && document.activeElement !== document.querySelector("input[type=radio][name=r]")), "keyboard radio: an arrow moves the selection");
  });
  await scenario("toggle button", async (page) => {
    check(await tabTo(page, 'button[aria-pressed="false"]'), "keyboard toggle button: Tab reaches an unpressed toggle");
    await page.keyboard.press("Space");
    check(await activeIs(page, 'button[aria-pressed="true"]'), "keyboard toggle button: Space presses it");
  });

  // 9. App shell "More" sheet on a phone: Enter opens, Esc closes and focus returns to the button.
  await scenario("shell more", async (page) => {
    const expanded = () => page.evaluate(() => document.querySelector("[data-bv-more]").getAttribute("aria-expanded"));
    check(await tabTo(page, "[data-bv-more]"), "keyboard shell more: Tab reaches More");
    await page.keyboard.press("Enter");
    check((await expanded()) === "true", "keyboard shell more: Enter opens");
    await page.keyboard.press("Escape");
    check((await expanded()) === "false" && (await activeIs(page, "[data-bv-more]")), "keyboard shell more: Esc closes and returns focus");
  }, { viewport: { width: 390, height: 844 } });

  // 10. Alert, banner, toast: the close button is a Tab stop and Enter / Space dismiss (#565).
  await scenario("alert dismiss", async (page) => {
    const hidden = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !e || e.hidden || !e.isConnected; }, sel);
    check(await tabTo(page, ".bv-banner .bv-close"), "keyboard alert dismiss: Tab reaches a banner close button");
    await page.evaluate(() => { document.activeElement.closest(".bv-banner").dataset.kbd = "1"; });
    await page.keyboard.press("Enter");
    check(await hidden('.bv-banner[data-kbd="1"]'), "keyboard alert dismiss: Enter on the close button hides the banner");
    check(await tabTo(page, "[data-toast=info]"), "keyboard alert dismiss: Tab reaches the toast button");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".bv-toast", { timeout: 2000 });
    check(await tabTo(page, ".bv-toast .bv-close"), "keyboard alert dismiss: Tab reaches the toast close button");
    await page.keyboard.press("Space");
    await page.waitForFunction(() => !document.querySelector(".bv-toast"), null, { timeout: 2000 });
    check(true, "keyboard alert dismiss: Space on the toast close button removes the toast");
  });

  // 11. Disclosure (native details): Enter and Space on the summary toggle it. Carousel dots: Tab reaches a dot, Enter moves to that slide.
  await scenario("disclosure", async (page) => {
    const open = () => page.evaluate(() => document.activeElement.parentElement.open);
    check(await tabTo(page, "details.bv-disclosure:not([open]) > summary"), "keyboard disclosure: Tab reaches a closed summary");
    await page.keyboard.press("Space");
    check(await open(), "keyboard disclosure: Space opens it");
    await page.keyboard.press("Enter");
    check(!(await open()), "keyboard disclosure: Enter closes it");
  });
  await scenario("carousel", async (page) => {
    const cur = () => page.evaluate(() => [...document.querySelectorAll(".bv-carousel__dots > button")].findIndex((b) => b.getAttribute("aria-current") === "true"));
    check(await tabTo(page, ".bv-carousel__dots > button:not([aria-current=true])"), "keyboard carousel: Tab reaches a dot that is not the current one");
    const idx = await page.evaluate(() => [...document.querySelectorAll(".bv-carousel__dots > button")].indexOf(document.activeElement));
    await page.keyboard.press("Enter");
    await page.waitForFunction((i) => document.querySelectorAll(".bv-carousel__dots > button")[i]?.getAttribute("aria-current") === "true", idx, { timeout: 3000 }).catch(() => {});
    check((await cur()) === idx, `keyboard carousel: Enter on dot ${idx + 1} shows that slide (current ${await cur() + 1})`);
  });

  // 12. List: pager buttons and sortable headers work from the keyboard, disabled Previous is skipped.
  await scenario("pager", async (page) => {
    const info = () => page.evaluate(() => document.querySelector("#paged .bv-pager__info").textContent.replace(/\s+/g, " ").trim());
    await page.focus("#paged input"); // the filter above the table (data.html has 200 rows of stops before it)
    check(await tabTo(page, "#paged .bv-pager button:not(:disabled)"), "keyboard pager: Tab skips the disabled Previous and reaches Next");
    check(/Next/.test(await page.evaluate(() => document.activeElement.textContent)), "keyboard pager: the first enabled stop is Next");
    await page.keyboard.press("Enter");
    check(/6.10 of 12/.test(await info()), `keyboard pager: Enter on Next goes to rows 6-10 (${await info()})`);
    check(await activeIs(page, "#paged .bv-pager button"), "keyboard pager: focus stays in the pager after paging");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Space");
    check(/1.5 of 12/.test(await info()), `keyboard pager: Space on Previous goes back (${await info()})`);
  });
  await scenario("sort header", async (page) => {
    const sort = () => page.evaluate(() => document.activeElement.closest("th").getAttribute("aria-sort"));
    await page.focus("#paged input");
    check(await tabTo(page, "#paged .bv-th-sort"), "keyboard sort header: Tab reaches a sort button");
    await page.keyboard.press("Enter");
    check((await sort()) === "ascending" && (await activeIs(page, "#paged .bv-th-sort")), "keyboard sort header: Enter sorts ascending and keeps focus");
    await page.keyboard.press("Space");
    check((await sort()) === "descending", "keyboard sort header: Space sorts descending");
    await page.keyboard.press("Tab");
    check(await activeIs(page, "#paged .bv-th-sort"), "keyboard sort header: Tab moves on to the next header button");
  });

  // 13. Chat: message actions open as a menu (Enter, Esc returns focus), the composer takes typing and the Send button submits with Enter.
  await scenario("chat", async (page) => {
    const btn = '.bv-chat button[aria-label="Message actions"]';
    check(await tabTo(page, btn), "keyboard chat: Tab reaches the message actions button");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("#msg-menu")?.matches(":popover-open"), null, { timeout: 2000 });
    check(await page.evaluate(() => document.querySelector("#msg-menu").matches(":popover-open") && document.activeElement.getAttribute("role") === "menuitem"), "keyboard chat: Enter opens the message menu with an item focused");
    await page.keyboard.press("Escape");
    check(await page.evaluate(() => !document.querySelector("#msg-menu").matches(":popover-open")) && (await activeIs(page, btn)), "keyboard chat: Esc closes the menu and returns focus to the button");
    check(await tabTo(page, ".bv-chat__composer textarea"), "keyboard chat: Tab reaches the composer");
    await page.keyboard.type("Hello there");
    check((await val(page, ".bv-chat__composer textarea", "value")) === "Hello there", "keyboard chat: typing fills the composer");
    await page.evaluate(() => { window.__sent = 0; document.querySelector(".bv-chat__composer").addEventListener("submit", (e) => { e.preventDefault(); window.__sent++; }); });
    await page.keyboard.press("Tab");
    check(await activeIs(page, '.bv-chat__composer button[aria-label="Send"]'), "keyboard chat: Tab from the composer reaches Send");
    await page.keyboard.press("Enter");
    check((await page.evaluate(() => window.__sent)) === 1, "keyboard chat: Enter on Send submits the composer");
  });
}

for (const name of BROWSERS) {
  engine = name; browser = await ENGINES[name].launch();
  if (want("a11y")) await a11yMode();
  if (want("keyboard")) await keyboardMode();
  await browser.close();
}
engine = "chromium"; browser = await chromium.launch();

// ---- contrast: AA over the token text/background pairs, both themes, every preset ----
if (want("contrast")) {
  // [foreground token, background token, minimum ratio, what]. 4.5 = AA body text, 3 = AA large text / UI components.
  const PAIRS = [
    ["ink", "bg", 4.5], ["ink", "panel", 4.5], ["ink", "raised", 4.5], ["ink", "sunken", 4.5], ["ink", "hover", 4.5], ["ink", "hover-strong", 4.5],
    ["muted", "bg", 4.5], ["muted", "panel", 4.5], ["muted", "raised", 4.5], ["muted", "sunken", 4.5],
    ["link", "bg", 4.5], ["link", "panel", 4.5],
    ["on-accent", "accent", 4.5], ["on-accent", "accent-hover", 4.5], ["on-accent", "accent-pressed", 4.5],
    ["ink", "accent-soft", 4.5], ["ink", "warning-soft", 4.5], ["ink", "success-soft", 4.5], ["ink", "danger-soft", 4.5], ["ink", "info-soft", 4.5],
    ["on-status", "success", 4.5], ["on-status", "warning", 4.5], ["on-status", "danger", 4.5], ["on-status", "info", 4.5],
    ["success-ink", "panel", 4.5], ["danger-ink", "panel", 4.5],
    ["on-medal", "gold", 4.5], ["on-medal", "silver", 4.5], ["on-medal", "bronze", 4.5],
    ...["1", "2", "3", "4", "5", "6", "good", "progress", "bad"].flatMap((n) => [[`chart-${n}-mark`, "panel", 3], [`chart-${n}-mark`, "bg", 3], [`chart-${n}-line`, "panel", 3, "light"], [`chart-${n}`, "panel", 3, "dark"], [`chart-${n}`, "bg", 3, "dark"]]), // chart palette (#448): thin marks 3:1 both themes, light edge / dark fill 3:1
    ["focus", "panel", 3], ["focus", "bg", 3], // outlines (--bv-line) are deliberately black in dark and accent is a fill, so no 3:1 boundary rule for them
  ];
  for (const scheme of SCHEMES) for (const preset of PRESETS) {
    const { ctx, page } = await open(scheme, "theming.html");
    await page.evaluate((p) => { if (p) document.documentElement.dataset.preset = p; }, preset);
    const names = [...new Set(PAIRS.flatMap((p) => p.slice(0, 2)))];
    const colours = await page.evaluate((ns) => Object.fromEntries(ns.map((n) => {
      const el = document.body.appendChild(document.createElement("i"));
      el.style.color = `var(--bv-${n})`;
      const v = getComputedStyle(el).color; el.remove(); return [n, v];
    })), names);
    for (const [fg, bg, min, only] of PAIRS) {
      if (only && only !== scheme) continue;
      const f = parse(colours[fg]);
      const b = parse(colours[bg]);
      if (!f || !b) { check(false, `contrast ${scheme}/${preset || "default"} --bv-${fg} on --bv-${bg}: cannot parse "${colours[fg]}" / "${colours[bg]}"`); continue; }
      const ratio = wcagContrast(f, b);
      check(ratio >= min, `contrast ${scheme}/${preset || "default"} --bv-${fg} on --bv-${bg}: ${ratio.toFixed(2)} (needs ${min})`);
    }
    await colourRoles({ page, check, scheme, preset });
    await ctx.close();
  }
}

// ---- scale: --bv-scale on :root rescales px sizes (borders, shadow), rem sizes (type, space, controls) and real components ----
if (want("scale")) {
  const measure = (page) => page.evaluate(() => {
    const px = (v) => Number.parseFloat(v);
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.cssText = "border-style:solid;border-width:var(--bv-border-width);padding:var(--bv-space-3);inline-size:var(--bv-popup-width);font-size:var(--bv-text);block-size:var(--bv-control);position:absolute";
    const c = getComputedStyle(probe);
    const btn = document.querySelector(".bv-btn");
    const bc = btn && getComputedStyle(btn);
    const r = { border: px(c.borderTopWidth), space: px(c.paddingTop), popup: px(c.inlineSize), text: px(c.fontSize), control: px(c.blockSize), btnH: btn?.getBoundingClientRect().height, btnBorder: bc && px(bc.borderTopWidth) };
    probe.remove();
    return r;
  });
  const { ctx, page } = await open("light", "index.html");
  const base = await measure(page);
  await page.addStyleTag({ content: ":root { --bv-scale: 1.5 }" });
  const big = await measure(page);
  for (const k of Object.keys(base)) {
    const ratio = big[k] / base[k];
    check(Math.abs(ratio - 1.5) < 0.03, `scale: ${k} ${base[k]} -> ${big[k]} (x${ratio.toFixed(2)}, wants x1.5)`);
  }
  await ctx.close();
}

// ---- visual regression: every demo page, light/dark, phone 390 / desktop 1280, full page ----
// Baselines are NOT images: tests/visual/manifest.json holds a sha1 of the raw pixels of every 256px-high strip of each
// screenshot (a few KB instead of 15MB of PNGs; a change of a single pixel changes its strip's hash, so it fails).
// On a failure the failing strips (y ranges) are printed and the screenshot is written to the out dir; if a local copy of the
// old screenshot exists (every UPDATE writes them under <out>/baselines) a diff image is written too.
// Visual diffs are a REPORT for review, never a failure (#496): changed pages are collected and summarised at the end.
async function visualMode() {
  const changed = [];
  const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 900 } };
  const STRIP = 256;
  const MANIFEST = "/w/tests/visual/manifest.json";
  const old = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};
  const next = {};
  const stripHashes = (png) => {
    const rowBytes = png.width * 4; const out = [];
    for (let y = 0; y < png.height; y += STRIP) {
      const end = Math.min(png.height, y + STRIP);
      out.push(crypto.createHash("sha1").update(png.data.subarray(y * rowBytes, end * rowBytes)).digest("hex").slice(0, 12));
    }
    return out;
  };
  fs.mkdirSync("/out/baselines", { recursive: true });
  await pool(SCHEMES.flatMap((scheme) => Object.entries(SIZES).flatMap(([size, vp]) => PAGES.map((file) => ({ scheme, size, vp, file })))), async ({ scheme, size, vp, file }) => {
    const name = `${slug(file)}-${scheme}-${size}`;
    const { ctx, page } = await open(scheme, file, vp);
    await page.addStyleTag({ content: "html{scroll-behavior:auto!important} *,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
    await page.mouse.move(0, 0);
    // embedded previews (layouts.html) are lazy iframes: load them all and let them settle before the shot
    await page.evaluate(() => { for (const f of document.querySelectorAll("iframe")) f.loading = "eager"; });
    for (const f of page.frames()) { await f.waitForLoadState("load"); await f.evaluate(() => document.fonts.ready); await f.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" }); }
    await page.waitForTimeout(800);
    await page.waitForFunction(() => document.getAnimations().length === 0, null, { timeout: 5000 }).catch(() => {}); // nothing mid-transition when the pixels are hashed
    // content that changes by itself (release version, year) is masked out
    const buf = await page.screenshot({ fullPage: true, animations: "disabled", mask: [page.locator("#ver, #ver-badge, [data-bv-year]")], maskColor: "#ff00ff" });
    await ctx.close();
    const png = PNG.sync.read(buf);
    const entry = { width: png.width, height: png.height, strips: stripHashes(png) };
    next[name] = entry;
    if (UPDATE) { fs.writeFileSync(`/out/baselines/${name}.png`, buf); console.log(`wrote ${name} (${entry.strips.length} strips)`); return; }
    const base = old[name];
    if (!base) { changed.push(name); console.log(`chng visual ${name}: no baseline (run scripts/update-baselines.sh)`); return; }
    if (base.width !== entry.width || base.height !== entry.height) {
      changed.push(name); console.log(`chng visual ${name}: size ${entry.width}x${entry.height} differs from baseline ${base.width}x${base.height}`);
      fs.writeFileSync(`/out/actual-${name}.png`, buf); return;
    }
    const bad = entry.strips.flatMap((h, i) => (h === base.strips[i] ? [] : [i]));
    console.log(`${bad.length ? "chng" : "ok  "} visual ${name}: ${bad.length ? `strips differ at y=${bad.map((i) => `${i * STRIP}-${Math.min(png.height, (i + 1) * STRIP)}`).join(", ")}` : "identical"}`);
    if (!bad.length) return;
    changed.push(name);
    fs.writeFileSync(`/out/actual-${name}.png`, buf);
    const cached = `/out/baselines/${name}.png`;
    if (fs.existsSync(cached)) {
      const a = PNG.sync.read(fs.readFileSync(cached));
      if (a.width === png.width && a.height === png.height) {
        const diff = new PNG({ width: a.width, height: a.height });
        pixelmatch(a.data, png.data, diff.data, a.width, a.height, { threshold: 0 });
        fs.writeFileSync(`/out/diff-${name}.png`, PNG.sync.write(diff));
      }
    }
  });
  const inOrder = Object.fromEntries(SCHEMES.flatMap((scheme) => Object.keys(SIZES).flatMap((size) => PAGES.map((file) => `${slug(file)}-${scheme}-${size}`))).filter((n) => next[n]).map((n) => [n, next[n]])); // serial order, whatever order the pool finished in
  changed.sort();
  if (UPDATE) fs.writeFileSync(MANIFEST, `${JSON.stringify(inOrder, null, 1)}\n`);
  else for (const n of Object.keys(old)) if (!next[n]) { changed.push(n); console.log(`chng visual: stale baseline ${n} (page removed? run scripts/update-baselines.sh)`); }
  if (changed.length) console.log(`visual: ${changed.length} pages changed: ${changed.join(", ")} (diff images in /out = the step's gate dir: diff-<name>.png, actual-<name>.png; intended? scripts/update-baselines.sh)`);
}
// ---- perf: gzip budgets for the shipped CSS/JS and cumulative layout shift on every demo page (tests/budget.json) ----
async function perfMode() {
  const budget = JSON.parse(fs.readFileSync("/w/tests/budget.json", "utf8"));
  for (const [file, { limit, recorded }] of Object.entries(budget.gzip)) {
    const size = zlib.gzipSync(fs.readFileSync(`/w/site/${file}`), { level: 9 }).length;
    check(size <= limit, `perf ${file}: ${size} bytes gzip (limit ${limit}, recorded ${recorded})`);
  }
  // CLS: sum of layout-shift entries (no recent input). Two passes over every page, phone and desktop (layout does not depend on the scheme, #481):
  //  - normal: from load until the page has settled and been scrolled top to bottom;
  //  - late: the two things that only sometimes lose the race with the first paint always lose it here (#570): the display font arrives after it (text is laid out
  //    in the fallback font first), and DOMContentLoaded is held back after the page's own scripts ran (anything the kit wires only then moves a painted page).
  //    So a page either passes on every run or fails on every run, whatever the machine is doing.
  const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 900 } };
  const RECORD = () => {
    window.__cls = 0; window.__src = [];
    const box = (r) => `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    const name = (n) => (n ? `${n.nodeName.toLowerCase()}.${n.className?.baseVal ?? n.className ?? ""}` : "removed");
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__src.push(`${e.value.toFixed(3)}@${Math.round(e.startTime)}ms ${e.sources.slice(0, 3).map((x) => `${name(x.node)} ${box(x.previousRect)} -> ${box(x.currentRect)}`).join(", ")}`); } }).observe({ type: "layout-shift", buffered: true });
  };
  const measure = async (pass, size, vp, file, plant = false) => {
    const ctx = await browser.newContext({ colorScheme: "light", viewport: vp, deviceScaleFactor: 1 });
    await fixVersion(ctx);
    const after = (ms, act) => async (r) => { await new Promise((done) => setTimeout(done, ms)); await act(r).catch(() => {}); }; // the page may be gone by then
    const hits = { font: 0, dcl: 0 }; let seen; const painted = new Promise((ok) => { seen = ok; });
    if (pass === "late") {
      // held for a while and until the first paint was seen, so a busy machine cannot turn the order round (10 s at most: then the order check below fails)
      const held = (what, ms, act) => { const late = after(ms, act); return async (r) => { hits[what]++; await Promise.race([painted, new Promise((done) => setTimeout(done, 10000))]); await late(r); }; };
      await ctx.route("**/*.woff2", held("font", 900, (r) => r.continue()));
      await ctx.route("**/late-dcl.js", held("dcl", 700, (r) => r.fulfill({ contentType: "text/javascript", body: "" })));
      await ctx.route((u) => u.pathname.endsWith(`/${file}`), async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace("</head>", '<script defer src="/late-dcl.js"></script></head>') }); });
    }
    const page = await ctx.newPage();
    await page.addInitScript(RECORD);
    if (pass === "late") {
      await page.exposeBinding("__painted", ({ frame }) => { if (frame === page.mainFrame()) seen(); });
      await page.addInitScript(() => new PerformanceObserver((list) => { if (list.getEntriesByName("first-contentful-paint").length) window.__painted(); }).observe({ type: "paint", buffered: true }));
    }
    await page.goto(BASE + file, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    if (plant) await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => setTimeout(() => { const late = document.createElement("div"); late.append(Object.assign(document.createElement("canvas"), { height: 100 })); document.body.prepend(late); ok(); }, 100))));
    await page.waitForTimeout(500);
    if (pass === "normal") {
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += vp.height) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(60); }
      await page.waitForTimeout(500);
    }
    if (pass === "late") { // the pass proves something only if both things really were late
      const t = await page.evaluate(() => ({ paint: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null, dcl: performance.getEntriesByType("navigation")[0].domContentLoadedEventStart,
        fonts: performance.getEntriesByType("resource").filter((e) => /\.woff2(\?|$)/.test(e.name)).map((e) => e.responseEnd) }));
      const wrong = [];
      if (!hits.font) wrong.push("no font request was delayed");
      if (!hits.dcl) wrong.push("late-dcl.js was never asked for, so DOMContentLoaded was not delayed");
      if (t.paint === null) wrong.push("no first paint was recorded");
      else {
        if (!t.fonts.length || Math.min(...t.fonts) <= t.paint) wrong.push(`the font did not arrive after the first paint (paint ${Math.round(t.paint)} ms, font ${t.fonts.map(Math.round).join(", ") || "never"})`);
        if (t.dcl <= t.paint) wrong.push(`DOMContentLoaded came before the first paint (${Math.round(t.dcl)} ms, paint ${Math.round(t.paint)} ms)`);
      }
      if (wrong.length) check(false, `perf late ${size} ${file}: the late pass did not test what it should: ${wrong.join("; ")}`);
    }
    const { cls, src } = await page.evaluate(() => ({ cls: window.__cls, src: window.__src }));
    if (plant) check(cls > budget.cls.limit, `perf self-test ${size} ${file}: a 100 px box added late on purpose is over the limit (${cls.toFixed(4)}, limit ${budget.cls.limit})`);
    else check(cls <= budget.cls.limit, `perf CLS ${pass} ${size} ${file}: ${cls.toFixed(4)} (limit ${budget.cls.limit})${cls > budget.cls.limit ? ` ${src.join("; ")}` : ""}`);
    await ctx.close();
  };
  const loads = Object.entries(SIZES).flatMap(([size, vp]) => PAGES.map((file) => [size, vp, file]));
  await pool(loads, (l) => measure("normal", ...l));
  await pool(loads, (l) => measure("late", ...l));
  for (const [size, vp] of Object.entries(SIZES)) await measure("normal", size, vp, "index.html", true); // the measuring itself must not go blind
}

if (want("theme")) await themeGate({ open, check, SCHEMES }); // site/theme.html: the printed :root block reproduces the live preview
if (want("visual")) await visualMode();
if (want("perf")) await perfMode();

// ---- layers: every kit rule lives in a cascade layer, so an app's plain (unlayered) CSS wins without !important or specificity fights ----
if (want("layers")) {
  const { ctx, page } = await open("light", "index.html");
  const unlayered = await page.evaluate(() => {
    const bad = [];
    let seen = 0;
    for (const sheet of document.styleSheets) {
      if (!/\/v1\/bv\.css/.test(sheet.href || "")) continue;
      for (const r of sheet.cssRules) { seen++; if (r.constructor.name === "CSSStyleRule") bad.push(r.selectorText); }
    }
    return seen ? bad : ["(bv.css not found)"];
  });
  check(unlayered.length === 0, `layers: no unlayered kit rules${unlayered.length ? ` (${unlayered.slice(0, 5).join(", ")})` : ""}`);
  const probe = () => page.evaluate(() => {
    const b = document.querySelector(".bv-btn");
    const c = document.querySelector(".bv-card");
    const cs = getComputedStyle(c);
    const bs = getComputedStyle(b);
    return { btnRadius: bs.borderTopLeftRadius, btnPad: bs.paddingInlineStart, cardPad: cs.paddingTop, accent: getComputedStyle(document.documentElement).getPropertyValue("--bv-accent").trim() };
  });
  const before = await probe();
  // a "test app": plain selectors of the same specificity as the kit's, no !important
  await page.addStyleTag({ content: ".bv-btn { border-radius: 0; padding-inline-start: 3.5rem } .bv-card { padding: 3rem } :root { --bv-accent: rgb(1, 2, 3) }" });
  const after = await probe();
  check(after.btnRadius === "0px" && after.btnPad !== before.btnPad && after.cardPad === "48px", `layers: app rules override .bv-btn / .bv-card without !important (radius ${before.btnRadius} -> ${after.btnRadius}, card padding ${before.cardPad} -> ${after.cardPad})`);
  check(after.accent === "rgb(1, 2, 3)", `layers: app :root overrides the --bv-accent token (${before.accent} -> ${after.accent})`);
  await ctx.close();
}

// ---- forced colors (Windows high contrast): selected / checked / disabled / focus stay distinguishable, borders stay ----
if (want("forced")) {
  const ctx = await browser.newContext({ forcedColors: "active", viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await fixVersion(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => check(false, `forced page error: ${e.message}`));
  // the live examples are spread over the component pages: each check names the page that has its parts
  let here = "";
  const go = async (url) => { if (url === here) return; here = url; await page.goto(BASE + url, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready); };
  const look = (sel) => page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const c = getComputedStyle(el);
    return { bg: c.backgroundColor, fg: c.color, border: c.borderTopColor, bw: c.borderTopWidth, outline: c.outlineStyle, ow: c.outlineWidth };
  }, sel);
  const differs = (a, b) => a && b && (a.bg !== b.bg || a.fg !== b.fg || a.border !== b.border);
  const PAIRS = [
    ["pressed button", ".bv-btn[aria-pressed='true']", ".bv-btn:not([aria-pressed='true']):not(.bv-btn--primary):not(:disabled)", "components/seg.html"],
    ["selected tab", ".bv-tab[aria-selected='true']", ".bv-tab:not([aria-selected='true'])", "components/seg.html"],
    ["checked checkbox", "input[type=checkbox]:not(.bv-switch):checked", "input[type=checkbox]:not(.bv-switch):not(:checked):not(:disabled)", "forms.html"],
    ["switch on/off", ".bv-switch:checked", ".bv-switch:not(:checked)", "forms.html"],
    ["disabled button", ".bv-btn:disabled", ".bv-btn:not(:disabled):not(.bv-btn--primary):not([aria-pressed='true'])", "components/button.html"],
    ["disabled checkbox", "input[type=checkbox]:disabled", "input[type=checkbox]:not(:disabled):not(:checked)", "forms.html"],
  ];
  for (const [name, a, b, url] of PAIRS) {
    await go(url);
    const [x, y] = [await look(a), await look(b)];
    check(!!x && !!y && differs(x, y), `forced ${name}: states differ (${x ? `${x.bg}/${x.fg}/${x.border}` : "missing"} vs ${y ? `${y.bg}/${y.fg}/${y.border}` : "missing"})`);
  }
  await go("forms.html");
  for (const sel of [".bv-btn", ".bv-card", "input.bv-input, input:not([type])", "select"]) {
    const x = await look(sel);
    check(!!x && x.bw !== "0px" && x.border !== "rgba(0, 0, 0, 0)", `forced border visible on ${sel} (${x?.bw} ${x?.border})`);
  }
  for (const [sel, url] of [[".bv-btn", "forms.html"], ["input:not([type=checkbox]):not([type=radio]):not([type=range])", "forms.html"], [".bv-tab", "components/seg.html"], [".bv-switch", "forms.html"]]) {
    await go(url);
    await page.focus(sel);
    await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); // make it :focus-visible
    const x = await look(`${sel}:focus-visible`);
    check(!!x && x.outline !== "none" && x.ow !== "0px", `forced focus ring on ${sel} (${x ? `${x.outline} ${x.ow}` : "not focus-visible"})`);
  }
  // The rest of the components, one table (#563): [component, page, selector, expectations, how to get the part on screen].
  // box = a border or outline is drawn (not transparent: forced colours paint a transparent border, but a 0-width one vanishes); text = the text colour differs from the
  // background it sits on (no text-on-itself); differs:<sel> = another part of the same component looks different (the selected/pressed/active cue); focus = a keyboard focus ring.
  const look2 = (sel) => page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const c = getComputedStyle(el);
    let bg = c.backgroundColor;
    let p = el;
    while ((bg === "rgba(0, 0, 0, 0)" || bg === "transparent") && p.parentElement) { p = p.parentElement; bg = getComputedStyle(p).backgroundColor; }
    const edge = (side) => c[`border${side}Width`] !== "0px" && c[`border${side}Style`] !== "none" && c[`border${side}Color`] !== "rgba(0, 0, 0, 0)";
    return { box: ["Top", "Right", "Bottom", "Left"].some(edge) || (c.outlineStyle !== "none" && c.outlineWidth !== "0px") || c.boxShadow !== "none", fg: c.color, bg, own: c.backgroundColor, border: c.borderTopColor, deco: c.textDecorationLine, text: el.textContent.trim() };
  }, sel);
  const lookP = (sel) => page.evaluate((s) => {
    const [q, pseudo] = s.split(/(?=::)/);
    const el = document.querySelector(q);
    if (!el) return null;
    const c = getComputedStyle(el, pseudo || null);
    return { bg: c.backgroundColor, fg: c.color, border: c.borderTopColor, bw: c.borderTopWidth, w: c.width };
  }, sel);
  const click = (sel) => async () => { await page.click(sel); };
  const FORCED = [
    // badge: the fill may vanish, so the border has to carry it
    ["badge", "components/badge.html", ".bv-badge--success", "box;text"], ["badge", "components/badge.html", ".bv-badge--yellow", "box;text"], ["badge", "components/badge.html", ".bv-badge--red", "box;text"],
    ["badge", "components/badge.html", ".bv-badge--live", "box;text"], ["badge", "components/badge.html", ".bv-badge--blue", "box;text"], ["badge", "components/badge.html", ".bv-badge--orange", "box;text"],
    // alert, banner, toast, dismiss button
    ["alert", "components/alert.html", ".bv-alert--danger", "box;text"], ["alert", "components/alert.html", ".bv-alert--success", "box;text"], ["alert", "components/alert.html", ".bv-banner", "box;text"],
    ["alert", "components/alert.html", ".bv-banner .bv-close", "focus"],
    ["alert", "components/alert.html", ".bv-toast", "box;text", click("[data-toast=info]")],
    // combobox: input, open list, active option
    ["combo", "components/combo.html", "#cat", "box;focus"], ["combo", "components/combo.html", "#cat-list", "box;text", async () => { await page.focus("#cat"); await page.keyboard.type("g"); }],
    ["combo", "components/combo.html", "#cat-list [data-active]", "differs:#cat-list [role=option]:not([data-active])", async () => { await page.focus("#cat"); await page.keyboard.type("g"); await page.keyboard.press("ArrowDown"); }],
    // dialog and sheet
    ["dialog", "components/dialog.html", ".bv-dialog[open]", "box;text", click("#dlg-btn")],
    // menu: popover and the focused item
    ["fab", "components/fab.html", ".bv-fab > .bv-btn", "box"],
    ["menu", "components/menu.html", ".bv-menu:popover-open", "box;text", async () => { await page.click("[popovertarget=menu-demo]"); }],
    ["menu", "components/menu.html", ".bv-menu:popover-open [role=menuitem]:focus", "differs:.bv-menu:popover-open [role=menuitem]:not(:focus)", async () => { await page.focus("[popovertarget=menu-demo]"); await page.keyboard.press("Enter"); await page.waitForSelector(".bv-menu:popover-open [role=menuitem]:focus", { timeout: 2000 }); }],
    // disabled segment, tab, menu item, chip: not the enabled look
    ["seg", "components/seg.html", ".bv-tab:disabled", "text;differs:.bv-tab:not(:disabled):not([aria-selected=true])"], ["seg", "components/seg.html", ".bv-seg > button:disabled", "text;differs:.bv-seg > button:not(:disabled):not([aria-checked=true])"],
    ["menu", "components/menu.html", ".bv-menu > button:disabled", "text;differs:.bv-menu:not([popover]) > button:not(:disabled):not([aria-disabled])"], ["menu", "components/menu.html", ".bv-menu > button[aria-disabled=true]", "text;differs:.bv-menu:not([popover]) > button:not(:disabled):not([aria-disabled])"],
    ["dense", "components/dense.html", ".bv-chip:disabled", "box;text;differs:.bv-chip:not(:disabled):not([aria-pressed=true])"],
    // loading: the spinner is drawn, an unsent bubble keeps its edge
    ["form", "components/form.html", ".bv-field[aria-busy=true] > label::after", "differs:.bv-field:not([aria-busy]) > label::after"], ["chat", "components/chat.html", ".bv-msg[aria-busy=true] .bv-msg__bubble", "box;text"],
    // disclosure and carousel
    ["disclosure", "components/disclosure.html", ".bv-disclosure", "box;text"], ["disclosure", "components/disclosure.html", ".bv-disclosure > summary", "focus", async () => { await page.focus(".bv-disclosure > summary"); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); }],
    ["disclosure", "components/disclosure.html", ".bv-carousel__dots [aria-current=true]::before", "differs:.bv-carousel__dots button:not([aria-current=true])::before"],
    // list: rows, sort header, pager
    ["list", "data.html", "#paged .bv-table td", "text"], ["list", "data.html", "#paged .bv-table-wrap", "box"], ["list", "data.html", "#paged .bv-pager button:not(:disabled)", "box;text"],
    ["list", "data.html", "#paged .bv-th-sort", "focus", async () => { await page.focus("#paged .bv-th-sort"); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); }],
    // stat: the up/down cue is written in words or a sign, not only coloured
    ["stat", "components/stat.html", ".bv-stat__delta:not(.bv-stat__delta--down)", "text;cue:+"], ["stat", "components/stat.html", ".bv-stat__delta--down", "text;cue:-"],
    // state: empty, error, skeleton, spinner
    ["state", "components/state.html", ".bv-empty__title", "text"], ["state", "components/state.html", ".bv-error-text", "text"],
    ["state", "components/state.html", ".bv-skeleton", "visible"], ["state", "components/state.html", ".bv-spinner", "box"],
    // chart: marks are drawn with system colours and the data stays in the table
    ["chart", "components/chart.html", ".bv-chart__bar", "mark"], ["chart", "components/chart.html", ".bv-chart__key", "text"],
    // avatar
    ["avatar", "components/avatar.html", ".bv-avatar--lg", "box"], ["avatar", "components/avatar.html", ".bv-avatar--sm", "box;text"],
    // swatch: pressed vs not, and a focus ring
    ["swatch", "components/swatch.html", ".bv-swatch", "box"], ["swatch", "components/swatch.html", ".bv-swatch[aria-pressed=true]::after", "differs:.bv-swatch[aria-pressed=false]:not(:disabled)::after"],
    ["swatch", "components/swatch.html", ".bv-swatch", "focus", async () => { await page.focus(".bv-swatch"); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); }],
    // chat: bubbles are boxed, mine looks different from theirs, composer field
    ["chat", "templates.html", ".bv-msg:not(.bv-msg--mine) .bv-msg__bubble", "box;text"], ["chat", "templates.html", ".bv-msg--mine .bv-msg__bubble", "box;text;differs:.bv-msg:not(.bv-msg--mine) .bv-msg__bubble"],
    ["chat", "templates.html", ".bv-chat__composer textarea", "box;focus"],
    // settings: a group is boxed and a switch has its focus ring
    ["settings", "components/settings.html", ".bv-settings__group", "box;text"], ["settings", "components/settings.html", ".bv-lang__btn", "box;focus"],
    // shell: current nav item differs, nav keeps its boundary
    ["shell", "components/shell.html", ".bv-tab[aria-selected=true]", "box;text;differs:.bv-tab:not([aria-selected=true])"], ["shell", "templates/shell.html", ".bv-app__nav-item[aria-current]", "text;differs:.bv-app__nav-item:not([aria-current])"],
    ["shell", "templates/shell.html", ".bv-app__nav-item", "focus"],
    // dense rows and day strip (tasks template): the tick ring keeps a border, the selected day differs, the fold count is boxed
    ["dense", "templates/tasks.html", "#day .bv-row__title", "text"], ["dense", "templates/tasks.html", "#day .bv-fold__count", "box;text"], ["dense", "templates/tasks.html", "#day .bv-row__main", "focus"],
    ["daystrip", "templates/tasks.html", ".bv-daystrip__day[aria-pressed=true]", "box;text;differs:.bv-daystrip__day[aria-pressed=false]"],
    // text: prose is readable, links stay underlined
    ["text", "components/text.html", ".bv-prose", "text"], ["text", "components/text.html", ".bv-prose a", "text;cue:underline"],
  ];
  for (const [comp, url, sel, want_, setup] of FORCED) {
    here = ""; await go(url);
    const label = `forced ${comp} ${sel}`;
    try { await setup?.(); } catch (e) { check(false, `${label}: setup failed (${e.message.split("\n")[0]})`); continue; }
    if (want_.includes("focus") && !setup) { const first = sel.split(",")[0]; await page.focus(first); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); }
    const parts = want_.split(";");
    for (const w of parts) {
      if (w === "focus") {
        const f = await look(sel.includes("menuitem") ? `${sel}:focus` : `${sel.split(",")[0]}:focus-visible`);
        check(!!f && f.outline !== "none" && f.ow !== "0px", `${label}: focus ring (${f ? `${f.outline} ${f.ow}` : "not focus-visible"})`);
      } else if (w === "mark") {
        const m = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const c = getComputedStyle(el); return { fill: c.fill, stroke: c.stroke, sw: c.strokeWidth }; }, sel);
        const drawn = !!m && ((m.fill !== "none" && m.fill !== "rgba(0, 0, 0, 0)") || (m.stroke !== "none" && m.sw !== "0px"));
        check(drawn, `${label}: mark drawn (fill ${m?.fill}, stroke ${m?.stroke} ${m?.sw})`);
      } else if (w === "visible") {
        const v = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const c = getComputedStyle(el); const bw = ["Top", "Right", "Bottom", "Left"].some((x) => c[`border${x}Width`] !== "0px" && c[`border${x}Style`] !== "none"); return { bg: c.backgroundColor, bw, bi: c.backgroundImage }; }, sel);
        check(!!v && (v.bw || (v.bg !== "rgba(0, 0, 0, 0)" && v.bg !== "transparent") || v.bi !== "none"), `${label}: placeholder stays visible (bg ${v?.bg}, border ${v?.bw}, image ${v?.bi?.slice(0, 20)})`);
      } else if (w === "box" || w === "text") {
        const x = await look2(sel);
        if (w === "box") check(!!x && x.box, `${label}: boundary drawn`);
        else check(!!x && x.text.length > 0 && x.fg !== x.bg, `${label}: text visible (${x?.fg} on ${x?.bg})`);
      } else if (w.startsWith("differs:")) {
        const other = w.slice(8);
        const [x, y] = [await lookP(sel), await lookP(other)];
        check(!!x && !!y && (differs(x, y) || x.w !== y.w), `${label}: differs from ${other} (${x ? `${x.bg}/${x.fg}/${x.border}` : "missing"} vs ${y ? `${y.bg}/${y.fg}/${y.border}` : "missing"})`);
      } else if (w.startsWith("cue:")) {
        const cue = w.slice(4);
        const x = await look2(sel);
        check(!!x && (cue === "underline" ? x.deco.includes("underline") : cue === "+" || cue === "-" ? /[+\-\u2212\u2191\u2193]|more|fewer|up|down|less/i.test(x.text) : false), `${label}: cue is not colour alone (${cue}: "${x?.text}" ${x?.deco})`);
      }
    }
  }
  await go("forms.html");
  await page.screenshot({ path: "/out/forced-forms.png", fullPage: true });
  await ctx.close();
}

// ---- anchor: menus and tooltips sit where they should, natively (anchor positioning) and through the bv.js fallback; container queries in a narrow slot ----
if (want("anchor")) {
  const near = (a, b, tol = 2) => Math.abs(a - b) <= tol;
  for (const mode of ["native", "fallback"]) for (const dir of ["ltr", "rtl"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 700 }, reducedMotion: "reduce" });
    await fixVersion(ctx);
    // the fallback run pretends the browser has no anchor positioning, so bv.js does the placement
    if (mode === "fallback") await ctx.addInitScript(() => { const s = CSS.supports.bind(CSS); CSS.supports = (...a) => (/position-area|anchor-scope/.test(String(a[0])) ? false : s(...a)); });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => check(false, `anchor page error: ${e.message}`));
    await page.goto(`${BASE}components/menu.html`, { waitUntil: "load" });
    await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
    const tag = `${mode}/${dir}`;
    // menu: opens under its button (start edges aligned) and flips above when the button is at the bottom of the screen
    const inv = page.locator("[popovertarget]").first();
    const menuId = await inv.getAttribute("popovertarget");
    await inv.scrollIntoViewIfNeeded();
    await inv.evaluate((el) => { el.scrollIntoView({ block: "center" }); });
    await inv.click();
    await page.waitForTimeout(250);
    const geo = () => page.evaluate((id) => { const m = document.getElementById(id); const b = document.querySelector(`[popovertarget="${id}"]`); const r = m.getBoundingClientRect(); const q = b.getBoundingClientRect(); return { m: [r.left, r.right, r.top, r.bottom], b: [q.left, q.right, q.top, q.bottom], anchored: m.dataset.bvAnchored !== undefined, w: innerWidth, h: innerHeight }; }, menuId);
    let g = await geo();
    check(g.anchored === (mode === "native"), `anchor ${tag}: menu ${mode === "native" ? "uses" : "does not use"} native anchoring`);
    check(near(g.m[2], g.b[3] + 6, 3) && near(dir === "rtl" ? g.m[1] : g.m[0], dir === "rtl" ? g.b[1] : g.b[0], 3), `anchor ${tag}: menu opens under its button, start edges aligned (menu ${g.m.map(Math.round)} button ${g.b.map(Math.round)})`);
    await page.keyboard.press("Escape");
    await inv.evaluate((el) => { const sp = document.createElement("div"); sp.style.height = "3000px"; (document.querySelector(".bv-app__main") || document.body).prepend(sp); /* pushes the button down so it can be scrolled to the bottom edge */ const r = el.getBoundingClientRect(); let p = el.parentElement; while (p && !(/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight)) p = p.parentElement; (p || document.scrollingElement).scrollBy(0, r.bottom - innerHeight + 20); });
    await inv.click();
    await page.waitForTimeout(250);
    g = await geo();
    check(g.m[3] <= g.b[2] + 1 && g.m[2] >= 0, `anchor ${tag}: menu flips above a button at the bottom edge (menu ${g.m.map(Math.round)} button ${g.b.map(Math.round)})`);
    await page.keyboard.press("Escape");
    // tooltip: centred above its element, and kept inside the viewport when the element hugs the left/right edge.
    await page.goto(`${BASE}components/button.html`, { waitUntil: "load" });
    await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
    // The ::after has no box to query, so the host is made invisible and the dark tip is found in a screenshot.
    for (const edge of ["mid", "left", "right"]) {
      const host = await page.evaluate((e) => {
        const el = document.getElementById("tip-probe") || document.querySelector("[data-bv-tip]");
        el.id = "tip-probe";
        for (const c of document.body.children) if (c !== el && c.tagName !== "SCRIPT") c.style.visibility = "hidden";
        document.body.append(el);
        document.body.style.background = "#fff"; document.documentElement.style.background = "#fff";
        el.style.cssText = `position:fixed;top:300px;visibility:visible;background:none;border:0;box-shadow:none;color:transparent;${e === "mid" ? "left:600px" : e === "left" ? "left:2px" : "right:2px"}`;
        return el.getBoundingClientRect().toJSON();
      }, edge);
      await page.locator("#tip-probe").hover();
      await page.waitForTimeout(500);
      const png = PNG.sync.read(await page.screenshot({ animations: "disabled" }));
      let x0 = 1e9;
      let x1 = -1;
      let y0 = 1e9;
      let y1 = -1;
      for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
        const i = (y * png.width + x) * 4;
        if (png.data[i] + png.data[i + 1] + png.data[i + 2] < 240) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      const found = x1 >= 0;
      const hc = (host.left + host.right) / 2;
      const aboveHost = y1 <= host.top + 1;
      const inside = x0 >= 0 && x1 <= png.width - 1;
      const centred = edge !== "mid" || near((x0 + x1) / 2, hc, 3);
      check(found && aboveHost && inside && centred, `anchor ${tag}: tooltip (${edge}) above its element, inside the viewport${edge === "mid" ? ", centred" : ""} (tip x ${x0}..${x1}, y ${y0}..${y1}; host ${Math.round(host.left)}..${Math.round(host.right)}, top ${host.top})`);
      await page.mouse.move(0, 0);
    }
    await ctx.close();
  }
  // container queries: a 280px slot stacks the wide card and shrinks the stat value; the same stat in the page keeps its size
  const { ctx, page } = await open("light", "components/layout.html");
  const slot = await page.evaluate(() => {
    const s = document.getElementById("narrow-slot");
    const card = s.querySelector(".bv-card--wide");
    const media = card.querySelector(".bv-card__media");
    const v = (el) => Number.parseFloat(getComputedStyle(el).fontSize);
    const val = s.querySelector(".bv-stat__value");
    const narrow = v(val);
    const keep = s.style.inlineSize;
    s.style.inlineSize = "30rem";
    const wide = v(val);
    s.style.inlineSize = keep;
    return { slotW: s.getBoundingClientRect().width, cols: getComputedStyle(card).gridTemplateColumns.split(" ").length, mediaW: media.getBoundingClientRect().width, cardW: card.getBoundingClientRect().width, statFont: narrow, pageStatFont: wide, overflow: s.scrollWidth - s.clientWidth };
  });
  check(slot.slotW === 280 && slot.cols === 1 && slot.mediaW > slot.cardW * 0.8, `container: wide card stacks in a 280px slot (cols ${slot.cols}, media ${Math.round(slot.mediaW)} of ${Math.round(slot.cardW)})`);
  check(slot.statFont < slot.pageStatFont && slot.overflow <= 0, `container: stat value shrinks in the slot (${slot.statFont}px vs ${slot.pageStatFont}px when wide), no overflow`);
  await ctx.close();
}

// ---- motion: with prefers-reduced-motion every transition is 0s and every animation is off (busy spinners may keep a slow >= 3s turn) ----
if (want("motion")) {
  for (const file of PAGES) {
    const { ctx, page } = await open("light", file);
    const bad = await page.evaluate(() => {
      const out = [];
      const secs = (v) => v.split(",").map((s) => Number.parseFloat(s) * (s.trim().endsWith("ms") ? 0.001 : 1));
      for (const el of document.querySelectorAll("*")) for (const pseudo of [null, "::before", "::after"]) {
        const c = getComputedStyle(el, pseudo);
        const delayOnly = c.transitionDuration.split(",").every((s) => Number.parseFloat(s) === 0);
        if (!delayOnly) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")}${pseudo || ""} transition ${c.transitionDuration}`);
        const names = c.animationName.split(",").map((s) => s.trim());
        const durs = secs(c.animationDuration);
        names.forEach((n, i) => { if (n !== "none" && c.animationTimeline === "auto" && durs[i % durs.length] > 0 && durs[i % durs.length] < 3) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")}${pseudo || ""} animation ${n} ${durs[i % durs.length]}s`); });
        if (!pseudo && c.scrollBehavior === "smooth") out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} scroll-behavior smooth`);
      }
      return [...new Set(out)];
    });
    check(bad.length === 0, `motion ${file}: reduced motion leaves ${bad.length} moving things${bad.length ? ` (${bad.slice(0, 4).join("; ")})` : ""}`);
    await ctx.close();
  }
}

// ---- rtl: dir=rtl on every demo page: no new horizontal overflow, boxes mirror, screenshots to inspect (OUT/rtl-*.png) ----
if (want("rtl")) {
  const SEL = ".bv-btn, .bv-card, .bv-stat, .bv-input, .bv-tab, .bv-switch, .bv-badge, .bv-list__item, .bv-menu, .bv-alert, .bv-table-wrap";
  for (const file of PAGES) {
    const shapes = {};
    for (const dir of ["ltr", "rtl"]) {
      const { ctx, page } = await open("light", file);
      await page.evaluate((d) => { document.documentElement.dir = d; document.documentElement.lang = d === "rtl" ? "ar" : "en"; }, dir);
      await page.waitForTimeout(150);
      shapes[dir] = await page.evaluate((sel) => ({
        w: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth - innerWidth,
        boxes: [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().width < 900).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top]; }),
      }), SEL);
      if (dir === "rtl") await page.screenshot({ path: `/out/rtl-${slug(file)}.png`, fullPage: true });
      await ctx.close();
    }
    const { ltr, rtl } = shapes;
    check(rtl.overflow <= ltr.overflow, `rtl ${file}: no extra horizontal overflow (ltr ${ltr.overflow}, rtl ${rtl.overflow})`);
    // boxes that are not wrapped text should mirror: left in LTR == viewport width - right in RTL
    const n = Math.min(ltr.boxes.length, rtl.boxes.length);
    let mirrored = 0;
    for (let i = 0; i < n; i++) if (Math.abs(ltr.boxes[i][0] - (rtl.w - rtl.boxes[i][1])) <= 2) mirrored++;
    check(n > 0 && ltr.boxes.length === rtl.boxes.length && mirrored / n >= 0.9, `rtl ${file}: ${mirrored}/${n} component boxes mirror their LTR position`);
  }
}

await browser.close();
console.log(fails ? `${fails} FAILED` : "all checks passed");
process.exit(fails ? 1 : 0);
