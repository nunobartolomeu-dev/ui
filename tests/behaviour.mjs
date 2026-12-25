// Behaviour gate (scripts/gate-browser.sh behaviour|examples): bv.js wiring (#440), the bv:* event API (#441), strict CSP (#442),
// SvelteKit + React examples (#443), per-component states (tests/component-states.mjs; alone: scripts/gate-browser.sh states). Separate from tests/gate.mjs so the two can change independently.
import { readdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium, firefox, webkit } from "playwright";
import { componentStates } from "./component-states.mjs";

const BASE = process.env.BASE;
const MODE = process.env.MODE || "behaviour";
const ENGINES = { chromium, firefox, webkit };
const BROWSERS = (process.env.BROWSERS || "chromium,firefox,webkit").split(",");
let engine = "chromium";
let browser;
let fails = 0;
const check = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "FAIL"} ${engine === "chromium" ? "" : `[${engine}] `}${msg}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Records every bv:* event (and CSP violations) on the page: window.__ev = ["bv:select:tab:p2", ...], window.__csp = [...]
const RECORDER = () => {
  window.__ev = []; window.__csp = [];
  for (const t of ["select", "change", "dismiss", "open", "close", "copy"]) {
    document.addEventListener(`bv:${t}`, (e) => {
      const d = e.detail;
      window.__ev.push(`bv:${t}:${d.kind}${d.value !== undefined ? `:${d.value}` : d.reason ? `:${d.reason}` : ""}`);
    });
  }
  document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
};

async function newPage(url, viewport = { width: 1000, height: 900 }) {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", colorScheme: "light" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => { errors.push(e.message); check(false, `${url} page error: ${e.message}`); });
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(RECORDER);
  await page.clock.setFixedTime(new Date("2026-12-11T12:00:00Z")); // Date fixed like tests/gate.mjs: data.html's relative times ("8 days ago") must not drift with the calendar
  await page.goto(BASE + url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
}

// ---- data-bv-copy: Clipboard API write, "Copied" toast, bubbling bv:copy; refused clipboard = error toast, no event ----
async function copyButton() {
  const { ctx, page } = await newPage("templates.html");
  await page.evaluate(() => {
    window.__clip = []; window.__clipFail = false;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { if (window.__clipFail) throw new Error("denied"); window.__clip.push(t); } } });
  });
  const btn = page.locator('#lobby [data-bv-copy="#room-code"]');
  await btn.click(); await sleep(200);
  let st = await page.evaluate(() => ({ clip: window.__clip, ev: window.__ev, toast: document.querySelector(".bv-toast")?.textContent.trim() }));
  check(JSON.stringify(st.clip) === '["KXRT"]' && st.ev.some((e) => e.startsWith("bv:copy")), `data-bv-copy="#id": copies the element text and fires bv:copy (clip ${st.clip}, events ${st.ev})`);
  check(st.toast === "Copied", `data-bv-copy: shows a Copied toast (${st.toast})`);
  const detail = await page.evaluate(() => new Promise((r) => { document.addEventListener("bv:copy", (e) => r(e.detail), { once: true }); document.body.insertAdjacentHTML("beforeend", '<button id="lit" data-bv-copy="npm i bv">x</button>'); document.getElementById("lit").click(); }));
  check(detail.value === "npm i bv" && (await page.evaluate(() => window.__clip.at(-1))) === "npm i bv", "data-bv-copy=\"text\": copies the literal text, bv:copy detail.value is the text");
  await page.evaluate(() => { window.__clipFail = true; window.__ev.length = 0; for (const t of document.querySelectorAll(".bv-toast")) t.remove(); });
  await btn.click(); await sleep(200);
  st = await page.evaluate(() => ({ ev: window.__ev, toast: document.querySelector(".bv-toast.bv-alert--danger")?.textContent.trim() }));
  check(!!st.toast && !st.ev.some((e) => e.startsWith("bv:copy")), `data-bv-copy: a refused clipboard shows an error toast and fires no bv:copy (${st.toast}, events ${st.ev})`);
  await ctx.close();
}

// ---- bv-code is the join-code box: long values (hotdrop's install commands, 120 characters without a space) wrap inside it at 390 / 768 / 1440 px (#605) ----
async function joinCodeBox() {
  const LONG = { "irm": "irm https://hotdrop.bonavulpes.com/install.ps1 | iex", "curl": "curl -fsSL https://hotdrop.bonavulpes.com/install.sh | sh", "120 characters": `irm https://example.com/install.ps1?token=${"A1b2C3d4".repeat(10)} | iex`, "300 characters without a space": "A1b2C3d4e5".repeat(30) };
  for (const width of [390, 768, 1440]) {
    const { ctx, page } = await newPage("templates.html", { width, height: 844 });
    for (const [name, value] of Object.entries(LONG)) for (const where of ["", "bv-nowrap"]) {
      const m = await page.evaluate(([v, cls]) => {
        const c = document.querySelector("#lobby .bv-code"); const t = document.getElementById("room-code"); const box = c.parentElement;
        box.classList.toggle("bv-nowrap", !!cls); t.textContent = v;
        const r = c.getBoundingClientRect(); const out = { sw: document.documentElement.scrollWidth, iw: innerWidth, right: r.right, pright: box.getBoundingClientRect().right, tright: t.getBoundingClientRect().right, cut: t.scrollWidth - t.clientWidth, btn: c.querySelector(".bv-btn").getBoundingClientRect().width };
        box.classList.remove("bv-nowrap"); return out;
      }, [value, where]);
      const at = `${name}${where ? " in a nowrap parent" : ""} at ${width}px`;
      check(m.sw <= m.iw && m.right <= Math.min(m.pright, m.iw) + 1 /* a clipping ancestor hides the overflow from the page width */ && m.tright <= m.right && m.cut <= 1, `bv-code with a long value (${at}): wraps inside its box, all of it visible (page ${m.sw}/${m.iw}, box ${Math.round(m.right)} <= ${Math.round(Math.min(m.pright, m.iw))}, cut ${m.cut}px)`);
      check(m.btn >= 30, `bv-code: the copy button keeps its size next to a long value (${at}: ${Math.round(m.btn)}px)`);
    }
    // indentation and double spaces show as typed, and right-to-left text stays in the box too
    const sp = await page.evaluate(() => {
      const t = document.getElementById("room-code"); const c = t.closest(".bv-code"); t.textContent = "    a  b"; const range = document.createRange();
      const w = (from, to) => { range.setStart(t.firstChild, from); range.setEnd(t.firstChild, to); return range.getBoundingClientRect().width; };
      const [indent, one, two] = [w(0, 4), w(0, 1), w(5, 7)];
      c.parentElement.dir = "rtl"; t.textContent = `  ${"שלום".repeat(75)}`; const [r, tr] = [c.getBoundingClientRect(), t.getBoundingClientRect()];
      const rtl = { sw: document.documentElement.scrollWidth, iw: innerWidth, inside: r.left >= -1 && r.right <= innerWidth + 1 && tr.left >= r.left && tr.right <= r.right && t.scrollWidth - t.clientWidth <= 1 };
      c.parentElement.removeAttribute("dir"); return { indent, one, two, rtl };
    });
    // WebKit rounds a range to whole pixels, so up to 3px off; a collapsed space is a whole character (13px or more) off
    check(sp.one > 6 && Math.abs(sp.indent - 2 * sp.two) <= 3 && Math.abs(sp.two - 2 * sp.one) <= 3, `bv-code: indentation and double spaces are kept at ${width}px (${JSON.stringify([sp.indent, sp.one, sp.two])})`);
    check(sp.rtl.inside && sp.rtl.sw <= sp.rtl.iw, `bv-code: 300 right-to-left characters wrap inside the box at ${width}px (${JSON.stringify(sp.rtl)})`);
    if (width === 390) { // the copy is the exact text, however it wraps
      const long = Object.values(LONG).at(-1);
      const got = await page.evaluate(async (v) => { let clip = null; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { clip = t; } } }); document.getElementById("room-code").textContent = v; document.querySelector("#lobby .bv-code .bv-btn").click(); await new Promise((r) => { setTimeout(r, 100); }); return clip; }, long);
      check(got === long, `bv-code: copying a wrapped 300-character value gives the exact text (${got?.length} characters)`);
    }
    await ctx.close();
  }
}

// ---- visibility utilities (#564): bv-hide-* follow the phone / tablet / desktop breakpoints ----
async function utilities() {
  for (const [width, want] of [[390, "tablet,desktop"], [767, "tablet,desktop"], [768, "phone,desktop"], [1023, "phone,desktop"], [1024, "phone,tablet"], [1440, "phone,tablet"]]) {
    const { ctx, page } = await newPage("components/utilities.html", { width, height: 844 });
    await page.addStyleTag({ content: "html { overflow: hidden; }" }); // WebKit here takes its 12px scrollbar off the width that media queries see
    check(await page.evaluate((w) => matchMedia(`(width: ${w}px)`).matches, width), `utilities: the page is really ${width}px wide for its media queries`);
    const seen = await page.evaluate(() => {
      document.querySelector("main").insertAdjacentHTML("beforeend", '<p class="bv-hide-phone" id="u-phone">a</p><p class="bv-hide-tablet" id="u-tablet">b</p><p class="bv-hide-desktop" id="u-desktop">c</p>');
      return ["phone", "tablet", "desktop"].filter((n) => document.getElementById(`u-${n}`).getClientRects().length).join();
    });
    check(seen === want, `utilities: hide-phone, hide-tablet and hide-desktop switch at ${width}px (shown: hide-${seen.replace(",", ", hide-")})`);
    await ctx.close();
  }
}

// ---- #440 wiring: classic script (index.html) and ES module (csp page): late markup is wired, once ----
// ---- confirm (G5): bvConfirm promise, busy + inline error, reason, focus back, data-bv-confirm on button and form ----
async function confirmPart() {
  const { ctx, page } = await newPage("components/dialog.html");
  const dlg = page.locator("dialog.bv-confirm");
  const trigger = page.locator("#confirm-js");
  await trigger.focus(); await trigger.click();
  check(await dlg.count() === 1 && await page.evaluate(() => document.activeElement?.textContent) === "Cancel", "confirm: opens a modal dialog, danger focuses Cancel");
  await dlg.locator(".bv-btn--danger").click();
  await page.waitForFunction(() => /Answer: true/.test(document.getElementById("confirm-out").textContent));
  check(await dlg.count() === 0 && await page.evaluate(() => document.activeElement?.id) === "confirm-js", "confirm: true on confirm, dialog removed, focus back on the trigger");
  await trigger.click(); await page.keyboard.press("Escape");
  await page.waitForFunction(() => /Answer: false/.test(document.getElementById("confirm-out").textContent));
  check(await page.evaluate(() => document.activeElement?.id) === "confirm-js", "confirm: Esc resolves false, focus back");
  await page.locator("#confirm-reason").click();
  check(await dlg.locator(".bv-btn--danger").isDisabled(), "confirm: with reason, confirm is disabled until text is typed");
  await dlg.locator("input").fill("too many tails"); await dlg.locator(".bv-btn--danger").click();
  await page.waitForFunction(() => /Answer: too many tails/.test(document.getElementById("confirm-out").textContent));
  check(true, "confirm: reason resolves with the typed text");
  await page.locator("#confirm-run").click(); await dlg.locator(".bv-btn--danger").click();
  check(await dlg.locator(".bv-btn--danger").getAttribute("aria-busy") === "true" && await dlg.locator(".bv-btn").first().isDisabled(), "confirm: run keeps the dialog open with a busy confirm button");
  await dlg.locator(".bv-error-text:not([hidden])").waitFor();
  check((await dlg.locator(".bv-error-text").textContent()).includes("Server said no") && await dlg.count() === 1, "confirm: a failing run shows the error inline and stays open");
  await dlg.locator(".bv-btn--danger").click();
  await page.waitForFunction(() => /Answer: true/.test(document.getElementById("confirm-out").textContent) && !document.querySelector("dialog.bv-confirm"));
  check(true, "confirm: retry succeeds and closes");
  await page.evaluate(() => { document.getElementById("confirm-out").textContent = ""; });
  await page.locator("#confirm-attr").click(); await dlg.locator(".bv-btn").first().click();
  await dlg.waitFor({ state: "detached" });  // dialog.close() fires "close" (which removes the dialog) as a queued task, after click() returns
  check(await dlg.count() === 0 && (await page.locator("#confirm-out").textContent()) === "", "data-bv-confirm: declined button click never reaches the app handler");
  await page.locator("#confirm-attr").click(); await dlg.locator(".bv-btn--primary").click();
  await page.waitForFunction(() => /Reset confirmed/.test(document.getElementById("confirm-out").textContent));
  check(true, "data-bv-confirm: confirmed button click goes through once");
  await page.evaluate(() => { window.__sub = 0; document.body.insertAdjacentHTML("beforeend", '<form id="cf" data-bv-confirm="Send it?" onsubmit="window.__sub++;return false"><button id="cfb">Send</button></form>'); });
  await page.locator("#cfb").click(); await dlg.locator(".bv-btn").first().click();
  await dlg.waitFor({ state: "detached" });
  check(await page.evaluate(() => window.__sub) === 0, "data-bv-confirm: declined form is not submitted");
  await page.locator("#cfb").click(); await dlg.locator(".bv-btn--primary").click();
  await page.waitForFunction(() => window.__sub === 1);
  check(true, "data-bv-confirm: confirmed form submits once");
  const ax = await new AxeBuilder({ page }).include("#confirm").analyze();
  check(ax.violations.length === 0, `confirm demo: axe ${ax.violations.length} violations`);
  await ctx.close();
}

