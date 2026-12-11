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
  check(esm.keys === "bvBanner,bvFormat,bvLangPicker,bvTheme,bvThemeSwitch,bvToast,wire", `bv.mjs exports ${esm.keys}`);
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
    const [good, , bad] = document.querySelectorAll("#stats .doc-grid .bv-stat");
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

  // four states (#445)
  const demo = "#state-demo";
  const pick = (name) => page.locator(`#state-pick [data-state="${name}"]`).click();
  const panel = (sel) => page.locator(`${demo} > .bv-state ${sel}`);
  await pick("loading");
  const ld = await page.evaluate(() => { const d = document.getElementById("state-demo"); const h = d.querySelector("h3"); return { busy: d.getAttribute("aria-busy"), inert: [...d.children].filter((c) => !c.matches(".bv-state")).every((c) => c.inert), color: getComputedStyle(h).color, bg: getComputedStyle(h).backgroundImage.startsWith("linear-gradient"), status: d.querySelector(":scope > .bv-state")?.textContent }; });
  check(ld.busy === "true" && ld.inert && ld.bg && /rgba\(0, 0, 0, 0\)|transparent/.test(ld.color) && ld.status === "Loading", `loading: content painted as skeleton shapes, inert, aria-busy, "Loading" for screen readers (${ld.status})`);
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
  const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  check(wide[0] <= wide[1], `data page at phone width: no sideways page scroll (${wide[0]} <= ${wide[1]})`);
  await ctx.close();
}

// Screenshots of the data demo sections (scripts/gate-browser.sh shots): phone + desktop, light + dark -> /out/<section>-<scheme>-<size>.png
async function shots() {
  for (const scheme of ["light", "dark"]) for (const [size, vp] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1100, height: 900 } })) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(`${BASE}data.html`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    const shot = async (name, sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); await page.locator(sel).screenshot({ path: `/out/${name}-${scheme}-${size}.png` }); };
    await shot("format", "#format .doc-demo");
    await shot("stats", "#stats .doc-demo");
    await page.locator("#state-pick [data-state=error]").click();
    await shot("states", "#states .doc-demo");
    await page.locator("#state-pick [data-state=loading]").click();
    await shot("states-loading", "#state-demo");
    await page.locator("#big input[type=checkbox]").nth(2).check();
    await page.locator("#big .bv-th-sort", { hasText: "Score" }).click();
    await shot("table", "#tables .doc-demo");
    await ctx.close();
  }
}

for (engine of BROWSERS) {
  browser = await ENGINES[engine].launch();
  if (MODE === "behaviour") { await wiring(); await eventsAndCsp(); await dataParts(); }
  if (MODE === "shots") await shots();
  if (MODE === "examples") { const { examples } = await import("./examples.mjs"); await examples({ browser, check, sleep }); }
  await browser.close();
}
console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
