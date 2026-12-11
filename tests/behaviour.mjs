// Behaviour gate (scripts/gate-browser.sh behaviour|examples): bv.js wiring (#440), the bv:* event API (#441), strict CSP (#442),
// SvelteKit + React examples (#443). Separate from tests/gate.mjs so the two can change independently.
import { chromium, firefox, webkit } from "playwright";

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
  for (const t of ["select", "change", "dismiss", "open", "close"]) {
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
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
}

// ---- #440 wiring: classic script (index.html) and ES module (csp page): late markup is wired, once ----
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
  check(esm.keys === "bvBanner,bvLangPicker,bvTheme,bvThemeSwitch,bvToast,wire", `bv.mjs exports ${esm.keys}`);
  check(esm.again === 0, "bv.mjs (ES module): wiring again is a no-op");
  const built = await m.page.evaluate(() => [document.querySelectorAll("[data-bv-theme-switch] button[role=radio]").length, document.querySelectorAll("#lang .bv-lang__btn").length]);
  check(built[0] === 3 && built[1] === 1, `bv.mjs wired the page on load (theme switch ${built[0]} radios, language picker ${built[1]})`);
  await m.ctx.close();
}

// ---- #441 events + #442 strict CSP, one page ----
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
  await run("toast shown", [], click("#toast-btn"));
  await run("toast close", ["bv:dismiss:toast:close-button"], click(".bv-toast .bv-close"), 400);
  await run("toast timeout", ["bv:dismiss:toast:timeout"], click("#toast-timeout"), 900);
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

for (engine of BROWSERS) {
  browser = await ENGINES[engine].launch();
  if (MODE === "behaviour") { await wiring(); await eventsAndCsp(); }
  if (MODE === "examples") { const { examples } = await import("./examples.mjs"); await examples({ browser, check, sleep }); }
  await browser.close();
}
console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