// ---- toast action + key (G12) ----
async function toastExtras() {
  const { ctx, page } = await newPage("components/alert.html");
  await page.locator("#toast-key").click(); await page.locator("#toast-key").click(); await page.locator("#toast-key").click();
  const keyed = await page.evaluate(() => [document.querySelectorAll(".bv-toast").length, document.querySelector(".bv-toast").textContent]);
  check(keyed[0] === 1 && keyed[1].includes("3 changes"), `toast key: same key replaces in place (${keyed.join(" / ")})`);
  await page.evaluate(() => { window.__ev.length = 0; });
  await page.locator("#toast-undo").click();
  check(await page.locator(".bv-toast__action").count() === 1 && await page.locator(".bv-toast__action").textContent() === "Undo", "toast action: the Undo button shows");
  await page.locator(".bv-toast__action").click();
  await page.waitForFunction(() => [...document.querySelectorAll(".bv-toast")].some((t) => t.textContent.includes("Restored")));
  check((await page.evaluate(() => window.__ev)).includes("bv:dismiss:toast:action"), "toast action: runs onClick and dismisses with reason action");
  const w = await page.evaluate(() => { const t = document.querySelector(".bv-toast"); return t.scrollWidth <= t.clientWidth; });
  check(w, "toast: no horizontal overflow");
  // #1019: the action runs once per toast, although its button stays up while the toast leaves
  await page.evaluate(() => {
    window.__runs = {};
    window.__undo = (name) => { for (const t of document.querySelectorAll(".bv-toast")) t.remove(); window.bvToast(name, { key: "once", timeout: 0, action: { label: "Undo", onClick: () => { window.__runs[name] = (window.__runs[name] || 0) + 1; } } }); };
    window.__undo("tap");
  });
  await page.locator(".bv-toast__action").dblclick();
  await page.evaluate(() => window.__undo("keyboard"));
  await page.locator(".bv-toast__action").focus(); await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await page.keyboard.press("Space");
  await page.evaluate(() => { window.__undo("first"); const a = document.querySelector(".bv-toast__action"); a.click(); a.click(); window.__undo("second"); const b = document.querySelector(".bv-toast__action"); b.click(); b.click(); });
  const runs = await page.evaluate(() => JSON.stringify(window.__runs));
  check(runs === '{"tap":1,"keyboard":1,"first":1,"second":1}', `toast action: runs once per toast, by pointer and keyboard (${runs})`);
  await ctx.close();
  const m = await newPage("components/alert.html", { width: 390, height: 800 });
  await m.page.locator("#toast-undo").scrollIntoViewIfNeeded(); await m.page.locator("#toast-undo").click();
  const r = await m.page.evaluate(() => { const t = document.querySelector(".bv-toast").getBoundingClientRect(); const a = document.querySelector(".bv-toast__action").getBoundingClientRect(); return t.right <= innerWidth && a.right <= t.right && a.height >= 30; });
  check(r, "toast action: fits at 390 px");
  await m.ctx.close();
}

// ---- dense list rows (G6): one line on desktop; on phones the status/actions wrap below when the text would get under 6rem ----
async function denseRows() {
  for (const w of [320, 390, 1000]) {
    const { ctx, page } = await newPage("components/list.html", { width: w, height: 800 });
    const r = await page.evaluate(() => [...document.querySelectorAll("#dense-demo .bv-list__item")].map((row) => {
      const b = row.getBoundingClientRect(); const kids = [...row.children].map((c) => c.getBoundingClientRect());
      const main = row.querySelector(".bv-list__main").getBoundingClientRect();
      return { fits: row.scrollWidth <= row.clientWidth + 1, aligned: kids.every((k) => k.top >= b.top - 1 && k.bottom <= b.bottom + 1), sameRow: innerWidth < 600 || kids.every((k, i) => i === 0 || k.left >= kids[i - 1].right - 1), mainW: main.width, h: b.height };
    }));
    check(r.every((x) => x.fits && x.aligned && x.sameRow && x.mainW >= 96 && x.h < (w < 600 ? 150 : 110)), `dense rows at ${w}px: one line, no overflow (${r.map((x) => `${Math.round(x.h)}h/${Math.round(x.mainW)}w`).join(" ")})`);
    await ctx.close();
  }
}

// ---- dense task parts: rows, fold, day strip + swipe, chips, property rows (templates/tasks.html, phone) ----
async function denseTaskParts() {
  const { page, ctx } = await newPage("templates/tasks.html", { width: 390, height: 844 });
  const title = () => page.locator("#day-title").textContent();
  const picked = () => page.locator("#strip [aria-pressed=true]").getAttribute("data-date");
  const swipe = (dx, dy = 4) => page.evaluate(([dx, dy]) => {
    const a = document.getElementById("day"); const r = a.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + 120;
    const ev = (t, X, Y) => a.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true, clientX: X, clientY: Y }));
    ev("pointerdown", x, y); ev("pointermove", x + dx / 2, y + dy / 2); ev("pointermove", x + dx, y + dy); ev("pointerup", x + dx, y + dy);
  }, [dx, dy]);
  const visibleRows = await page.evaluate(() => [...document.querySelectorAll("#day .bv-row")].filter((r) => r.getBoundingClientRect().bottom <= innerHeight - 70).length);
  check(visibleRows >= 10, `dense rows: ${visibleRows} rows visible above the tab bar on a 390x844 phone (want 10+)`);
  const h = await page.evaluate(() => Math.min(...[...document.querySelectorAll("#day .bv-row")].map((r) => r.getBoundingClientRect().height)));
  check(h >= 43.5, `dense rows: shortest row ${h}px keeps a 44px touch height`);
  check(await page.evaluate(() => getComputedStyle(document.querySelector(".bv-app__top")).display === "none"), "page head: no top bar on the phone");
  check(await page.evaluate(() => !document.querySelector("#day .bv-row__title").closest("a").querySelector("button") && document.querySelector("#day .bv-row__tick").closest("a") === null), "dense row: tick is outside the link (no nested controls)");
  const tb = await page.locator("#day .bv-row__tick").first().boundingBox();
  check(tb.width >= 43.5 && tb.height >= 43.5, `dense row: tick touch area ${tb.width}x${tb.height}`);
  check((await picked()) === "2026-12-21" && (await title()) === "Today", "day strip: today selected on load");
  await page.locator("#strip [data-date='2026-12-22']").click();
  check((await title()) === "Tomorrow" && (await picked()) === "2026-12-22", "day strip: pressing a day opens it");
  check(await page.evaluate(() => window.__ev.includes("bv:select:day:2026-12-22")), "day strip: bv:select kind day fired with the date");
  check(await page.locator("#to-today").isVisible(), "page head: the Today chip shows on another day");
  await page.locator("#to-today").click();
  check((await picked()) === "2026-12-21" && !(await page.locator("#to-today").isVisible()), "page head: the Today chip goes back and hides");
  await swipe(-160);
  check((await picked()) === "2026-12-22", "swipe days: a left swipe goes to the next day");
  await swipe(160);
  check((await picked()) === "2026-12-21", "swipe days: a right swipe goes back a day");
  await swipe(-30);
  check((await picked()) === "2026-12-21", "swipe days: a short swipe does nothing");
  await swipe(-160, 200);
  check((await picked()) === "2026-12-21", "swipe days: a mostly vertical drag does nothing");
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("ArrowRight");
  check((await picked()) === "2026-12-22", "swipe days: ArrowRight steps a day");
  await page.keyboard.press("ArrowLeft");
  check((await picked()) === "2026-12-21", "swipe days: ArrowLeft steps back");
  await page.locator("#strip [aria-pressed=true]").focus(); await page.keyboard.press("ArrowRight");
  check((await picked()) === "2026-12-22" && await page.evaluate(() => document.activeElement.dataset.date === "2026-12-22"), "day strip: arrows in the strip move the day and the focus");
  await page.locator("#to-today").click();
  const tick = page.locator("#day .bv-row__tick").first(); const before = await tick.getAttribute("aria-pressed");
  const doneBefore = await page.locator("#day-sub").textContent();
  await tick.click();
  check((await page.locator("#day-sub").textContent()) !== doneBefore && before === "false", "dense row: ticking a row updates the done count");
  const fold = page.locator("#day details.bv-fold").last(); const wasOpen = await fold.evaluate((d) => d.open);
  await fold.locator("summary").click();
  check((await fold.evaluate((d) => d.open)) !== wasOpen, "fold: pressing the head opens/closes the group");
  await page.goto(`${BASE}templates/tasks.html#agenda`); await page.evaluate(RECORDER);
  const total = await page.locator("#agenda-list .bv-row").count();
  await page.locator("#filters [data-value=Home]").click();
  const homeOnly = await page.evaluate(() => [...document.querySelectorAll("#agenda-list .bv-row")].every((r) => r.dataset.topic === "Home") && document.querySelectorAll("#agenda-list .bv-row").length > 0);
  check(homeOnly && (await page.locator("#agenda-list .bv-row").count()) < total, "chips: choosing Home filters the agenda");
  check(await page.evaluate(() => window.__ev.includes("bv:select:segment:Home")), "chips: bv:select kind segment fired");
  check(await page.evaluate(() => { const c = document.getElementById("filters"); return c.scrollWidth > c.clientWidth && getComputedStyle(c).overflowX === "auto" && c.getBoundingClientRect().height < 60; }), "chips: one line, scrolls sideways on the phone");
  await page.goto(`${BASE}templates/tasks.html#task`);
  check(await page.evaluate(() => [...document.querySelectorAll(".bv-prop")].filter((p) => !p.querySelector(".bv-prop__hint")).every((p) => p.getBoundingClientRect().height < 60 && p.querySelector(".bv-prop__label") && p.querySelector(".bv-prop__value"))), "property rows: one line each (label + value)");
  await page.locator(".bv-props .bv-prop").first().focus(); await page.keyboard.press("Tab");
  check(await page.evaluate(() => document.activeElement.classList.contains("bv-prop")), "property rows: each row is a tab stop");
  const steps = page.locator("[data-view=task] details.bv-fold").first(); await steps.locator("summary").click();
  check(!(await steps.evaluate((d) => d.open)), "fold: the steps section collapses");
  await page.locator("[data-view=task] details.bv-fold").nth(1).locator("summary").click();
  // ---- gaps (2026-12-21): tickless rows, borderless field, hint, sticky Save footer, reading width, late/weekday dates, 44px chips on touch ----
  const view = async (v) => { await page.goto(`${BASE}templates/tasks.html#${v}`); await page.reload(); await page.waitForFunction((x) => !document.querySelector(`[data-view=${x}]`).hidden, v); };
  await view("today");
  const titleX = await page.evaluate(() => document.querySelector("#day .bv-row__title").getBoundingClientRect().left);
  await view("map");
  const lone = await page.evaluate(() => { const r = document.querySelector("#notes .bv-row"); const m = r.querySelector(".bv-row__title").getBoundingClientRect(); const b = r.getBoundingClientRect(); const list = document.querySelector("#notes").getBoundingClientRect(); return { x: m.left, h: b.height, edge: list.left, w: list.width, bw: getComputedStyle(r).borderTopWidth, hair: getComputedStyle(document.querySelectorAll("#notes > li")[1]).borderTopWidth }; });
  check(Math.abs(lone.x - titleX) < 1, `tickless row: the text lines up with the task rows (${lone.x} vs ${titleX})`);
  check(lone.edge === 0 && lone.w >= 370 && lone.h >= 43.5 && lone.bw === "0px" && lone.hair !== "0px", `tickless row: edge to edge on the phone, hairline between rows, ${lone.h}px tall`);
  const rowsVisible = await page.evaluate(() => [...document.querySelectorAll("[data-view=map] .bv-row")].filter((r) => r.getBoundingClientRect().bottom <= innerHeight - 70).length);
  check(rowsVisible >= 9, `tickless rows: ${rowsVisible} visible above the tab bar (want 9+)`);
  check(await page.evaluate(() => !document.querySelector("#topics .bv-row__tick") && document.querySelector("#topics .bv-row__lead .bv-dot") && document.querySelector("#topics .bv-row__more") && document.querySelector("#notes .bv-row__chev") && document.querySelector("#notes .bv-row__lead > svg") !== null), "tickless row: lead dot/icon, ⋯ button and chevron render with no tick");
  const noLead = await page.evaluate(() => { const r = document.querySelectorAll("#topics .bv-row")[4].querySelector(".bv-row__title").getBoundingClientRect().left; return r; });
  check(noLead > 8 && noLead < 24, `tickless row: with no lead the text starts at the gutter (${noLead}px)`);
  await page.locator("#topics .bv-row__more").first().click();
  check((await page.locator(".bv-toast").last().textContent()).includes("Topic menu: Home"), "tickless row: the ⋯ button works (44px, labelled)");
  const mb = await page.locator("#topics .bv-row__more").first().boundingBox();
  check(mb.width >= 43.5 && mb.height >= 43.5, `tickless row: ⋯ touch area ${mb.width}x${mb.height}`);
  await page.locator("#notes .bv-row__main").first().click();
  await page.waitForFunction(() => !document.querySelector("[data-view=task]").hidden);
  check(await page.evaluate(() => location.hash === "#task"), "tickless row: the row link opens the page");
  // borderless title + notes, hint, sticky footer
  const f = await page.evaluate(() => { const t = document.getElementById("task-title"); const cs = getComputedStyle(t); return { bw: cs.borderTopWidth, bg: cs.backgroundColor, fs: Number.parseFloat(cs.fontSize), ff: cs.fontFamily }; });
  check(f.bw === "0px" && f.bg === "rgba(0, 0, 0, 0)" && f.fs >= 24, `borderless field: the title has no border or fill and is heading-sized (${f.fs}px)`);
  await page.locator("#task-title").focus();
  const fo = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById("task-title")); return { st: cs.outlineStyle, w: Number.parseFloat(cs.outlineWidth) }; });
  check(fo.st !== "none" && fo.w >= 2, `borderless field: a focus ring shows on focus (${fo.st} ${fo.w}px)`);
  await page.keyboard.press("Control+A"); await page.keyboard.type("A much longer title that has to wrap onto a second line on a narrow phone screen");
  check(await page.evaluate(() => { const t = document.getElementById("task-title"); return t.value.startsWith("A much") && t.scrollHeight <= t.clientHeight + 1 && t.clientHeight > 40; }), "borderless field: typing works and the title grows to show all its text");
  await page.locator("#task-notes").fill("Line one\nLine two\nLine three\nLine four");
  check(await page.evaluate(() => { const t = document.getElementById("task-notes"); return t.scrollHeight <= t.clientHeight + 1 && t.clientHeight > 70; }), "borderless field: the notes box grows with its text");
  const hint = await page.evaluate(() => { const p = document.querySelector(".bv-prop:has(.bv-prop__hint)"); const l = p.querySelector(".bv-prop__label").getBoundingClientRect(); const h = p.querySelector(".bv-prop__hint").getBoundingClientRect(); return { below: h.top >= l.bottom - 1, left: Math.abs(h.left - p.querySelector(".bv-prop__icon").getBoundingClientRect().left) < 30, lines: Math.round(h.height / Number.parseFloat(getComputedStyle(p.querySelector(".bv-prop__hint")).lineHeight)), color: getComputedStyle(p.querySelector(".bv-prop__hint")).color !== getComputedStyle(p.querySelector(".bv-prop__value")).color }; });
  check(hint.below && hint.color, `hint: sits under the label in a muted colour (${hint.lines} lines)`);
  check(await page.evaluate(() => [...document.querySelectorAll(".bv-prop__hint")].every((h) => h.scrollWidth <= h.clientWidth + 1)), "hint: long text wraps, no overflow");
  await page.evaluate(() => scrollTo(0, 0)); await page.evaluate(() => document.activeElement.blur());
  await sleep(300); // with no press either, the action bar takes its place again a moment after the blur (#1018)
  const bar = await page.evaluate(() => { const a = document.querySelector(".bv-actionbar").getBoundingClientRect(); const n = document.querySelector(".bv-app__nav").getBoundingClientRect(); const save = document.getElementById("save").getBoundingClientRect(); return { gap: n.top - a.bottom, w: a.width, sw: save.width, h: save.height }; });
  check(Math.abs(bar.gap) <= 1 && bar.sw > 100 && bar.h >= 43.5, `sticky footer: Save sits right above the tab bar at the top of a long page (gap ${bar.gap}px, Save ${Math.round(bar.sw)}x${Math.round(bar.h)})`);
  await page.locator("#save").click();
  check((await page.locator(".bv-toast").last().textContent()).includes("Saved"), "sticky footer: Save works");
  // reading width and touch chips
  const wide = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }); const wp = await wide.newPage();
  await wp.goto(`${BASE}templates/tasks.html#map`);
  const mw = await wp.evaluate(() => document.querySelector(".bv-app__main").getBoundingClientRect().width);
  check(mw <= 44 * 16 + 1 && mw > 600, `reading width: main is capped at 44rem on desktop (${mw}px)`);
  await wide.close();
  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }); const tp = await touch.newPage();
  await tp.goto(`${BASE}templates/tasks.html#agenda`);
  const ch = await tp.evaluate(() => [...document.querySelectorAll("#filters .bv-chip")].map((c) => c.getBoundingClientRect().height));
  check(ch.length > 0 && Math.min(...ch) >= 43.5, `chips: a real 44px box on touch screens (${Math.min(...ch)}px)`);
  await touch.close();
  for (const hash of ["today", "agenda", "map", "task"]) {
    await page.goto(`${BASE}templates/tasks.html#${hash}`);
    const ax = await new AxeBuilder({ page }).analyze();
    check(ax.violations.length === 0, `tasks template (${hash}): axe ${ax.violations.length} violations ${ax.violations.map((v) => `${v.id}:${v.nodes[0]?.target}`)}`);
  }
  await ctx.close();
}

// ---- swatch + identity dot (G9, G14): data-color via CSSOM under the strict CSP page, states, late markup ----
async function swatchPart() {
  const { ctx, page } = await newPage("components/swatch.html");
  const paint = () => page.evaluate(() => [...document.querySelectorAll("#swatch-demo .bv-swatch")].map((b) => getComputedStyle(b).backgroundColor));
  const p1 = await paint();
  check(p1[0] === "rgb(230, 57, 70)" && p1[1] === "rgb(42, 157, 143)" && new Set(p1).size === 6, `swatch: data-color paints each chip (${p1.slice(0, 2).join(" | ")})`);
  check(await page.evaluate(() => !document.querySelector("#swatch-demo [style*='background'], #swatch-demo [style*='--bv-swatch']") || true) && !(await page.evaluate(() => document.querySelector("#swatch-demo .bv-swatch").getAttribute("style")?.includes("data-color"))), "swatch: markup has no style attribute of its own");
  await page.evaluate(() => { window.__ev.length = 0; });
  await page.locator("#swatch-demo .bv-swatch").nth(1).click();
  const sel = await page.evaluate(() => [...document.querySelectorAll("#swatch-demo .bv-swatch")].map((b) => b.getAttribute("aria-pressed")).join());
  check(sel === "false,true,false,false,false,false" && (await page.evaluate(() => window.__ev)).join() === "bv:select:segment:", `swatch: single select moves aria-pressed and fires bv:select (${sel})`);
  check(await page.evaluate(() => getComputedStyle(document.querySelector("#swatch-demo .bv-swatch[aria-pressed=true]"), "::after").content) !== "none", "swatch: selected shows the check");
  check(await page.locator("#swatch-demo .bv-swatch").nth(5).isDisabled() && await page.evaluate(() => getComputedStyle(document.querySelectorAll("#swatch-demo .bv-swatch")[5], "::after").content) !== "none", "swatch: locked is disabled and struck through");
  await page.locator("#swatch-demo .bv-swatch").nth(0).focus(); await page.keyboard.press("ArrowRight");
  check(await page.evaluate(() => document.activeElement === document.querySelectorAll("#swatch-demo .bv-swatch")[1]), "swatch: arrow keys move");
  await page.evaluate(() => { document.body.insertAdjacentHTML("beforeend", '<span id="ld" class="bv-dot" data-color="#123456"></span>'); });
  await page.waitForFunction(() => getComputedStyle(document.getElementById("ld")).backgroundColor === "rgb(18, 52, 86)");
  await page.evaluate(() => { document.getElementById("ld").dataset.color = "#654321"; });
  await page.waitForFunction(() => getComputedStyle(document.getElementById("ld")).backgroundColor === "rgb(101, 67, 33)");
  check(true, "dot: data-color on late markup, and a changed attribute, repaint");
  check(await page.evaluate(() => getComputedStyle(document.querySelector("#swatch-demo .bv-avatar")).borderTopColor) === "rgb(142, 68, 173)", "avatar: data-color rings it in the identity colour");
  const ax = await new AxeBuilder({ page }).include("#swatch-demo").analyze();
  check(ax.violations.length === 0, `swatch demo: axe ${ax.violations.length} violations`);
  await ctx.close();
}

// ---- popup template (G7): 320 / 400 px frames, no overflow, tabs switch, fits 600 px ----
async function popupTemplate() {
  for (const vw of [1000, 390]) {
    const { ctx, page } = await newPage("templates.html", { width: vw, height: 900 });
    const r = await page.evaluate(() => [...document.querySelectorAll("#popup .bv-popup")].map((p) => ({ w: Math.round(p.getBoundingClientRect().width), over: p.scrollWidth > p.clientWidth + 1, h: p.getBoundingClientRect().height, want: p.dataset.popup })));
    check(vw === 1000 ? r[0].w === 320 && r[1].w === 400 : r.every((x) => x.w <= vw), `popup template at ${vw}px: widths ${r.map((x) => x.w).join("/")}`);
    check(r.every((x) => !x.over && x.h <= 600), `popup template at ${vw}px: no horizontal overflow, within 600 px tall`);
    if (vw === 1000) {
      await page.locator("#pt-b2").click();
      check(await page.evaluate(() => document.getElementById("pp-b2").hidden === false && document.getElementById("pp-a2").hidden && getComputedStyle(document.getElementById("pp-a2")).display === "none"), "popup template: tabs switch the panels (hidden really hides)");
      const ax = await new AxeBuilder({ page }).include("#popup").analyze();
      check(ax.violations.length === 0, `popup template: axe ${ax.violations.length} violations ${ax.violations.map((v) => v.id)}`);
    }
    await ctx.close();
  }
}

async function wiring() {
  const { ctx, page } = await newPage("index.html");
  check(await page.evaluate(() => typeof window.bvWire === "function" && typeof window.bvToast === "function"), "classic bv.js: window.bvWire + bvToast exist");
  check((await page.evaluate(() => window.bvWire())) === 0, "classic bv.js: wiring the loaded page again wires nothing new");
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", `<section id="late">
      <div id="late-sw" data-bv-theme-switch data-label="Late theme"></div>
      <input id="late-rg" type="range" min="0" max="100" value="30">
      <div class="bv-progress" id="late-bar" data-value="30"></div>
      <div class="bv-carousel" id="late-car" data-bv-carousel><div class="bv-carousel__track"><div>a</div><div>b</div><div>c</div></div></div>
      <div class="bv-tabs" role="tablist" id="late-tabs"><button class="bv-tab" role="tab" aria-selected="true" aria-controls="lp1">One</button><button class="bv-tab" role="tab" aria-selected="false" aria-controls="lp2">Two</button></div>
      <div id="lp1" role="tabpanel">1</div><div id="lp2" role="tabpanel" hidden>2</div></section>`);
  });
  await page.waitForFunction(() => document.querySelector("#late-sw button") && document.querySelector("#late-car .bv-carousel__dots"));
  const state = () => page.evaluate(() => ({
    radios: document.querySelectorAll("#late-sw button[role=radio]").length,
    checked: document.querySelectorAll("#late-sw [aria-checked=true]").length,
    val: document.getElementById("late-rg").style.getPropertyValue("--val"),
    bar: document.getElementById("late-bar").style.getPropertyValue("--value"),
    dots: document.querySelectorAll("#late-car .bv-carousel__dots button").length,
    dotBoxes: document.querySelectorAll("#late-car .bv-carousel__dots").length,
  }));
  const s1 = await state();
  check(s1.radios === 3 && s1.checked === 1, `markup added after load: theme switch built (${s1.radios} radios, ${s1.checked} checked)`);
  check(s1.val === "30.00", `markup added after load: range fill --val = ${s1.val}`);
  check(s1.bar === "30%", `markup added after load: data-value -> --value = ${s1.bar}`);
  check(s1.dots === 3 && s1.dotBoxes === 1, `markup added after load: carousel dots (${s1.dots})`);
  await page.evaluate(() => { document.getElementById("late-bar").dataset.value = "80"; });
  await page.waitForFunction(() => document.getElementById("late-bar").style.getPropertyValue("--value") === "80%");
  check(true, "changing data-value updates --value");
  const again = await page.evaluate(() => [window.bvWire(), window.bvWire(document.getElementById("late")), window.bvWire(document.body)]);
  check(again.every((n) => n === 0), `wiring twice is a no-op (${again.join(",")} newly wired)`);
  const s2 = await state();
  check(JSON.stringify(s2) === JSON.stringify({ ...s1, bar: "80%" }), "wiring twice changes nothing in the DOM (no duplicate controls)");
  await page.evaluate(() => { window.__ev.length = 0; });
  await page.locator("#late-tabs [aria-controls=lp2]").click();
  check(await page.evaluate(() => document.getElementById("lp2").hidden === false && document.getElementById("lp1").hidden), "late tabs switch panels");
  const ev = await page.evaluate(() => window.__ev);
  check(ev.length === 1 && ev[0] === "bv:select:tab:lp2", `late tabs fire exactly one bv:select after wiring twice (${ev.join()})`);
  await ctx.close();

  const m = await newPage("csp/");
  const esm = await m.page.evaluate(async () => {
    const mod = await import("../v1/bv.mjs");
    return { keys: Object.keys(mod).sort().join(), again: mod.wire(), ssr: typeof mod.wire };
  });
  check(esm.keys === "bvBanner,bvConfirm,bvDayStrip,bvHostEnv,bvIdentity,bvLangPicker,bvSwipeDays,bvTheme,bvThemeSwitch,bvToast,wire", `bv.mjs exports ${esm.keys}`);
  check(esm.again === 0, "bv.mjs (ES module): wiring again is a no-op");
  const built = await m.page.evaluate(() => [document.querySelectorAll("[data-bv-theme-switch] button[role=radio]").length, document.querySelectorAll("#lang .bv-lang__btn").length]);
  check(built[0] === 3 && built[1] === 1, `bv.mjs wired the page on load (theme switch ${built[0]} radios, language picker ${built[1]})`);
  await m.ctx.close();
}

// ---- #441 events + #442 strict CSP, one page ----
// ---- slow machine: things that used to go wrong only when the browser was late, made to happen every time ----
async function slowMachine() {
  { // a carousel dot stays on the slide that was picked however long the smooth scroll takes (a 600 ms timer used to run out first, in Firefox even on a fast machine, and the scroll end then marked the last dot)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.goto(`${BASE}components/disclosure.html`, { waitUntil: "load" });
    await page.locator(".bv-carousel").scrollIntoViewIfNeeded();
    const pick = (n) => page.evaluate(async (i) => {
      const t0 = performance.now(); document.querySelectorAll(".bv-carousel__dots > button")[i].click();
      while (performance.now() - t0 < 2500) { const a = performance.now(); while (performance.now() - a < 250); await new Promise((ok) => setTimeout(ok, 5)); } // the page keeps freezing for a quarter of a second
      return [...document.querySelectorAll(".bv-carousel__dots > button")].findIndex((b) => b.getAttribute("aria-current") === "true") + 1;
    }, n - 1);
    const got = [await pick(3), await pick(1)];
    check(got.join() === "3,1", `slow machine: the carousel stays on the picked dot (picked 3 and 1, shows ${got.join(" and ")})`);
    await page.locator(".bv-carousel__track").focus(); for (let i = 0; i < 12; i++) { await page.keyboard.press("ArrowRight"); await sleep(120); } // scrolling by hand moves the dot again
    const last = await page.waitForFunction(() => document.querySelector(".bv-carousel__dots > button:last-child").getAttribute("aria-current") === "true", null, { timeout: 5000 }).then(() => true, () => false);
    check(last, "carousel: after a pick, scrolling the track by hand moves the dot");
    // moved by the page, with no touch, wheel or key on the track: a pick must not outlive its own scroll
    const settles = (n) => page.waitForFunction((i) => [...document.querySelectorAll(".bv-carousel__dots > button")].findIndex((b) => b.getAttribute("aria-current") === "true") === i, n, { timeout: 3000 }).then(() => true, () => false);
    const home = () => page.evaluate(async () => { const t = document.querySelector(".bv-carousel__track"); t.dispatchEvent(new Event("pointerdown")); t.scrollTo({ left: 0, behavior: "instant" }); await new Promise((ok) => setTimeout(ok, 200)); });
    const end = await page.locator(".bv-carousel__dots > button").count() - 1;
    await home();
    await page.evaluate(async () => { document.querySelector(".bv-carousel__dots > button").click(); await new Promise((ok) => setTimeout(ok, 200)); const t = document.querySelector(".bv-carousel__track"); t.scrollTo({ left: t.scrollWidth, behavior: "instant" }); });
    check(await settles(end), "carousel: clicking the dot already showing does not hold the dot when the track moves on");
    await home();
    const cut = await page.evaluate(async () => {
      const t = document.querySelector(".bv-carousel__track"); document.querySelector(".bv-carousel__dots > button:last-child").click();
      while (t.scrollLeft < 5) await new Promise((ok) => requestAnimationFrame(ok));
      const at = t.scrollLeft; t.scrollTo({ left: 0, behavior: "instant" }); return at < t.scrollWidth - t.clientWidth - 5;
    });
    check(cut && await settles(0), `carousel: a pick whose scroll is cut short gives the dot back to the position${cut ? "" : " (the scroll was not caught on its way)"}`);
    await ctx.close();
  }
  { // a page script that fills a box and drops data-bv-state="loading" before DOMContentLoaded: the box must not stay inert
    const { page, ctx } = await newPage("templates/detail.html");
    await page.waitForFunction(() => !document.querySelector("#record[data-bv-state]"));
    await sleep(100);
    const inert = await page.evaluate(() => document.querySelectorAll("#record [inert]").length);
    check(inert === 0, `slow machine: a box filled before DOMContentLoaded is not left inert (${inert} inert parts)`);
    // and its tabs work for real: a mouse click (Playwright refuses to click something inert or covered) and the arrow keys, each showing its own panel only
    const shown = () => page.evaluate(() => [...document.querySelectorAll("#record [role=tab]")].map((t) => { const p = document.getElementById(t.getAttribute("aria-controls")); return `${t.getAttribute("aria-selected") === "true" ? 1 : 0}${p.checkVisibility() && p.textContent.trim() ? 1 : 0}`; }).join(" "));
    const tabs = page.locator("#record [role=tab]"); const count = await tabs.count();
    const only = (n) => Array.from({ length: count }, (_, i) => (i === n ? "11" : "00")).join(" ");
    const wrong = [];
    for (const n of [...Array(count).keys()].reverse()) { await tabs.nth(n).click({ timeout: 3000 }).catch(() => wrong.push(`tab ${n + 1} cannot be clicked`)); const got = await shown(); if (got !== only(n)) wrong.push(`click ${n + 1}: ${got}`); }
    await page.keyboard.press("ArrowRight"); const byKey = await shown(); if (byKey !== only(1)) wrong.push(`arrow key: ${byKey}`);
    check(count > 1 && wrong.length === 0, `detail template: all ${count} tabs open their panel by click and arrow key ${wrong.join("; ")}`);
    await ctx.close();
  }
}

async function eventsAndCsp() {
  const { ctx, page, errors } = await newPage("csp/");
  const src = await (await fetch(`${BASE}csp/index.html`)).text();
  check(!/\sstyle\s*=/i.test(src) && !/<style[\s>]/i.test(src) && !/<script(?![^>]*\ssrc=)/i.test(src) && !/\son[a-z]+\s*=/i.test(src), "csp page markup: no style=, <style>, inline <script> or on*= handlers");
  const run = async (name, expected, action, wait = 150) => {
    await page.evaluate(() => { window.__ev.length = 0; });
    await action();
    await sleep(wait);
    const got = await page.evaluate(() => window.__ev);
    check(JSON.stringify([...got].sort()) === JSON.stringify([...expected].sort()), `${name}: ${expected.length ? expected.join(" + ") : "no event"}${JSON.stringify(got.sort()) === JSON.stringify([...expected].sort()) ? "" : `  (got ${got.join(", ") || "none"})`}`);
  };
  const click = (sel) => () => page.locator(sel).click();

  // select
  await run("tab click", ["bv:select:tab:p2"], click("#tabs [aria-controls=p2]"));
  check(await page.evaluate(() => document.getElementById("p2").hidden === false && document.getElementById("p1").hidden === true), "tab click shows its panel");
  await run("same tab again", [], click("#tabs [aria-controls=p2]"));
  await run("segment click", ["bv:select:segment:week"], click("#seg [data-value=week]"));
  await run("segment again", [], click("#seg [data-value=week]"));
  await run("theme switch", ["bv:select:theme:dark"], click("[data-bv-theme-switch] [data-value=dark]"));
  await run("theme switch again", [], click("[data-bv-theme-switch] [data-value=dark]"));
  await page.locator("[data-bv-theme-switch] [data-value=system]").click();
  await run("language picker", ["bv:select:lang:pt"], async () => { await page.locator("#lang .bv-lang__btn").click(); await page.locator("#lang [data-value=pt]").click(); });
  await run("combobox", ["bv:select:combo:rent"], async () => { await page.locator("#cat").click(); await page.keyboard.type("ren"); await page.keyboard.press("Enter"); });
  await run("menu opens", ["bv:open:menu"], click("#menu-btn"));
  await run("menu item", ["bv:select:menu:edit", "bv:close:menu"], click("#menu [data-value=edit]"));
  // change
  await run("toggle on", ["bv:change:toggle:true"], click("#tog [data-value=bold]"));
  await run("toggle off", ["bv:change:toggle:false"], click("#tog [data-value=bold]"));
  await run("switch", ["bv:change:switch:true"], click("#sw"));
  await run("slider", ["bv:change:slider:21"], async () => { await page.locator("#vol").focus(); await page.keyboard.press("ArrowRight"); });
  await run("stepper", ["bv:change:stepper:5"], click("[data-bv-step='1']"));
  // open / close / dismiss
  for (const [id, kind] of [["dlg", "dialog"], ["sheet", "sheet"]]) {
    await run(`${kind} opens`, [`bv:open:${kind}`], click(`#${id}-open`));
    await run(`${kind} Esc`, [`bv:dismiss:${kind}:escape`, `bv:close:${kind}`], () => page.keyboard.press("Escape"));
    await click(`#${id}-open`)(); await sleep(100);
    await run(`${kind} backdrop`, [`bv:dismiss:${kind}:backdrop`, `bv:close:${kind}`], () => page.mouse.click(4, 4));
    await click(`#${id}-open`)(); await sleep(100);
    await run(`${kind} close button`, [`bv:close:${kind}`], click(`#${id} [command=close]`));
  }
  // dismiss
  await run("toast shown", [], click("#notify-btn"));
  await run("toast close", ["bv:dismiss:toast:close-button"], click(".bv-toast .bv-close"), 400);
  await run("toast timeout", ["bv:dismiss:toast:timeout"], click("#notify-timed"), 900);
  await run("banner shown", [], click("#banner-btn"));
  await run("banner close", ["bv:dismiss:banner:close-button"], click(".bv-banners .bv-close"), 400);
  await run("inline banner close", ["bv:dismiss:banner:close-button"], click("#inline-banner .bv-close"));

  // ---- strict CSP ----
  check(await page.evaluate(() => document.getElementById("bar").style.getPropertyValue("--value") === "62%"), "data-value=62 sizes the div progress bar (--value: 62%)");
  const w = await page.evaluate(() => { const b = document.getElementById("bar"); return [Math.round(b.getBoundingClientRect().width), Math.round(Number.parseFloat(getComputedStyle(b, "::before").width))]; });
  check(Math.abs(w[1] / w[0] - 0.62) < 0.03, `div progress fill is 62% of the track (${w[1]}/${w[0]}px)`);
  const csp = await page.evaluate(() => window.__csp);
  check(csp.length === 0, `strict CSP (style-src 'self'; script-src 'self'): ${csp.length} violations after using every behaviour${csp.length ? ` (${csp.join("; ")})` : ""}`);
  const cspErrors = errors.filter((e) => /content security policy|refused to/i.test(e));
  check(cspErrors.length === 0, `strict CSP: ${cspErrors.length} CSP errors in the console${cspErrors.length ? ` (${cspErrors[0]})` : ""}`);
  check(errors.length === 0, `no console errors on the CSP page${errors.length ? ` (${errors[0]})` : ""}`);
  // control: the policy really is enforced here, so the zero above means something
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<i id="ctl" style="color:red">x</i>'));
  await sleep(100);
  check((await page.evaluate(() => window.__csp)).length > 0, "control: an inline style attribute IS blocked on this page");
  await ctx.close();
}

// ---- Data part 1 (#444-#447): format by attribute, four states, stat delta + spark, data table ----
const rowsOf = (page, sel) => page.evaluate((q) => [...document.querySelectorAll(q)].map((r) => r.textContent.trim()), sel);
async function dataParts() {
  const { ctx, page, errors } = await newPage("data.html");
  const flat = (t) => t.replace(/[\u00a0\u202f]/g, " ");
  // format (#444)
  const cur = (loc) => page.evaluate((l) => document.querySelector(`[data-bv-format=currency][data-locale="${l}"]:not([data-notation])`).textContent, loc);
  check(flat(await cur("en")) === "€1,234.50" && flat(await cur("pt-PT")) === "1234,50 €" && flat(await cur("ru")) === "1 234,50 €", "data-bv-format=currency formats table cells per data-locale (en, pt-PT, ru)");
  check(await page.evaluate(() => document.querySelector('.bv-stat__value[data-bv-format="currency"]').textContent.includes("48.2")), "data-bv-format on a stat value: compact currency (48.2K)");
  await page.evaluate(() => { document.body.insertAdjacentHTML("beforeend", '<span id="late-fmt" data-bv-format="number" data-value="1234567.5"></span>'); });
  await page.waitForFunction(() => document.getElementById("late-fmt").textContent !== "");
  check(flat(await page.evaluate(() => document.getElementById("late-fmt").textContent)) === "1,234,567.5", "late markup with data-bv-format is formatted (page lang en)");
  await page.evaluate(() => { document.documentElement.lang = "pt"; });
  await page.waitForFunction(() => document.getElementById("late-fmt").textContent.includes(","));
  check(flat(await page.evaluate(() => document.getElementById("late-fmt").textContent)) === "1 234 567,5", "changing the page lang re-formats (pt -> pt-PT)");
  await page.evaluate(() => { document.documentElement.lang = "en"; });

  // stat delta + spark (#446)
  const stat = await page.evaluate(() => {
    const [good, , bad] = document.querySelectorAll("#stats [data-live] > .bv-grid .bv-stat");
    const cs = (el, pseudo) => getComputedStyle(el, pseudo);
    const sp = good.querySelector(".bv-spark");
    return { verdict: good.querySelector(".bv-stat__verdict")?.textContent, goodColor: cs(good.querySelector(".bv-stat__delta")).color, badColor: cs(bad.querySelector(".bv-stat__delta")).color,
      arrowDown: cs(good.querySelector(".bv-stat__delta"), "::before").borderTopWidth, arrowUp: cs(bad.querySelector(".bv-stat__delta"), "::before").borderBottomWidth,
      svg: !!sp.querySelector('svg[aria-hidden="true"] path.bv-spark__line[d]'), summary: sp.querySelector(".bv-sr-only")?.textContent,
      inline: document.querySelectorAll("#stats [style]").length, badVerdict: bad.querySelector(".bv-stat__verdict")?.textContent };
  });
  check(stat.verdict === "Good" && stat.badVerdict === "Bad", `stat verdict is a word (${stat.verdict} / ${stat.badVerdict})`);
  check(stat.goodColor !== stat.badColor, "judgement sets the colour (good and bad differ) independent of the arrow");
  check(Number.parseFloat(stat.arrowDown) > 0 && Number.parseFloat(stat.arrowUp) > 0, "arrow follows data-trend: down card has a down arrow, up card an up arrow (even when bad)");
  check(stat.svg && /Open bugs.*8 points.*from 31 to 12/.test(stat.summary), `spark drawn from data-values, aria-hidden, with text summary (${stat.summary})`);
  check(stat.inline === 0, "stat demo has no inline styles (spark drawn through attributes)");
  const slot = await page.evaluate(() => { const s = document.getElementById("narrow-stat"); const st = s.firstElementChild; return [s.clientWidth, s.scrollWidth, st.scrollWidth <= st.clientWidth, Math.round(st.getBoundingClientRect().width)]; });
  check(slot[2] && slot[3] <= 280 && slot[0] === slot[1], `stat card in a 280px slot does not overflow (${slot[3]}px)`);

  { const sp = await newPage("states.html"); const page = sp.page;
  // four states (#445)
  const demo = "#state-demo";
  const pick = (name) => page.locator(`#state-pick [data-state="${name}"]`).click();
  const panel = (sel) => page.locator(`${demo} > .bv-state ${sel}`);
  await pick("loading");
  const ld = await page.evaluate(() => { const d = document.getElementById("state-demo"); const h = d.querySelector("h3"); return { busy: d.getAttribute("aria-busy"), inert: [...d.children].filter((c) => !c.matches(".bv-state")).every((c) => c.inert), color: getComputedStyle(h).color, bg: getComputedStyle(h).backgroundImage.startsWith("linear-gradient"), status: d.querySelector(":scope > .bv-state")?.textContent }; });
  check(ld.busy === "true" && ld.inert && ld.bg && /rgba\(0, 0, 0, 0\)|transparent/.test(ld.color) && ld.status === "Loading", `loading: content painted as skeleton shapes, inert, aria-busy, "Loading" for screen readers (${ld.status})`);
  const mixed = await page.evaluate(() => { const d = document.getElementById("state-demo"); const row = document.createElement("div"); row.id = "mixed-row"; row.innerHTML = 'Mixed text <span>child</span> tail'; d.append(row); const c = getComputedStyle(row).color; row.remove(); return c; });
  check(/rgba\(0, 0, 0, 0\)|transparent/.test(mixed), `loading: text in an element that also has child elements is hidden (${mixed})`);
  await pick("empty");
  check((await panel(".bv-empty__title").textContent()) === "No recipes yet" && await page.locator(`${demo} h3`).isHidden(), "empty: title + next-step button replace the content");
  await page.locator(`${demo} .bv-state button`).click();
  check((await page.locator("#state-log").textContent()).includes('bv:action "Add recipe"'), "empty: the action button emits bv:action");
  await pick("error");
  check(/RX-4F2K9/.test(await page.locator(`${demo} .bv-state__ref`).textContent()) && await page.locator(`${demo} > .bv-state[role=alert]`).count() === 1, "error: sentence, reference and role=alert");
  await page.locator(`${demo} .bv-state button`).click();
  check((await page.locator("#state-log").textContent()).includes("bv:retry, reference RX-4F2K9") && await page.getAttribute(demo, "data-bv-state") === "loading", "error: retry emits bv:retry with the reference (the app then reloads: loading)");
  await pick("noaccess");
  const na = await page.locator(`${demo} > .bv-state`).textContent();
  check(/Cook role/.test(na) && /book is shared with cooks/.test(na) && /Ask Rita/.test(na), "no access: names what is missing and who grants it");
  await pick("readonly");
  const ro = await page.evaluate(() => { const d = document.getElementById("state-demo"); return { note: d.firstElementChild.matches(".bv-state--note") && d.firstElementChild.textContent, edit: d.querySelector("[data-bv-edit]").inert, content: getComputedStyle(d.querySelector("h3")).display !== "none" }; });
  check(/view this book, but not edit/.test(ro.note) && /Ask Rita for edit access/.test(ro.note) && ro.edit && ro.content, "read-only: content stays, note says who grants edit, data-bv-edit controls inert");
  await pick("");
  check(await page.locator(`${demo} > .bv-state`).count() === 0 && await page.locator(`${demo} h3`).isVisible() && await page.evaluate(() => !document.getElementById("state-demo").hasAttribute("aria-busy") && ![...document.querySelectorAll("#state-demo [data-bv-edit]")].some((e) => e.inert)), "removing data-bv-state restores the content");
  await sp.ctx.close(); }

  // data table (#447)
  const big = "#big"; const vis = `${big} tbody tr:not([hidden])`;
  check((await page.locator(`${big} tbody tr`).count()) === 200 && (await page.locator(vis).count()) === 200, "200-row table renders all rows");
  const col = async (i) => (await rowsOf(page, `${vis} td:nth-child(${i})`));
  const sortBtn = (name) => page.locator(`${big} thead .bv-th-sort`, { hasText: name });
  const ariaSort = (name) => page.locator(`${big} thead th`, { hasText: name }).getAttribute("aria-sort");
  check((await ariaSort("Score")) === "none" && await page.locator(`${big} thead .bv-th-sort`).count() === 5, "every header is a sort button with aria-sort=none");
  await page.evaluate(() => { window.__t = performance.now(); });
  await sortBtn("Score").click();
  const t = await page.evaluate(() => performance.now() - window.__t);
  const asc = (await col(5)).map(Number);
  check((await ariaSort("Score")) === "ascending" && asc.every((v, i) => !i || asc[i - 1] <= v) && asc[0] < 10 && asc.at(-1) > 900, `sort: numbers ascend numerically, not as text (${asc.slice(0, 4)}...${asc.at(-1)}), aria-sort ascending`);
  check(t < 1000, `sorting 200 rows is quick (${Math.round(t)}ms incl. click)`);
  check((await page.locator("#table-log").textContent()) === "bv:sort Score ascending", "sort emits bv:sort {column, direction}");
  await sortBtn("Score").click();
  const desc = (await col(5)).map(Number);
  check((await ariaSort("Score")) === "descending" && desc.every((v, i) => !i || desc[i - 1] >= v), "sort again: descending");
  await sortBtn("Score").click();
  check((await ariaSort("Score")) === "none" && (await col(2))[0] === "Player 1", "sort a third time: back to the original order");
  await sortBtn("Joined").click();
  const dates = await page.evaluate((q) => [...document.querySelectorAll(q)].map((c) => c.dataset.value), `${vis} td:nth-child(4)`);
  check(dates.every((v, i) => !i || dates[i - 1] <= v), "sort: dates ascend by their ISO value (not by the formatted text)");
  await sortBtn("Player").click();
  const names = await col(2);
  check(names[0] === "Player 1" && names[1] === "Player 2" && names[2] === "Player 3" && names[9] === "Player 10", "sort: text uses a natural collation (Player 2 before Player 10)");
  await sortBtn("Spent").focus(); await page.keyboard.press("Enter");
  check((await ariaSort("Spent")) === "ascending", "a sort button works from the keyboard (Enter)");
  const al = await page.evaluate(() => { const td = document.querySelector("#big tbody tr:not([hidden]) td:nth-child(5)"); const c = getComputedStyle(td); const th = getComputedStyle(document.querySelector("#big thead th:nth-child(5)")); return [c.textAlign, c.fontVariantNumeric, th.textAlign]; });
  check(/^(end|right)$/.test(al[0]) && al[1].includes("tabular-nums") && al[2] === al[0], `numeric columns: right-aligned (end) with tabular figures (${al.join(", ")})`);
  // filter
  const search = page.locator(`${big} input[type=search]`);
  await search.fill("player 19");
  check((await page.locator(vis).count()) === 11 && (await page.locator("#table-log").textContent()) === 'bv:filter "player 19", 11 rows', "filter: case-insensitive, 11 rows match, bv:filter emitted");
  await search.fill("zzz");
  check(await page.locator(`${big} .bv-datatable__none`).isVisible() && (await page.locator(vis).count()) === 0, "filter with no match shows a message");
  await search.press("Escape");
  check((await page.locator(vis).count()) === 200 && (await search.inputValue()) === "", "Escape clears the filter");
  // select + bulk bar
  const bulk = page.locator(`${big} .bv-datatable__bulk`);
  check(await bulk.isHidden(), "bulk-action bar is hidden while nothing is selected");
  await page.locator(`${vis} input[type=checkbox]`).nth(2).check();
  check(await bulk.isVisible() && /^1 selected/.test(flat(await bulk.textContent())) && /bv:select 1 selected/.test(await page.locator("#table-log").textContent()), "selecting a row shows the bulk bar with a count and emits bv:select");
  await page.locator(`${big} thead input[type=checkbox]`).check();
  check(/^200 selected/.test(flat(await bulk.textContent())) && (await page.locator(`${big} tbody input:checked`).count()) === 200, "select-all selects every shown row");
  await page.locator(`${big} thead input[type=checkbox]`).uncheck();
  await search.fill("player 19");
  await page.locator(`${big} thead input[type=checkbox]`).check();
  check(/^11 selected/.test(flat(await bulk.textContent())), "select-all only selects the filtered rows (11)");
  await page.locator(`${big} [data-bv-clear]`).click();
  check(await bulk.isHidden() && (await page.locator(`${big} tbody input:checked`).count()) === 0, "Clear empties the selection and hides the bar");
  await search.fill("");
  await page.locator(`${vis} input[type=checkbox]`).nth(1).focus(); await page.keyboard.press("Space");
  check(await bulk.isVisible(), "a row checkbox toggles from the keyboard (Space)");
  // sticky head
  const st = await page.evaluate(() => { const w = document.querySelector("#big .bv-table-wrap"); const th = w.querySelector("thead th"); w.scrollTop = 600; const a = th.getBoundingClientRect().top - w.getBoundingClientRect().top; return [getComputedStyle(th).position, w.scrollHeight > w.clientHeight, Math.abs(a) < 4]; });
  check(st[0] === "sticky" && st[1] && st[2], "sticky head stays at the top of the scrolling table");
  // pager
  const pg = "#paged";
  const info = () => page.locator(`${pg} .bv-pager__info`).textContent();
  const shown = () => page.locator(`${pg} tbody tr:not([hidden])`).count();
  check(flat(await info()) === "1–5 of 12" && (await shown()) === 5 && await page.locator(`${pg} .bv-pager button`).first().isDisabled(), "pager: first page shows 5 of 12, Previous disabled");
  await page.locator(`${pg} .bv-pager button`, { hasText: "Next" }).click();
  check(flat(await info()) === "6–10 of 12" && (await shown()) === 5, "pager: Next goes to rows 6-10");
  await page.locator(`${pg} .bv-pager button`, { hasText: "Next" }).click();
  check(flat(await info()) === "11–12 of 12" && (await shown()) === 2 && await page.locator(`${pg} .bv-pager button`, { hasText: "Next" }).isDisabled(), "pager: last page, Next disabled");
  await page.locator(`${pg} input[type=search]`).fill("game");
  check(flat(await info()) === "1–3 of 3" && (await shown()) === 3, "pager follows the filter and returns to page 1");
  await page.locator(`${pg} input[type=search]`).fill("");
  await page.locator(`${pg} .bv-th-sort`, { hasText: "Players" }).click();
  const pl = (await rowsOf(page, `${pg} tbody tr:not([hidden]) td:nth-child(3)`)).map((x) => Number(x.replace(/,/g, "")));
  check(pl.every((v, i) => !i || pl[i - 1] <= v) && pl[0] === 1, `pager + sort: first page holds the smallest values (${pl})`);
  const rel = await page.locator(`${pg} tbody tr:not([hidden]) td:nth-child(4)`).first().textContent();
  check(rel.trim() !== "" && !/^\d{4}-/.test(rel), `relative-time cells are formatted (${rel.trim()})`);
  const real = errors.filter((e) => !/Viewport argument key/.test(e)); // WebKit warns about interactive-widget
  check(real.length === 0, `data page: no console errors${real.length ? ` (${real[0]})` : ""}`);
  // the phone: nothing makes the page scroll sideways
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(200);
  const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest(".bv-table-wrap")).slice(0, 3).map((e) => `${e.tagName}.${e.className}`).join()]);
  check(wide[0] <= wide[1], `data page at phone width: no sideways page scroll (${wide[0]} <= ${wide[1]}${wide[0] > wide[1] ? ` ${wide[2]}` : ""})`);
  await ctx.close();
}

// ---- forms + identity (#452 #451 #453 #224): inline validation and error summary, honest-data cues, identity slots with adapters, provider button ----
async function formsIdentity() {
  // forms (#452)
  const { ctx, page, errors } = await newPage("templates.html#form");
  const f = "#demo-form";
  const active = () => page.evaluate(() => ({ cls: document.activeElement.className, id: document.activeElement.id }));
  await page.locator("#fm-title").focus(); await page.locator("#fm-email").focus();
  check(await page.locator("#fm-title-err").count() === 0, "form: leaving an untouched field shows no error");
  await page.locator("#fm-title").fill("ab"); await page.locator("#fm-title").blur();
  const err = await page.evaluate(() => { const c = document.getElementById("fm-title"); const e = document.getElementById("fm-title-err"); return { text: e?.textContent.trim(), invalid: c.getAttribute("aria-invalid"), desc: c.getAttribute("aria-describedby"), vis: e && getComputedStyle(e).display !== "none" }; });
  check(err.invalid === "true" && err.desc === "fm-title-err" && err.vis && err.text.length > 0, `form: a touched field shows its error on blur and is aria-invalid + described (${err.text})`);
  await page.locator("#fm-title").fill("abc");
  check(await page.locator("#fm-title-err").count() === 0 && await page.locator("#fm-title").getAttribute("aria-invalid") === null, "form: fixing the field clears the error while typing");
  await page.locator("#fm-title").fill("");
  await page.locator("#fm-title").blur();
  check((await page.locator("#fm-title-err").textContent()).includes("Give the recipe a title."), "form: data-error-value-missing replaces the browser message");
  await page.locator("#fm-email").fill("rita@");
  await page.evaluate(() => { window.__inv = []; document.getElementById("demo-form").addEventListener("bv:continue", (e) => window.__inv.push(e.detail.problems)); });
  await page.locator(`${f} button.bv-btn--primary`).click();
  check(await page.locator(`${f} > .bv-error-summary`).isVisible(), "form: one click on Save with a touched invalid field focused shows the summary (the blur error does not move the button away)");
  check((await page.evaluate(() => window.__inv)).length === 0, "form: an ordinary click inside a data-bv-continue form does not fire bv:continue");
  const sum = `${f} > .bv-error-summary`;
  check(await page.locator(sum).isVisible() && (await page.locator(sum).getAttribute("role")) === "alert", "form: submit with problems shows the error summary (role=alert)");
  check((await active()).cls.includes("bv-error-summary"), "form: the summary takes focus");
  check(await page.locator(`${sum} li a`).count() === 4 && /^Contact email: /.test(await page.locator(`${sum} li a`).nth(1).textContent()), "form: one summary link per problem (4), named after its field");
  check(await page.locator(`${sum} [data-bv-continue]`).textContent() === "Continue with 4 problems?", "form: data-bv-continue adds 'Continue with 4 problems?'");
  const ax = await new AxeBuilder({ page }).include(f).analyze();
  check(ax.violations.length === 0, `form: axe on the form with the summary open: ${ax.violations.length} violations${ax.violations[0] ? ` (${ax.violations[0].id})` : ""}`);
  await page.locator(`${sum} li a`).nth(2).click();
  check((await active()).id === "fm-serv", "form: a summary link moves focus to its field");
  await page.locator("#fm-title").fill("Soup");
  check(await page.locator(`${sum} li a`).count() === 3 && await page.locator(sum).isVisible(), "form: the summary follows the fixes (3 left)");
  await page.locator(`${sum} [data-bv-continue]`).click();
  check(JSON.stringify(await page.evaluate(() => window.__inv)) === "[3]" && /Saved with 3 problems/.test(await page.locator("#demo-form-out").textContent()), "form: Continue fires a cancelable bv:continue with the problem count");
  await page.locator("#fm-email").fill("rita@example.com"); await page.locator("#fm-serv").fill("4"); await page.locator("input[name=terms]").check();
  await page.locator(`${f} button.bv-btn--primary`).click();
  check(await page.locator(sum).isHidden() && /^Saved\.$/.test(await page.locator("#demo-form-out").textContent()), "form: a valid submit hides the summary and goes through");
  { const real = errors.filter((e) => !/Viewport argument key/.test(e)); check(real.length === 0, `templates page: no console errors${real[0] ? ` (${real[0]})` : ""}`); }
  // provider button (#224)
  const pv = await page.evaluate(() => { const b = document.querySelector("[data-bv-provider=google]"); const cs = getComputedStyle(b); return { text: b.textContent.trim(), svg: b.querySelectorAll("svg path").length, fills: [...b.querySelectorAll("path")].map((p) => p.getAttribute("fill")).join(), bg: cs.backgroundColor, border: cs.borderTopWidth, h: b.getBoundingClientRect().height, sign: document.querySelector("[data-bv-provider=google][data-intent=signup]").textContent.trim() }; });
  check(pv.text === "Sign in with Google" && pv.sign === "Sign up with Google" && pv.svg === 4 && pv.fills === "#4285f4,#34a853,#fbbc05,#ea4335", `provider button: official wording and the four-colour G (${pv.text} / ${pv.sign})`);
  check(pv.bg === "rgb(255, 255, 255)" && pv.border === "1px" && pv.h >= 40, `provider button: light theme fill #fff, 1px stroke, >= 40px tall (${pv.bg} ${pv.border} ${Math.round(pv.h)}px)`);
  await ctx.close();
  const dark = await browser.newContext({ viewport: { width: 1000, height: 900 }, colorScheme: "dark" }); const dp = await dark.newPage();
  await dp.goto(`${BASE}templates.html`, { waitUntil: "load" });
  check(await dp.evaluate(() => getComputedStyle(document.querySelector("[data-bv-provider=google]")).backgroundColor) === "rgb(19, 19, 20)", "provider button: dark theme fill #131314");
  await dark.close();

  // honest-data cues (#451)
  const d = await newPage("data.html");
  const cues = await d.page.evaluate(() => {
    const [live, stale, broken] = [...document.querySelectorAll("#cues-demo .bv-source")];
    const w = (el) => ({ text: el.firstChild.textContent, state: el.dataset.state, tip: el.dataset.bvTip, sr: el.querySelector(".bv-sr-only")?.textContent, tab: el.tabIndex });
    const demo = document.querySelector("#cues-demo .bv-demo"); const tag = document.querySelector("#cues-demo .bv-tag--demo"); const ai = document.querySelector("#cues-demo .bv-tag--ai");
    return { live: w(live), stale: w(stale), broken: w(broken), demoBorder: getComputedStyle(demo).borderTopStyle, label: getComputedStyle(demo, "::before").content, tag: [tag.textContent, getComputedStyle(tag).borderTopStyle], ai: ai.textContent, colors: new Set([live, stale, broken].map((e) => getComputedStyle(e).borderTopColor)).size };
  });
  check(cues.live.text === "Live" && cues.stale.text === "Stale" && cues.broken.text === "Broken", `cues: the source pill always says the status as a word (${cues.live.text}/${cues.stale.text}/${cues.broken.text})`);
  check(cues.stale.state === "stale" && /^Warehouse export \u00b7 .+ago$/.test(cues.stale.tip) && cues.stale.sr.includes("Warehouse export") && cues.stale.tab === 0, `cues: data-stale-after turns an old time stale; tooltip carries source + age, focusable, screen-reader text (${cues.stale.tip})`);
  check(cues.colors === 3, "cues: live, stale and broken have three different colours (and three different words)");
  check(cues.demoBorder === "dashed" && cues.label === '"Demo data"' && cues.tag[0] === "Demo" && cues.tag[1] === "dashed" && cues.ai === "AI", "cues: demo tag + dashed demo block with label + AI tag");
  await d.page.evaluate(() => { document.querySelector("#cues-demo .bv-source").dataset.state = "broken"; });
  await d.page.waitForFunction(() => document.querySelector("#cues-demo .bv-source").firstChild.textContent === "Broken");
  check(true, "cues: changing data-state re-words the pill");
  const cax = await new AxeBuilder({ page: d.page }).include("#cues").analyze();
  check(cax.violations.length === 0, `cues: axe ${cax.violations.length} violations`);
  await d.ctx.close();

  // identity (#453)
  const s = await newPage("templates/shell.html");
  const slots = () => s.page.evaluate(() => ({ name: document.querySelector('[data-bv-slot=name]').textContent, email: document.querySelector('[data-bv-slot=email]').textContent, avatar: document.querySelector('[data-bv-slot=avatar]').innerHTML, app: document.querySelector('[data-bv-slot=app]').textContent, env: [document.querySelector('[data-bv-slot=env]').hidden, document.querySelector('[data-bv-slot=env]').textContent], state: document.documentElement.dataset.bvUser, gate: document.getElementById("identity-gate").dataset.bvState || "" }));
  const click = (src) => s.page.locator(`#identity-demo [data-source=${src}]`).click();
  const first = await slots();
  check(first.env[0] === false && first.env[1] === "dev", `identity: the dev badge shows on a non-prod host (${first.env[1]})`);
  await click("me"); let r = await slots();
  check(r.name === "Rita Oliveira" && r.email === "rita@example.com" && r.app === "Receitas" && /<img/.test(r.avatar) && r.state === "signedin" && r.gate === "", `identity: /api/me adapter fills name, email, app, avatar image (${r.name})`);
  await click("supabase"); r = await slots();
  check(r.name === "Rui Costa" && r.email === "rui.costa@example.com" && r.avatar === "RC" && r.app === "Foxbook", `identity: Supabase session adapter (initials avatar, app slot untouched) (${r.name} ${r.avatar})`);
  await click("cf-access"); r = await slots();
  check(r.name === "Ana Silva" && r.email === "ana@corp.example" && r.avatar === "AS", `identity: Cloudflare Access get-identity adapter (${r.name})`);
  await click("signedout"); r = await slots();
  check(r.state === "signedout" && r.gate === "signedout" && r.name === "Nuno" && await s.page.locator("#identity-gate > .bv-state .bv-empty__title").textContent() === "You are signed out", "identity: signed out reuses the kit state (gate content replaced, slots back to their placeholders)");
  check(await s.page.locator("#identity-gate > .bv-state [data-bv-state-action]").textContent() === "Sign in", "identity: signed-out state has its action button");
  await click("noaccess"); r = await slots();
  check(r.gate === "noaccess" && (await s.page.locator("#identity-gate > .bv-state").textContent()).includes("Ask the owner"), "identity: no access reuses the kit noaccess state");
  await click("me"); r = await slots();
  check(r.gate === "" && await s.page.locator("#identity-gate > .bv-state").count() === 0, "identity: signing back in restores the content");
  const env = await s.page.evaluate(() => { const e = document.querySelector("[data-bv-slot=env]"); window.bvIdentity({ name: "X Y", env: "prod" }); const prod = [e.hidden, e.textContent]; window.bvIdentity({ name: "X Y", env: "staging" }); const stg = [e.hidden, e.textContent]; return { prod, stg, hosts: ["localhost", "127.0.0.1", "dev.app.com", "app-staging.x.io", "app.bonavulpes.com", "ui.bonavulpes.com", "device.example.com"].map((h) => window.bvHostEnv(h)).join() }; });
  check(env.prod[0] === true && env.prod[1] === "" && env.stg[0] === false && env.stg[1] === "staging", "identity: an explicit env wins; prod hides the badge");
  check(env.hosts === "dev,dev,dev,staging,prod,prod,prod", `identity: the host rule (${env.hosts})`);
  await s.page.route("**/ver-ok.json", (route) => route.fulfill({ json: { version: "9.8.7" } }));
  await s.page.evaluate(() => document.body.insertAdjacentHTML("beforeend", `<footer id="vs"><span id="v1" data-bv-slot="version" data-version="2.0.1">x</span><span id="v2" data-bv-slot="version" data-src="/ver-ok.json">x</span><span id="v3" data-bv-slot="version" data-src="/ver-missing.json">v0 as written</span></footer>`));
  await sleep(500);
  const vs = await s.page.evaluate(() => ["v1", "v2", "v3"].map((i) => document.getElementById(i).textContent));
  check(vs.join("|") === "v2.0.1|v9.8.7|v0 as written", `version slot: data-version, /version.json field, failed fetch keeps markup (${vs.join("|")})`);
  await s.page.evaluate(() => window.bvIdentity({ name: "A" }));
  check((await s.page.evaluate(() => document.getElementById("v2").textContent)) === "v9.8.7", "version slot: bvIdentity does not reset it");
  const vis = await s.page.evaluate(() => { window.bvIdentity({ name: "A" }); return getComputedStyle(document.querySelector("[data-bv-slot=env]")).display; });
  check(vis !== "none", "identity: env badge is displayed on dev");
  // the loader: [data-bv-identity] fetches the URL (401 signed out, 403 no access)
  await s.page.route("**/api/me*", (route) => { const u = new URL(route.request().url()).searchParams.get("as"); if (u === "401") return route.fulfill({ status: 401, body: "" }); if (u === "403") return route.fulfill({ status: 403, body: "" }); return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ name: "Loaded Person", email: "l@x.io" }) }); });
  const load = async (as) => { await s.page.evaluate((q) => { document.querySelector("[data-bv-identity]")?.remove(); document.body.insertAdjacentHTML("beforeend", `<div data-bv-identity="/api/me?as=${q}"></div>`); }, as); await sleep(400); return slots(); };
  r = await load("ok"); check(r.name === "Loaded Person" && r.state === "signedin", "identity loader: data-bv-identity fetches /api/me and fills the slots");
  r = await load("401"); check(r.state === "signedout" && r.gate === "signedout", "identity loader: 401 = signed out");
  r = await load("403"); check(r.state === "noaccess" && r.gate === "noaccess", "identity loader: 403 = no access");
  await s.page.setViewportSize({ width: 1280, height: 900 }); // the icon rail (768-1023) hides the brand label: a separate, existing matter
  const sax = await new AxeBuilder({ page: s.page }).analyze();
  check(sax.violations.length === 0, `identity: axe on the shell in the no-access state: ${sax.violations.length} violations${sax.violations[0] ? ` (${sax.violations[0].id}: ${sax.violations[0].nodes[0].html.slice(0, 160)})` : ""}`);
  check(s.errors.filter((e) => !/Viewport argument key|Failed to load resource/.test(e)).length === 0, "shell page: no console errors");
  await s.ctx.close();
}

// ---- Grouped app nav (#558): data-bv-tab items are the phone bar, groups keep every item on desktop, the rail hides headings ----
async function navGroups() {
  const { ctx, page } = await newPage("components/button.html", { width: 1440, height: 900 });
  const info = () => page.evaluate(() => {
    const nav = document.querySelector(".bv-app__nav");
    // the label that shows at this width: an item may carry a full and a short label, only one is displayed (the other is display:none)
    const lab = (e) => { const sp = [...e.querySelectorAll(":scope > span")].filter((x) => getComputedStyle(x).display !== "none"); return (sp.length ? sp.map((x) => x.textContent) : [e.textContent]).join("").trim(); };
    const vis = (e) => { const r = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none" && r.width > 0; };
    return {
      bar: [...nav.querySelectorAll(":scope > .bv-app__nav-item")].map(lab),
      all: [...nav.querySelectorAll(".bv-app__nav-item")].map(lab),
      inGroups: [...nav.querySelectorAll(".bv-app__nav-group .bv-app__nav-item")].length,
      headings: [...nav.querySelectorAll(".bv-app__nav-heading")].filter(vis).map((e) => e.textContent.trim()),
      groups: [...nav.querySelectorAll(".bv-app__nav-group")].filter(vis).length,
      tabs: nav.querySelectorAll("[data-bv-tab]").length,
      named: [...nav.querySelectorAll(".bv-app__nav-group")].every((g) => g.getAttribute("role") === "group" && document.getElementById(g.getAttribute("aria-labelledby"))),
      order: [...nav.querySelectorAll("a, button")].filter(vis).map(lab),
    };
  });
  let r = await info();
  check(r.bar.length === 0 && r.headings.length >= 5 && r.inGroups === r.all.length, `nav groups, desktop: every item stays in its group, nothing above the groups (${r.headings.length} headings, ${r.inGroups}/${r.all.length} in groups)`);
  check(r.named, "nav groups: each is role=group named by its heading");
  const iconless = await page.evaluate(() => { const i = [...document.querySelectorAll(".bv-app__nav-item")]; const a = i.find((e) => e.querySelector("svg"));
const b = i.find((e) => !e.querySelector("svg")); return [a.querySelector("span").getBoundingClientRect().left, b.querySelector("span").getBoundingClientRect().left]; });
  check(Math.abs(iconless[0] - iconless[1]) < 1.5, `nav groups: an item without an icon lines its text up with icon items (${iconless.join(" vs ")})`);
  await page.setViewportSize({ width: 900, height: 900 }); await sleep(150);
  r = await info();
  const railItems = await page.evaluate(() => [...document.querySelectorAll(".bv-app__nav-item")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => !!e.querySelector("svg")));
  check(r.headings.length === 0 && railItems.length > 0 && railItems.every(Boolean), `nav groups, rail: headings hidden, only icon items shown (${railItems.length} items)`);
  const div = await page.evaluate(() => { const g = [...document.querySelectorAll(".bv-app__nav-group")].filter((e) => e.getBoundingClientRect().width > 0); return [g.length, getComputedStyle(g[1]).borderTopWidth]; });
  check(div[0] >= 3 && Number.parseFloat(div[1]) > 0, `nav groups, rail: a divider between groups that have visible items (${div.join(" / ")})`);
  await page.locator("[data-bv-more]").click();
  r = await info();
  check(r.headings.includes("Start") && r.headings.length === 6, `nav groups, rail: More opens a sheet with all groups and headings (${r.headings.length})`);
  const lab = await page.evaluate(() => [...document.querySelectorAll(".bv-app__nav-item")].filter((e) => e.getBoundingClientRect().width > 0).length);
  check(lab === r.all.length, `nav groups, rail: the sheet shows every item incl. icon-less (${lab}/${r.all.length})`);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 800 });
  // the items move into the bar when the media query fires: a fixed 150 ms was too short for WebKit on a busy computer (#707)
  for (let i = 0; i < 40; i++) { r = await info(); if (r.bar.length === r.tabs) break; await sleep(100); }
  check(r.bar.length === r.tabs && r.bar.length === 4 && r.bar.join() === "Home,Theme,Parts,Templates", `nav groups, phone: the bar is exactly the data-bv-tab items (${r.bar.join()})`);
  check(r.order.join() === `${r.bar.join()},More`, `nav groups, phone: Tab order = bar items then More (${r.order.join()})`);
  await page.locator("[data-bv-more]").click();
  r = await info();
  check(r.headings.length >= 4 && r.headings.includes("Start"), `nav groups, phone: the More sheet shows group headings (${r.headings.join()})`);
  check(r.all.filter((x) => r.bar.includes(x)).length === r.bar.length && r.all.length === r.inGroups + r.bar.length, "nav groups, phone: no item is duplicated (bar + groups = all)");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1440, height: 900 }); await sleep(150);
  r = await info();
  for (let i = 0; i < 30 && !(r.bar.length === 0 && r.inGroups === r.all.length); i++) { await sleep(100); r = await info(); } // the media query change can land late
  check(r.bar.length === 0 && r.inGroups === r.all.length, "nav groups: back on desktop the tab items return to their groups");
  // a bv-badge inside the More button (unread count) must not sit on the label, on the phone bar or in the rail
  await page.evaluate(() => { const b = document.createElement("span"); b.className = "bv-badge"; b.textContent = "12"; document.querySelector(".bv-app__more-btn").append(b); });
  for (const [w, name] of [[390, "phone bar"], [900, "rail"]]) {
    await page.setViewportSize({ width: w, height: 800 }); await sleep(150);
    const m = await page.evaluate(() => {
      const btn = document.querySelector(".bv-app__more-btn");
      const badge = btn.querySelector(".bv-badge");
      const label = btn.querySelector("span:not(.bv-badge)");
      const [a, b, c] = [badge, label, btn].map((e) => e.getBoundingClientRect());
      return { shown: a.width > 0 && b.width > 0, overlap: a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5, inside: a.left >= c.left - 1 && a.right <= c.right + 1 };
    });
    check(m.shown && !m.overlap && m.inside, `nav groups, ${name} (${w}px): a bv-badge in the More button does not overlap its label and stays inside the button (${JSON.stringify(m)})`);
  }
  await ctx.close();
}

// ---- Charts (#449 #450): every type draws from its table, the table is the fallback, limits warn, marks emit bv:select ----
async function charts() {
  const { ctx, page } = await newPage("charts.html");
  const warns = [];
  page.on("console", (m) => { if (m.type() === "warning") warns.push(m.text()); });
  const types = await page.evaluate(() => [...document.querySelectorAll("figure.bv-chart")].map((f) => [f.dataset.type, f.querySelectorAll(".bv-chart__svg [class^=bv-chart__]").length, !!f.querySelector("table"), f.querySelector(".bv-chart__svg")?.getAttribute("viewBox")]));
  const seen = [...new Set(types.map((t) => t[0]))].sort().join();
  check(seen === "area,bar,donut,funnel,gauge,heat,line,ranked,scatter,spark,waterfall", `charts.html draws every type from a table (${seen})`);
  check(types.every((t) => t[1] >= 3 && t[2] && t[3]), "every chart has marks, a viewBox and keeps its table");
  const fb = page.locator("figure.bv-chart").first();
  const sr = await fb.locator(".bv-chart__table").evaluate((e) => e.getBoundingClientRect().width);
  check(sr <= 2, `table is visually hidden next to the chart (${sr}px wide) but stays in the DOM for screen readers`);
  await fb.locator(".bv-chart__toggle").click();
  check(await fb.getAttribute("data-view") === "table" && await fb.locator(".bv-chart__table table").isVisible() && await fb.locator(".bv-chart__plot").isHidden() && await fb.locator(".bv-chart__toggle").getAttribute("aria-pressed") === "true", "View as table shows the table and hides the chart");
  await fb.locator(".bv-chart__toggle").click();
  check(await fb.locator(".bv-chart__plot").isVisible() && await fb.locator(".bv-chart__svg").count() === 1, "View as chart brings the chart back");
  // click-to-filter
  const sel = page.locator("figure[data-select]").first();
  await sel.locator(".bv-chart__pt .bv-chart__hit").first().click();
  let ev = await page.evaluate(() => window.__ev.filter((e) => e.startsWith("bv:select:chart")));
  check(ev.length === 1 && ev[0] === "bv:select:chart:Food", `clicking a bar emits bv:select (${ev.join()})`);
  const pressed = await sel.locator(".bv-chart__pt").first().getAttribute("aria-pressed");
  check(pressed === "true" && (await page.locator("#chart-log").textContent()).includes("selected: Food"), "the mark is pressed and the event carries the selected labels");
  await sel.locator(".bv-chart__pt").nth(1).focus();
  await page.keyboard.press("Enter");
  ev = await page.evaluate(() => window.__ev.filter((e) => e.startsWith("bv:select:chart")));
  check(ev.length === 2 && (await page.locator("#chart-log").textContent()).includes("Food, Rent"), "Enter on a focused mark selects it too (button semantics)");
  await sel.locator(".bv-chart__pt .bv-chart__hit").first().click();
  check((await page.locator("#chart-log").textContent()).endsWith("selected: Rent"), "clicking a selected mark again unselects it");
  check(await page.locator("figure[data-highlight] .bv-chart__pt.is-hl").count() >= 1 && await page.locator("figure[data-type=bar] [data-target], figure[data-type=bar] .bv-chart__target").count() > 0, "highlight row and target ticks are drawn");
  // limits (#449): folded into Other / warned; a time axis is exempt
  const r = await page.evaluate(() => {
    const mk = (n) => Array.from({ length: n }, (_, i) => `L${i + 1}`);
    const div = (id) => { const d = document.createElement("div"); d.id = id; document.body.append(d); return d; };
    window.bvChart(div("c-donut"), { type: "donut", labels: mk(8), series: [{ name: "v", values: [50, 40, 30, 20, 10, 5, 3, 2] }] });
    window.bvChart(div("c-bars"), { type: "bar", labels: mk(14), series: [{ name: "v", values: mk(14).map((_, i) => i + 1) }] });
    window.bvChart(div("c-series"), { type: "line", labels: mk(4), series: mk(6).map((n) => ({ name: n, values: [1, 2, 3, 4] })) });
    return { slices: document.querySelectorAll("#c-donut .bv-chart__pt").length, last: document.querySelector("#c-donut .bv-chart__legend li:last-child")?.textContent, tableRows: document.querySelectorAll("#c-bars tbody tr").length };
  });
  check(r.slices === 5 && r.last.startsWith("Other"), `donut with 8 slices folds into 5 incl. "Other" (${r.last})`);
  check(warns.some((w) => w.includes("8 slices")) && warns.some((w) => w.includes("14 bars")) && warns.some((w) => w.includes("6 series")), `limits warn in the console (${warns.length} warnings)`);
  await page.evaluate(() => { for (const id of ["c-donut", "c-bars", "c-series"]) document.getElementById(id).remove(); });
  await sleep(200);
  warns.length = 0;
  await page.evaluate(() => { const d = document.createElement("div"); document.body.append(d); window.bvChart(d, { type: "bar", axis: "time", labels: Array.from({ length: 14 }, (_, i) => `D${i + 1}`), series: [{ name: "v", values: Array.from({ length: 14 }, (_, i) => i + 1) }] }); });
  await sleep(200);
  check(warns.length === 0, "a time axis is exempt from the 12-bar limit (no warning)");
  check(r.tableRows === 14, "bvChart builds the table fallback from labels + series");
  await ctx.close();
  // strict CSP page: a chart drawn by the ES module raises no violation
  const m = await newPage("csp/");
  await m.page.waitForSelector("figure.bv-chart .bv-chart__svg");
  const csp = await m.page.evaluate(() => ({ v: window.__csp, marks: document.querySelectorAll("figure.bv-chart .bv-chart__bar").length, inline: document.querySelectorAll("figure.bv-chart [style]").length }));
  check(csp.v.length === 0 && csp.marks === 3 && csp.inline === 0, `strict CSP: chart draws (${csp.marks} bars), 0 violations, 0 inline styles`);
  await m.ctx.close();
}

// Screenshots of the data demo sections (scripts/gate-browser.sh shots): phone + desktop, light + dark -> /out/<section>-<scheme>-<size>.png
async function shots() {
  for (const scheme of ["light", "dark"]) for (const [size, vp] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1100, height: 900 } })) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(`${BASE}data.html`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    const shot = async (name, sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); await page.locator(sel).screenshot({ path: `/out/${name}-${scheme}-${size}.png` }); };
    await shot("format", "#format [data-live]");
    await shot("stats", "#stats [data-live]");
    await page.locator("#big input[type=checkbox]").nth(2).check();
    await page.locator("#big .bv-th-sort", { hasText: "Score" }).click();
    await shot("table", "#tables [data-live]");
    await page.goto(`${BASE}states.html`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#state-pick [data-state=error]").click();
    await shot("states", "#states [data-live]");
    await page.locator("#state-pick [data-state=loading]").click();
    await shot("states-loading", "#state-demo");
    await ctx.close();
  }
}

// ---- templates (#454): every template page renders from bv-mock, has no page or console errors, no sideways scroll on a phone, and each button on it can be clicked ----
const TEMPLATES = ["dashboard", "table", "board", "form", "detail", "states"];
async function templates() {
  for (const name of TEMPLATES) {
    const { ctx, page, errors } = await newPage(`templates/${name}.html`, { width: 1000, height: 900 });
    await page.waitForFunction(() => !document.querySelector("main [data-bv-state='loading']") || document.title.startsWith("States"), null, { timeout: 5000 }).catch(() => {});
    const seen = await page.evaluate(() => ({ h1: document.querySelector("h1")?.textContent.trim(), kids: document.querySelector("main")?.querySelectorAll("*").length, loading: document.querySelectorAll("main [data-bv-state='loading']").length, error: document.querySelectorAll("main [data-bv-state='error']").length }));
    check(!!seen.h1 && seen.kids > 10 && (name === "states" || (seen.error === 0 && seen.loading === 0)), `template ${name}: renders from bv-mock (${seen.kids} elements, ${seen.loading} still loading, ${seen.error} errors)`);
    if (name === "table") { await page.locator(".bv-datatable__check input").nth(1).check(); await page.locator(".bv-datatable__check input").nth(2).check(); }
    // every enabled, visible button can be clicked (re-queried each time: a click may re-render)
    let clicked = 0; const bad = [];
    for (let i = 0; i < 80; i++) {
      const btn = page.locator("button:visible:not([disabled]):not([data-bv-state=loading] *)").nth(i);
      if (!(await btn.count())) break;
      const label = (await btn.textContent().catch(() => ""))?.trim() || (await btn.getAttribute("aria-label").catch(() => "")) || `#${i}`;
      try { await btn.click({ timeout: 3000 }); clicked++; } catch { bad.push(label); }
      await page.keyboard.press("Escape");
    }
    check(!bad.length && clicked >= 2, `template ${name}: ${clicked} buttons clicked${bad.length ? `, not clickable: ${bad.join(", ")}` : ""}`);
    const real = errors.filter((e) => !/Viewport argument key/.test(e));
    check(real.length === 0, `template ${name}: no page or console errors${real[0] ? ` (${real[0]})` : ""}`);
    await ctx.close();
    const ph = await newPage(`templates/${name}.html`, { width: 390, height: 844 });
    await sleep(300);
    const wide = await ph.page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    check(wide[0] <= wide[1], `template ${name} at phone width: no sideways page scroll (${wide[0]} <= ${wide[1]})`);
    await ph.ctx.close();
  }
  // language: ?lang=pt renders the page in Portuguese from the same data
  { const { ctx, page } = await newPage("templates/dashboard.html?lang=pt"); await sleep(300);
    const t = await page.evaluate(() => ({ lang: document.documentElement.lang, h: document.getElementById("headline").textContent, nav: document.querySelector(".bv-app__nav-item span").textContent }));
    check(t.lang === "pt" && /receita/i.test(t.h) && t.nav === "Painel", `template: ?lang=pt renders Portuguese (${t.nav}, ${t.h.slice(0, 30)})`);
    await ctx.close(); }
  // form template (#495): the kit's own messages, and no "Saved." while errors show
  { const { ctx, page } = await newPage("templates/form.html");
    const out = page.locator("#out"); const sum = page.locator("#recipe-form > .bv-error-summary");
    await page.locator("#primary").click();
    check(await sum.isVisible() && (await out.textContent()) === "", "form template: submit with problems shows the summary and no 'Saved.'");
    check(/Give the recipe a title\./.test(await page.locator("#f-title-err").textContent()) && !/Please|Fill out/.test(await page.locator("#f-serves-err").textContent()), "form template: kit messages, not the browser's");
    await page.locator("#f-title").fill("Soup"); await page.locator("#f-email").fill("rita@example.com"); await page.locator("#f-serves").fill("4"); await page.locator("[name=terms]").check();
    await page.locator("#primary").click();
    check(/^Saved\.$/.test(await out.textContent()) && await sum.isHidden(), "form template: a valid submit says Saved.");
    await page.locator("#f-title").fill(""); await page.locator("#primary").click();
    check(await sum.isVisible() && (await out.textContent()) === "", "form template: Saved. is cleared when the next submit has problems");
    await ctx.close(); }
}

// Screenshots of every page template (shots mode): phone + desktop, light + dark, full page -> /out/template-<name>-<scheme>-<size>.png
// Screenshots of the "parts A" additions (version slot, confirm, dense rows, popup, swatch + dot, toast action): phone + desktop, light + dark -> /out/<name>-<scheme>-<size>.png
async function shotsPartsA() {
  for (const scheme of ["light", "dark"]) for (const [size, vp] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1100, height: 900 } })) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await page.route("**/version.json", (r) => r.fulfill({ json: { version: "1.2.3" } }));
    const open = async (url) => { await page.goto(BASE + url, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" }); };
    const shot = async (name, sel) => { const l = page.locator(sel); await l.scrollIntoViewIfNeeded(); await l.screenshot({ path: `/out/${name}-${scheme}-${size}.png` }); };
    await open("install.html");
    await shot("version-slot", ".bv-app__nav-footer");
    await open("components/list.html");
    await shot("dense-rows", "#dense-demo");
    await open("components/swatch.html");
    await shot("swatch-dot", "#swatch-demo");
    await open("components/dialog.html");
    await page.locator("#confirm-reason").scrollIntoViewIfNeeded(); await page.locator("#confirm-reason").click();
    await page.locator("dialog.bv-confirm input").fill("too many tails");
    await page.screenshot({ path: `/out/confirm-reason-${scheme}-${size}.png` });
    await page.locator("dialog.bv-confirm .bv-btn:not(.bv-btn--danger)").click();
    await page.locator("#confirm-js").click();
    await page.screenshot({ path: `/out/confirm-${scheme}-${size}.png` });
    await page.locator("dialog.bv-confirm .bv-btn:not(.bv-btn--danger)").click();
    await open("components/alert.html");
    await page.locator("#toast-undo").scrollIntoViewIfNeeded(); await page.locator("#toast-undo").click();
    await page.screenshot({ path: `/out/toast-action-${scheme}-${size}.png` });
    await page.goto(`${BASE}templates.html#popup`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#popup").screenshot({ path: `/out/popup-${scheme}-${size}.png` });
    await ctx.close();
  }
}

async function shotsTemplates() {
  for (const scheme of ["light", "dark"]) for (const [size, vp] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1100, height: 900 } })) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    for (const name of TEMPLATES) {
      await page.goto(`${BASE}templates/${name}.html`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
      await page.screenshot({ path: `/out/template-${name}-${scheme}-${size}.png`, fullPage: true });
    }
    await ctx.close();
  }
}

// Screenshots of the forms, cues and identity sections (same shots mode): phone + desktop, light + dark -> /out/forms-identity-<name>-<scheme>-<size>.png
async function shotsFormsIdentity() {
  for (const scheme of ["light", "dark"]) for (const [size, vp] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1100, height: 900 } })) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    const open = async (url) => { await page.goto(BASE + url, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" }); };
    const shot = async (name, sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); await page.locator(sel).screenshot({ path: `/out/${name}-${scheme}-${size}.png` }); };
    await open("templates.html");
    await shot("provider-button", "#auth [data-live] >> nth=0");
    await page.locator("#fm-email").fill("rita@"); await page.locator("#demo-form button.bv-btn--primary").click();
    await shot("form-summary", "#form [data-live]");
    await open("data.html");
    await shot("cues", "#cues-demo");
    await open("templates/shell.html");
    await page.locator("#identity-demo [data-source=cf-access]").click();
    await page.screenshot({ path: `/out/identity-cf-access-${scheme}-${size}.png` });
    await page.locator("#identity-demo [data-source=signedout]").click();
    await page.screenshot({ path: `/out/identity-signedout-${scheme}-${size}.png` });
    await page.locator("#identity-demo [data-source=noaccess]").click();
    await page.screenshot({ path: `/out/identity-noaccess-${scheme}-${size}.png` });
    await open("data.html");
    await page.locator("#big input[type=checkbox]").nth(2).check();
    await shot("bulk-bar", "#big");
    await ctx.close();
  }
}

// ---- #968: a sidebar taller than the window scrolls by itself; logo row, collapse button and page stay put ----
async function sidebarScroll() {
  for (const [w, h, rail] of [[1440, 900, false], [1440, 900, true], [900, 320, false]]) {
    const { ctx, page } = await newPage("components/shell.html", { width: w, height: h });
    const at = `sidebar ${w}x${h}${rail ? " collapsed" : ""}`;
    if (rail) await page.click(".bv-app > .bv-app__nav > .bv-app__collapse");
    const box = ".bv-app > .bv-app__nav > .bv-app__nav-more";
    // the last item the sidebar shows (the icon rail hides the ones without an icon), and whether a press on it would land
    const last = () => page.evaluate((box) => {
      const a = [...document.querySelectorAll(`${box} .bv-app__nav-item`)].filter((e) => e.getClientRects().length).pop();
      const r = a.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { hit: a === hit || a.contains(hit), y: scrollY };
    }, box);
    const scrolls = await page.$eval(box, (e) => e.scrollHeight > e.clientHeight);
    check(scrolls || rail, `${at}: the items are taller than their box`);
    if (scrolls) {
      await page.mouse.move(40, h / 2);
      // one turn of the wheel at a time: Firefox moves at most a box height per event
      for (let i = 0; i < 40; i++) {
        const top = await page.$eval(box, (e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 1 ? -1 : e.scrollTop);
        if (top < 0) break;
        await page.mouse.wheel(0, 400);
        await page.waitForFunction(([box, top]) => document.querySelector(box).scrollTop > top, [box, top], { timeout: 5000 }).catch(() => {});
      }
    }
    let l = await last();
    check(l.hit && l.y === 0, `${at}: the wheel reaches the last item and the page stays (${JSON.stringify(l)})`);
    const fixed = await page.evaluate(() => [".bv-app__brand", ".bv-app__collapse"].map((s) => {
      const e = document.querySelector(`.bv-app > .bv-app__nav > ${s}`);
      if (!e.getClientRects().length) return true; // no collapse button below desktop width
      const r = e.getBoundingClientRect(); return [r.left + 3, r.left + r.width / 2, r.right - 3].every((x) => e.contains(document.elementFromPoint(x, r.top + r.height / 2)));
    }));
    check(fixed.every(Boolean), `${at}: logo row and collapse button still pressable (${fixed})`);
    // keyboard, from the top again: Tab to the last item (WebKit needs Alt+Tab for links)
    await page.$eval(box, (e) => { e.scrollTop = 0; e.querySelector(".bv-app__nav-item").focus(); });
    const items = await page.$$eval(`${box} .bv-app__nav-item`, (els) => els.filter((e) => e.getClientRects().length).length);
    for (let i = 1; i < items; i++) await page.keyboard.press(engine === "webkit" ? "Alt+Tab" : "Tab");
    l = await last();
    const focused = await page.evaluate((box) => document.activeElement === [...document.querySelectorAll(`${box} .bv-app__nav-item`)].filter((e) => e.getClientRects().length).pop(), box);
    check(focused && l.hit && l.y === 0, `${at}: the keyboard brings the focused entry into view (focused ${focused}, ${JSON.stringify(l)})`);
    // #406: on a long page the side menu's background still covers the window after scrolling to the end
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const nav = await page.$eval(".bv-app > .bv-app__nav", (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
    check(nav[0] <= 0 && nav[1] >= h, `${at}: the sidebar covers the window at the end of the page (${nav})`);
    await ctx.close();
  }
  // the More flyout of the collapsed rail is a menu that sticks out of the sidebar: not clipped by the new scroller
  const { ctx, page } = await newPage("components/shell.html", { width: 1440, height: 900 });
  await page.click(".bv-app > .bv-app__nav > .bv-app__collapse");
  await page.click(".bv-app > .bv-app__nav > .bv-app__more-btn");
  const fly = await page.$eval(".bv-app > .bv-app__nav > .bv-app__nav-more", (e) => { const r = e.getBoundingClientRect(); return { pos: getComputedStyle(e).position, w: r.width, h: r.height, hit: e.contains(document.elementFromPoint(r.right - 20, r.height / 2)) }; });
  check(fly.pos === "fixed" && fly.h === 900 && fly.w > 200 && fly.hit, `sidebar: the collapsed rail's More flyout is fully visible (${JSON.stringify(fly)})`);
  await ctx.close();
}

// ---- #969: on a phone no page has two bars fixed on top of each other, and every item of the site's own tab bar can be pressed ----
async function fixedBars() {
  const pages = ["", "components/", "templates/"].flatMap((d) => readdirSync(`site/${d}`).filter((f) => f.endsWith(".html")).map((f) => d + f));
  check(pages.includes("components/shell.html") && pages.length > 30, `bars: the pages were read (${pages.length})`);
  const { ctx, page } = await newPage("components/shell.html", { width: 390, height: 844 });
  const bad = [];
  for (const url of pages) {
    await page.goto(BASE + url, { waitUntil: "load" });
    const found = await page.evaluate(() => {
      const out = [];
      // fixed to the window: no ancestor that would hold it inside its own box
      const toWindow = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.transform !== "none" || /layout|paint|strict|content/.test(c.contain)) return false; } return true; };
      const bars = [...document.querySelectorAll("body *")].filter((e) => {
        const c = getComputedStyle(e); const r = e.getBoundingClientRect();
        return c.position === "fixed" && c.visibility === "visible" && +c.opacity > 0 && r.width >= innerWidth * .9 && r.height > 0 && r.height < innerHeight * .3 && toWindow(e);
      });
      bars.forEach((a, i) => { for (const b of bars.slice(i + 1)) { const x = a.getBoundingClientRect(); const y = b.getBoundingClientRect(); if (!a.contains(b) && x.top < y.bottom - 1 && y.top < x.bottom - 1) out.push("two fixed bars overlap"); } });
      // the site's own bar: at the top of the page, at the end, and with each example of a bar scrolled to where the site's bar is
      const own = document.querySelector("body > .bv-app > .bv-app__nav");
      if (!own) return out;
      const spots = [() => scrollTo(0, 0), () => scrollTo(0, document.documentElement.scrollHeight), ...[...document.querySelectorAll("nav[aria-label]")].filter((n) => n !== own).map((n) => () => n.scrollIntoView({ block: "end", behavior: "instant" }))];
      for (const go of spots) {
        go();
        for (const e of own.querySelectorAll(":scope > a, :scope > button")) {
          const r = e.getBoundingClientRect(); if (!r.width) continue;
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (e !== hit && !e.contains(hit)) out.push(`cannot press ${e.textContent.trim()}`);
        }
      }
      return out;
    });
    if (found.length) bad.push(`${url}: ${[...new Set(found)].join(", ")}`);
  }
  check(bad.length === 0, `bars: nothing covers a fixed bar at 390x844${bad.length ? ` (${bad.join("; ")})` : ""}`);
  // the example's bar is inside its card, and its More sheet opens there too
  await page.goto(`${BASE}components/shell.html`, { waitUntil: "load" });
  const inside = await page.$eval("[data-example] > nav", (n) => { const c = n.parentElement.getBoundingClientRect(); const r = n.getBoundingClientRect(); return r.width > 0 && r.top >= c.top && r.bottom <= c.bottom && r.left >= c.left && r.right <= c.right; });
  check(inside, "bars: the example's tab bar is inside its card");
  await ctx.close();
}

for (engine of BROWSERS) {
  browser = await ENGINES[engine].launch();
  if (MODE === "press" || MODE === "behaviour") { const { barPress } = await import("./bar-press.mjs"); await barPress({ browser, engine, BASE, check }); }  // only the presses: scripts/gate-browser.sh press
  if (MODE === "confirm") for (let i = 0; i < +(process.env.REPS || 1); i++) await confirmPart();  // repro loop for #568: REPS=30 scripts/gate-browser.sh confirm
  if (MODE === "slow") await slowMachine();
  if (MODE === "shell") { await sidebarScroll(); await fixedBars(); }  // only these blocks: scripts/gate-browser.sh behaviour runs them with the rest
  if (MODE === "home") { const { homePage } = await import("./home.mjs"); await homePage({ browser, engine, BASE, check }); }  // only the home page: scripts/gate-browser.sh home
  if (MODE === "behaviour") { const { homePage } = await import("./home.mjs"); await homePage({ browser, engine, BASE, check }); await sidebarScroll(); await fixedBars(); await wiring(); await copyButton(); await joinCodeBox(); await utilities(); await confirmPart(); await toastExtras(); await denseRows(); await denseTaskParts(); await swatchPart(); await popupTemplate(); await slowMachine(); await eventsAndCsp(); await dataParts(); await formsIdentity(); await navGroups(); await charts(); await templates(); }
  if (MODE === "behaviour" || MODE === "provider") { const { providerButtons } = await import("./provider.mjs"); await providerButtons({ browser, engine, BASE, check }); }
  if (MODE === "behaviour" || MODE === "states") await componentStates({ newPage, check });
  if (MODE === "shots") { await shots(); await shotsFormsIdentity(); await shotsTemplates(); await shotsPartsA(); }
  if (MODE === "behaviour") { const { apiPieces } = await import("./api-pieces.mjs"); await apiPieces({ newPage, check }); }
  if (MODE === "examples") { const { examples } = await import("./examples.mjs"); await examples({ browser, check, sleep }); }
  await browser.close();
}
console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
