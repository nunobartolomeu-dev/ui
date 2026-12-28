// Component state tests (run inside scripts/gate-browser.sh behaviour, or alone: scripts/gate-browser.sh states): disabled, loading, focus,
// open/closed and hover, per component. docs/components.mjs (the completeness record) points at the check messages here.
// A state test compares computed styles before and after, so it fails when the kit has no rule for that state, not only when a class is missing.
import entries from "../docs/components.mjs";

let newPage;
let check;

// What a user can see of an element: its own paint plus ::before / ::after and the kit parts named in `also`.
const PROPS = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "borderTopStyle", "borderBottomColor", "outlineStyle", "outlineColor", "boxShadow", "transform", "translate", "filter", "opacity", "textDecorationLine", "textDecorationColor", "fill", "stroke"];
const look = (page, sel) => page.evaluate(([s, props]) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const out = {};
  for (const pseudo of ["", "::before", "::after"]) {
    const c = getComputedStyle(el, pseudo || null);
    if (pseudo && c.content === "none") continue;
    for (const p of props) out[pseudo + p] = c[p];
  }
  return out;
}, [sel, PROPS]);
const changed = (a, b) => (a && b ? [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]) : []);
const show = (keys) => keys.slice(0, 4).join(", ") || "nothing";
const away = (page) => page.mouse.move(0, 0);
const hoverOn = async (page, sel) => {
  await page.evaluate((s) => { document.querySelector(s).scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))); }, sel); // an anchored popover follows the scroll a frame later
  const b = await page.locator(sel).first().boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 2 });
};
/** Hover `sel` (with a real mouse) and return the properties that changed. */
const hoverDiff = async (page, sel, probe = sel) => {
  await away(page);
  const before = await look(page, probe);
  await hoverOn(page, sel);
  const after = await look(page, probe);
  if (!changed(before, after).length && await page.locator(sel).first().isEnabled()) console.log(`     no change; under the mouse: ${await page.evaluate(() => [...document.querySelectorAll(":hover")].pop()?.outerHTML.slice(0, 120))}`); // the cause, for the failure below
  await away(page);
  return changed(before, after);
};
const events = (page, prefix) => page.evaluate((p) => window.__ev.filter((e) => e.startsWith(p)), prefix);
const clearEvents = (page) => page.evaluate(() => { window.__ev.length = 0; });
/** Append markup to <main> and let bv.js wire it. */
const add = (page, html) => page.evaluate((h) => { const d = document.createElement("div"); d.id = "fixture"; d.innerHTML = h; document.getElementById("fixture")?.remove(); document.querySelector("main").prepend(d); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))); }, html);

// A disabled part must look different from an enabled one and must not react to the mouse.
async function disabledLook(page, name, off, on) {
  const [a, b] = [await look(page, off), await look(page, on)];
  check(changed(a, b).length > 0, `disabled ${name}: looks different from an enabled one (${show(changed(a, b))})`);
  const cur = await page.evaluate((s) => getComputedStyle(document.querySelector(s)).cursor, off);
  check(cur === "not-allowed", `disabled ${name}: not-allowed cursor (${cur})`);
  const h = await hoverDiff(page, off);
  check(h.length === 0, `disabled ${name}: hover changes nothing (${show(h)})`);
}

// ---- disabled: combobox, segment, tab, menu item, chip, tick, property row ----
async function disabled() {
  let { ctx, page } = await newPage("components/combo.html");
  const DIS = "#combo-disabled input";
  await disabledLook(page, "combobox", DIS, "#cat");
  await hoverOn(page, DIS); await page.mouse.down(); await page.mouse.up(); await page.keyboard.type("s"); await page.keyboard.press("ArrowDown");
  const c = await page.evaluate((s) => { const i = document.querySelector(s); i.focus(); return { focused: document.activeElement === i, value: i.value, open: i.getAttribute("aria-expanded"), hidden: i.closest(".bv-combo").querySelector("ul").hidden }; }, DIS);
  check(!c.focused && c.value === "Soups" && c.open === "false" && c.hidden && (await events(page, "bv:select")).length === 0, `disabled combobox: click and typing do nothing, the list stays closed (${JSON.stringify(c)})`);
  const inv = await page.evaluate(() => { const probe = document.createElement("i"); probe.style.color = "var(--bv-danger)"; document.body.append(probe); const want = getComputedStyle(probe).color; probe.remove(); const i = document.querySelector("#combo-invalid input"); const msg = document.getElementById(i.getAttribute("aria-describedby")); return { invalid: i.getAttribute("aria-invalid"), border: getComputedStyle(i).borderTopColor, want, msg: msg?.textContent.trim() }; });
  check(inv.invalid === "true" && inv.border === inv.want && !!inv.msg, `invalid combobox: danger outline and a described message (${JSON.stringify(inv)})`);
  await ctx.close();

  ({ ctx, page } = await newPage("components/seg.html"));
  await add(page, `<div class="bv-group" role="group" aria-label="V" data-bv-single id="g"><button class="bv-btn" type="button" aria-pressed="true">A</button><button class="bv-btn" type="button" aria-pressed="false" disabled>B</button><button class="bv-btn" type="button" aria-pressed="false" aria-disabled="true">C</button><button class="bv-btn" type="button" aria-pressed="false">D</button></div>
    <div class="bv-tabs" role="tablist" aria-label="T" id="t"><button class="bv-tab" role="tab" type="button" aria-selected="true" aria-controls="tp1">A</button><button class="bv-tab" role="tab" type="button" aria-selected="false" disabled>B</button><button class="bv-tab" role="tab" type="button" aria-selected="false" aria-disabled="true" aria-controls="tp3">C</button><button class="bv-tab" role="tab" type="button" aria-selected="false" aria-controls="tp4">D</button></div>
    <div id="tp1" role="tabpanel">1</div><div id="tp3" role="tabpanel" hidden>3</div><div id="tp4" role="tabpanel" hidden>4</div>
    <div class="bv-seg" role="radiogroup" aria-label="S" id="s"><button type="button" role="radio" aria-checked="true">A</button><button type="button" role="radio" aria-checked="false" disabled>B</button><button type="button" role="radio" aria-checked="false" aria-disabled="true">C</button><button type="button" role="radio" aria-checked="false">D</button></div>`);
  for (const [name, id] of [["segment", "#g"], ["tab", "#t"], ["segmented control option", "#s"]]) for (const [how, n] of [["disabled", 2], ["aria-disabled", 3]]) await disabledLook(page, `${name} (${how})`, `${id} > :nth-child(${n})`, `${id} > :nth-child(4)`);
  await clearEvents(page);
  for (const sel of ["#g > :nth-child(2)", "#g > :nth-child(3)", "#t > :nth-child(2)", "#t > :nth-child(3)"]) { await hoverOn(page, sel); await page.mouse.down(); await page.mouse.up(); }
  const st = await page.evaluate(() => ({ g: [...document.querySelectorAll("#g > *")].map((b) => b.getAttribute("aria-pressed")).join(), t: [...document.querySelectorAll("#t > *")].map((b) => b.getAttribute("aria-selected")).join(), p3: document.getElementById("tp3").hidden }));
  check(st.g === "true,false,false,false" && st.t === "true,false,false,false" && st.p3 && (await events(page, "bv:select")).length === 0, `disabled segment and tab: a click selects nothing (${JSON.stringify(st)})`);
  for (const [name, id, attr] of [["segment", "#g", "aria-pressed"], ["tab", "#t", "aria-selected"]]) {
    await page.focus(`${id} > :nth-child(1)`); await page.keyboard.press("ArrowRight");
    const r = await page.evaluate(([i, a]) => [document.activeElement.textContent, document.querySelector(`${i} > [${a}="true"]`).textContent], [id, attr]);
    check(r.join() === "D,D", `disabled ${name}: arrow keys skip it (focus ${r[0]}, selected ${r[1]})`);
  }
  await ctx.close();

  ({ ctx, page } = await newPage("components/menu.html"));
  await add(page, `<button class="bv-btn" type="button" popovertarget="mm">Open</button><div class="bv-menu" id="mm" popover role="menu"><button role="menuitem" type="button">Edit</button><button role="menuitem" type="button" disabled>Share</button><button role="menuitem" type="button" aria-disabled="true">Move</button><a role="menuitem" aria-disabled="true" href="#gone">Link</a><button role="menuitem" type="button" class="bv-menu__danger" aria-disabled="true">Delete</button><button role="menuitem" type="button">Copy</button></div>`);
  await page.click("[popovertarget=mm]");
  await page.waitForFunction(() => document.activeElement?.textContent === "Edit");
  for (const [how, n] of [["disabled", 2], ["aria-disabled", 3], ["aria-disabled link", 4], ["aria-disabled danger", 5]]) await disabledLook(page, `menu item (${how})`, `#mm > :nth-child(${n})`, "#mm > :nth-child(6)");
  await clearEvents(page);
  for (const n of [2, 3, 4, 5]) { if (!(await page.locator("#mm").isVisible())) break; await hoverOn(page, `#mm > :nth-child(${n})`); await page.mouse.down(); await page.mouse.up(); }
  const m = await page.evaluate(() => ({ open: document.getElementById("mm").matches(":popover-open"), hash: location.hash }));
  check(m.open && m.hash === "" && (await events(page, "bv:select")).length === 0, `disabled menu item: a click picks nothing, follows no link and keeps the menu open (${JSON.stringify(m)})`);
  await page.focus("#mm > :nth-child(1)"); await page.keyboard.press("ArrowDown");
  check(await page.evaluate(() => document.activeElement.textContent) === "Copy", "disabled menu item: arrow keys skip it");
  await ctx.close();

  ({ ctx, page } = await newPage("components/dense.html"));
  await add(page, `<div class="bv-chips" role="group" aria-label="F" data-bv-single id="c"><button class="bv-chip" type="button" aria-pressed="true">A</button><button class="bv-chip" type="button" aria-pressed="false" disabled>B</button><button class="bv-chip" type="button" aria-pressed="false" aria-disabled="true">C</button><button class="bv-chip" type="button" aria-pressed="false">D</button></div>
    <ul class="bv-rows"><li class="bv-row"><button class="bv-row__tick" id="k1" type="button" aria-pressed="false" aria-label="a" disabled></button><a class="bv-row__main" href="#x"><span class="bv-row__title">Locked</span></a></li><li class="bv-row"><button class="bv-row__tick" id="k2" type="button" aria-pressed="false" aria-label="b"></button><a class="bv-row__main" href="#x"><span class="bv-row__title">Open</span></a></li></ul>
    <div class="bv-props"><button class="bv-prop" id="r1" type="button" disabled><span class="bv-prop__label">Due</span><span class="bv-prop__value">Today</span></button><button class="bv-prop" id="r2" type="button"><span class="bv-prop__label">Due</span><span class="bv-prop__value">Today</span></button></div>`);
  await disabledLook(page, "chip (disabled)", "#c > :nth-child(2)", "#c > :nth-child(4)");
  await disabledLook(page, "chip (aria-disabled)", "#c > :nth-child(3)", "#c > :nth-child(4)");
  await disabledLook(page, "row tick", "#k1", "#k2");
  await disabledLook(page, "property row", "#r1", "#r2");
  await page.focus("#c > :nth-child(1)"); await page.keyboard.press("ArrowRight");
  check(await page.evaluate(() => document.activeElement.textContent) === "D", "disabled chip: arrow keys skip it");
  await ctx.close();
}

// ---- loading: chart, data table, field, chat ----
async function loading() {
  let { ctx, page } = await newPage("components/chart.html");
  const fig = `<figure class="bv-chart" data-type="bar" id="lc" LOAD><figcaption>Cooks</figcaption><table><thead><tr><th scope="col">Month</th><th scope="col">Cooks</th></tr></thead><tbody><tr><td>Jan</td><td>12</td></tr><tr><td>Feb</td><td>18</td></tr></tbody></table></figure>`;
  const chart = () => page.evaluate(() => { const f = document.getElementById("lc"); const svg = f.querySelector(".bv-chart__svg"); const bar = f.querySelector(".bv-chart__bar"); const lg = f.querySelector(".bv-chart__legend"); return { h: Math.round(f.getBoundingClientRect().height), svg: Math.round(svg?.getBoundingClientRect().height ?? 0), skeleton: svg ? getComputedStyle(svg).backgroundImage.includes("gradient") : false, bar: bar ? getComputedStyle(bar).visibility : "none", inert: !!f.querySelector(".bv-chart__toggle").closest("[inert]"), plotInert: !!f.querySelector(".bv-chart__plot").closest("[inert]"), busy: f.getAttribute("aria-busy"), status: f.querySelector("[role=status]")?.textContent ?? "", legend: !!lg }; });
  await add(page, fig.replace("LOAD", 'data-bv-state="loading"'));
  let s = await chart();
  check(s.skeleton && s.bar === "hidden" && s.svg > 40 && s.busy === "true" && s.status === "Loading", `chart loading: the plot is a skeleton of its real size, no marks show, "Loading" is announced (${JSON.stringify(s)})`);
  check(s.inert && s.plotInert, `chart loading: "View as table" and the marks cannot be used (${s.inert}, ${s.plotInert})`);
  const h = s.h;
  await page.evaluate(() => document.getElementById("lc").removeAttribute("data-bv-state"));
  await page.waitForTimeout(100);
  s = await chart();
  check(!s.skeleton && s.bar === "visible" && !s.inert && s.busy === null && Math.abs(s.h - h) <= 1, `chart loading: removing it shows the chart with no jump (${h} -> ${s.h}px, ${JSON.stringify(s)})`);
  await page.locator("#lc .bv-chart__toggle").click();
  check(await page.locator("#lc table").isVisible(), "chart loading: afterwards View as table works");
  // set again on a drawn chart (a refresh)
  await page.evaluate(() => { const f = document.getElementById("lc"); f.querySelector(".bv-chart__toggle").click(); f.dataset.bvState = "loading"; });
  await page.waitForTimeout(100);
  s = await chart();
  check(s.skeleton && s.inert && s.bar === "hidden", `chart loading: a drawn chart goes back to the skeleton on a refresh (${JSON.stringify(s)})`);
  await ctx.close();

  ({ ctx, page } = await newPage("components/list.html"));
  await add(page, `<div class="bv-datatable" id="ld" data-sortable data-filter data-page-size="2" data-bv-state="loading"><div class="bv-table-wrap"><table class="bv-table"><thead><tr><th>Name</th><th class="bv-num">Qty</th></tr></thead><tbody><tr><td>B</td><td>2</td></tr><tr><td>A</td><td>1</td></tr><tr><td>C</td><td>3</td></tr></tbody></table></div></div>`);
  const table = () => page.evaluate(() => { const r = document.getElementById("ld"); const td = r.querySelector("tbody td"); return { skeleton: getComputedStyle(td).backgroundImage.includes("gradient"), color: getComputedStyle(td).color, live: [...r.querySelectorAll("button, input")].filter((b) => !b.closest("[inert]")).length, controls: r.querySelectorAll("button, input").length, status: [...r.querySelectorAll(":scope > .bv-state")].map((x) => x.textContent).join(), h: Math.round(r.getBoundingClientRect().height) }; });
  const t = await table();
  check(t.skeleton && t.color === "rgba(0, 0, 0, 0)" && t.status === "Loading", `data table loading: the cells are skeletons and "Loading" is announced (${JSON.stringify(t)})`);
  check(t.controls >= 4 && t.live === 0, `data table loading: sort, filter and pager cannot be used (${t.live} of ${t.controls} still live)`);
  await page.evaluate(() => document.getElementById("ld").removeAttribute("data-bv-state"));
  await page.waitForTimeout(100);
  const t2 = await table();
  await page.locator("#ld .bv-th-sort").first().click();
  check(!t2.skeleton && t2.live === t2.controls && Math.abs(t2.h - t.h) <= 1 && await page.locator("#ld tbody td").first().textContent() === "A", `data table loading: removing it brings the rows back with no jump, sorting works (${t.h} -> ${t2.h}px)`);
  await ctx.close();

  ({ ctx, page } = await newPage("components/form.html"));
  await add(page, `<div class="bv-field" id="lf"><label for="lfi">Address</label><input id="lfi" value="rita"><span class="bv-hint">Checking</span></div>`);
  const field = () => page.evaluate(() => { const f = document.getElementById("lf"); const c = getComputedStyle(f.querySelector("label"), "::after"); return { spinner: c.content !== "none" && c.borderTopStyle === "solid" && c.animationName === "bv-spin" && c.borderTopColor !== c.borderBottomColor, h: f.getBoundingClientRect().height, dur: c.animationDuration }; });
  const f0 = await field();
  await page.evaluate(() => document.getElementById("lf").setAttribute("aria-busy", "true"));
  const f1 = await field();
  check(!f0.spinner && f1.spinner, `field loading: aria-busy="true" shows a spinner beside the label (${JSON.stringify(f1)})`);
  check(Math.abs(f0.h - f1.h) < 0.5, `field loading: the field does not move (${f0.h} -> ${f1.h}px)`);
  await page.locator("#lfi").fill("rui");
  check(await page.locator("#lfi").inputValue() === "rui", "field loading: the field can still be edited");
  await ctx.close();

  ({ ctx, page } = await newPage("components/chat.html"));
  await add(page, `<div class="bv-chat"><ol class="bv-chat__list" aria-label="M"><li class="bv-msg bv-msg--mine" id="sent"><div class="bv-msg__body"><p class="bv-msg__bubble">Hi</p><span class="bv-msg__meta">09:45</span></div></li><li class="bv-msg bv-msg--mine" id="sending" aria-busy="true"><div class="bv-msg__body"><p class="bv-msg__bubble">Hi</p><span class="bv-msg__meta">Sending</span></div></li></ol></div>`);
  const d = changed(await look(page, "#sent .bv-msg__bubble"), await look(page, "#sending .bv-msg__bubble"));
  check(d.includes("backgroundColor") && d.includes("borderTopStyle"), `chat sending: the bubble looks unsent, not by colour alone (${show(d)})`);
  const q = await page.evaluate(() => { const m = getComputedStyle(document.querySelector("#sending .bv-msg__meta"), "::before"); return { spin: m.content !== "none" && m.animationName === "bv-spin", sentSpin: getComputedStyle(document.querySelector("#sent .bv-msg__meta"), "::before").content !== "none" }; });
  check(q.spin && !q.sentSpin, "chat sending: a spinner turns beside the word until it is sent");
  await ctx.close();
}

// ---- focus rings reached with the keyboard, and open/closed ----
/** Tab from just before `sel` onto it and read its ring. */
const ring = async (page, sel) => {
  await page.focus(sel); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
  return page.evaluate((s) => {
    const el = document.querySelector(s); const c = getComputedStyle(el);
    const probe = document.createElement("i"); probe.style.color = "var(--bv-focus)"; el.parentElement.append(probe); const want = getComputedStyle(probe).color; probe.remove();
    const outline = c.outlineStyle !== "none" && Number.parseFloat(c.outlineWidth) >= 2 && c.outlineColor === want;
    return { on: document.activeElement === el && el.matches(":focus-visible"), ring: outline || (c.boxShadow.includes(want) && c.borderTopColor === want), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}`, want };
  }, sel);
};
async function focusAndOpen() {
  const FOCUS = [
    ["focus alert", "components/alert.html", "#banners .bv-close", "dismiss cross"],
    ["focus disclosure", "components/disclosure.html", ".bv-disclosure > summary", "summary"], ["focus disclosure", "components/disclosure.html", ".bv-carousel__dots > button:nth-child(2)", "carousel dot"],
    ["focus list", "data.html", "#paged .bv-th-sort", "sort header"], ["focus list", "components/list.html", "#dense-demo .bv-list__actions .bv-btn", "row action"], ["focus list", "components/list.html", "a.bv-list__item", "row link"],
    ["focus fab", "components/fab.html", ".bv-fab > .bv-btn", "button"],
    ["focus chat", "templates.html", ".bv-chat__composer textarea", "composer"], ["focus chat", "templates.html", "[popovertarget=msg-menu]", "message actions"],
  ];
  for (const [comp, url, sel, what] of FOCUS) {
    const { ctx, page } = await newPage(url);
    const r = await ring(page, sel);
    check(r.on && r.ring, `${comp}: ${what} shows the focus ring (${JSON.stringify(r)})`);
    await ctx.close();
  }
  let { ctx, page } = await newPage("components/alert.html");
  await page.click("#toast-undo");
  const act = ".bv-toast button:not(.bv-close)";
  await page.waitForSelector(act);
  const r = await ring(page, act);
  check(r.on && r.ring, `focus alert: toast action shows the focus ring (${JSON.stringify(r)})`);
  await ctx.close();

  ({ ctx, page } = await newPage("components/disclosure.html"));
  const second = page.locator(".bv-disclosure").filter({ hasText: "Who can see my recipes?" }).first();
  const body = second.locator(".bv-disclosure__body");
  const mark = () => second.locator("summary").evaluate((e) => { const c = getComputedStyle(e, "::after"); const b = getComputedStyle(e, "::before"); return [c.rotate, c.transform, c.content, b.rotate, b.transform, b.content].join("|"); });
  const [closed, m0] = [await body.isVisible(), await mark()];
  await second.locator("summary").click(); await away(page);
  const [open, m1] = [await body.isVisible(), await mark()];
  await second.locator("summary").click(); await away(page);
  check(!closed && open && m0 !== m1 && !(await body.isVisible()) && await mark() === m0, `open/closed disclosure: a click opens and closes it, and the marker turns (${m0} -> ${m1})`);
  const cur = () => page.evaluate(() => [...document.querySelectorAll(".bv-carousel__dots > button")].map((b) => b.getAttribute("aria-current") === "true").indexOf(true));
  const c0 = await cur();
  await page.locator(".bv-carousel__dots > button").last().click();
  await page.waitForFunction(() => document.querySelector(".bv-carousel__dots > button:last-child").getAttribute("aria-current") === "true", null, { timeout: 3000 }).catch(() => {});
  check(c0 === 0 && await cur() === await page.locator(".bv-carousel__dots > button").count() - 1, `open/closed disclosure: a carousel dot becomes the current one (${c0} -> ${await cur()})`);
  await ctx.close();
}

// ---- hover: every interactive part reacts to the mouse. [component, page, hovered part, probe (default: the same part), setup] ----
const HOVER = [
  ["hover button", "components/button.html", "main .bv-btn:not(.bv-btn--primary, .bv-btn--danger, [aria-pressed=true], :disabled)"], ["hover button", "components/button.html", "main .bv-btn--primary:not([aria-busy])"], ["hover button", "components/button.html", "main .bv-btn--danger"],
  ["hover button", "forms.html", ".bv-btn--quiet"], ["hover button", "forms.html", ".bv-btn--quiet-danger"], ["hover button", "components/list.html", "#dense-demo .bv-btn--ghost"], ["hover button", "components/alert.html", "#banners .bv-close"],
  ["hover card", "components/card.html", "a.bv-card--interactive"],
  ["hover form", "forms.html", "#f1"], ["hover form", "forms.html", "#f3"], ["hover form", "forms.html", "#f5"], ["hover form", "forms.html", "input[type=checkbox]:not(.bv-switch, :checked, :disabled)"], ["hover form", "forms.html", "input[type=radio]:not(:checked)"],
  ["hover form", "forms.html", ".bv-switch:not(:checked)"], ["hover form", "forms.html", ".bv-choice:not(:has(:checked))"], ["hover form", "components/combo.html", ".bv-stepper > .bv-btn"],
  ["hover combo", "components/combo.html", "#cat"], ["hover combo", "components/combo.html", "#cat-list > [data-value=rent]", undefined, (page) => page.click("#cat")],
  ["hover seg", "components/seg.html", ".bv-group > .bv-btn:not([aria-pressed=true])"], ["hover seg", "components/seg.html", ".bv-tab:not([aria-selected=true])"], ["hover seg", "components/settings.html", ".bv-seg > button:not([aria-checked=true])"],
  ["hover menu", "components/menu.html", "#menu-demo > button:nth-of-type(2)", undefined, (page) => page.click("[popovertarget=menu-demo]")], ["hover menu", "components/menu.html", "#menu-demo > .bv-menu__danger", undefined, (page) => page.click("[popovertarget=menu-demo]")],
  ["hover fab", "components/fab.html", ".bv-fab > .bv-btn"],
  ["hover disclosure", "components/disclosure.html", ".bv-disclosure > summary"], ["hover disclosure", "components/disclosure.html", ".bv-carousel__dots > button:not([aria-current=true])"],
  ["hover list", "components/list.html", "a.bv-list__item:not([aria-current])"], ["hover list", "components/list.html", "a.bv-list__main"], ["hover list", "components/list.html", ".bv-table tbody tr"], ["hover list", "data.html", "#paged .bv-th-sort"],
  ["hover chart", "charts.html", "figure[data-select] .bv-chart__pt", "figure[data-select] .bv-chart__pt .bv-chart__hit"],
  ["hover swatch", "components/swatch.html", ".bv-swatch[aria-pressed=false]:not(:disabled)"],
  ["hover settings", "components/settings.html", ".bv-lang__btn"], ["hover settings", "components/settings.html", ".bv-lang__list > [role=option][aria-selected=false]", undefined, (page) => page.click(".bv-lang__btn")], ["hover settings", "templates.html", "a.bv-setting, button.bv-setting"],
  ["hover shell", "components/shell.html", ".bv-app__nav-item:not([aria-current])"], ["hover shell", "components/shell.html", ".bv-app__collapse"],
  ["hover dense", "templates/tasks.html", "#day .bv-row__tick[aria-pressed=false]"], ["hover dense", "templates/tasks.html", "#day .bv-row__main"], ["hover dense", "templates/tasks.html", "#filters .bv-chip[aria-pressed=false]", undefined, (page) => page.click("[data-view-link=agenda]")], ["hover dense", "components/dense.html", "button.bv-prop"],
  ["hover dense", "components/dense.html", "summary.bv-fold__head"],
  ["hover daystrip", "components/daystrip.html", ".bv-daystrip__day[aria-pressed=false]"],
];
// These answer the mouse and show their selected state, but do not change again while the button is held down (found 2026-12-28, open task for the kit).
// The list may only get shorter: a new part needs a pressed look, and a part that got one has to leave the list.
const NO_PRESS = new Set(["#f3", ".bv-switch:not(:checked)", ".bv-choice:not(:has(:checked))", ".bv-group > .bv-btn:not([aria-pressed=true])", ".bv-tab:not([aria-selected=true])", ".bv-seg > button:not([aria-checked=true])",
  ".bv-disclosure > summary", ".bv-carousel__dots > button:not([aria-current=true])", "a.bv-list__item:not([aria-current])", "a.bv-list__main", ".bv-table tbody tr", "#paged .bv-th-sort", "figure[data-select] .bv-chart__pt",
  ".bv-lang__btn", ".bv-lang__list > [role=option][aria-selected=false]", "a.bv-setting, button.bv-setting", ".bv-app__nav-item:not([aria-current])", ".bv-app__collapse", "#day .bv-row__tick[aria-pressed=false]", "#day .bv-row__main",
  "#filters .bv-chip[aria-pressed=false]", "button.bv-prop", "summary.bv-fold__head", ".bv-daystrip__day[aria-pressed=false]"]);
/** Where the element, its parent and its next sibling sit, transforms left out: hover may lift a part, never move the layout. */
const place = (page) => page.evaluate(() => { const e = document.querySelector("[data-hv]"); return [e, e.parentElement, e.nextElementSibling].map((x) => (x instanceof HTMLElement ? [x.offsetLeft, x.offsetTop, x.offsetWidth, x.offsetHeight].join(",") : "-")).join(" "); });
async function hover(scheme) {
  // the list of interactive parts is docs/components.mjs: a component recorded with a hover state needs a row here
  const missing = entries.filter((e) => e.complete.states.hover && !e.complete.states.hover.startsWith("n/a") && !HOVER.some(([c]) => c === `hover ${e.id}`)).map((e) => e.id);
  check(missing.length === 0, `hover: every component with a hover state in docs/components.mjs is hovered here (missing: ${missing.join() || "none"})`);
  let page;
  let ctx;
  let here = "";
  for (const [comp, url, sel, probe, setup] of HOVER) {
    if (url !== here || setup) { await ctx?.close(); ({ ctx, page } = await newPage(url, { width: 1280, height: 900 })); await page.emulateMedia({ colorScheme: scheme }); here = setup ? "" : url; }
    // the first visible match, marked so that every look() reads the same element
    const found = await page.locator(sel).filter({ visible: !setup }).first().count();
    if (!found) { check(false, `${comp}: ${sel} is on ${url}`); continue; }
    try {
      await setup?.(page);
      await page.evaluate(() => { for (const x of document.querySelectorAll("[data-hv]")) x.removeAttribute("data-hv"); });
      await page.locator(sel).filter({ visible: true }).first().evaluate((e) => e.setAttribute("data-hv", ""));
      const d = await hoverDiff(page, "[data-hv]", probe ?? "[data-hv]");
      check(d.length > 0, `${comp}: ${sel} changes under the mouse, ${scheme} (${show(d)})`);
      const at = await place(page);
      await hoverOn(page, "[data-hv]");
      const over = await place(page);
      const hovered = await look(page, probe ?? "[data-hv]");
      await page.mouse.down();
      const press = changed(hovered, await look(page, probe ?? "[data-hv]"));
      await away(page); await page.mouse.up(); // let go elsewhere: no click
      await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }); // Firefox shows no :active on a checkbox pressed while a text field still has the focus
      check(press.length > 0 !== NO_PRESS.has(sel), `${comp}: ${sel} ${NO_PRESS.has(sel) ? "is in NO_PRESS because it does not change" : "changes again"} while pressed, ${scheme} (${show(press)})`);
      check(at === over, `${comp}: ${sel} stays in place under the mouse, ${scheme} (${at} -> ${over})`);
    } catch (e) { check(false, `${comp}: ${sel}, ${scheme}: ${e.message.split("\n")[0]}`); }
  }
  await ctx?.close();
}

// ---- #566: a part that is already pressed, selected, checked or current still answers the mouse, stays readable, and does not when disabled ----
const SELECTED = `<div class="bv-tabs" role="tablist" aria-label="T"><button class="bv-tab" role="tab" type="button" aria-selected="true" data-s="tab">A</button><button class="bv-tab" role="tab" type="button" aria-selected="true" disabled data-off="tab">B</button></div>
  <button class="bv-chip" type="button" aria-pressed="true" data-s="chip">A</button><a class="bv-chip" href="#x" aria-current="page" data-s="current chip">A</a><button class="bv-chip" type="button" aria-pressed="true" disabled data-off="chip">A</button>
  <div class="bv-group" role="group" aria-label="G"><button class="bv-btn" type="button" aria-pressed="true" data-s="group button">A</button><button class="bv-btn" type="button" aria-pressed="true" data-s="group button, own colours" data-own>A</button><button class="bv-btn" type="button" aria-pressed="true" disabled data-off="group button">B</button></div>
  <button class="bv-btn" type="button" aria-pressed="true" data-s="button">A</button><button class="bv-btn bv-btn--ghost" type="button" aria-pressed="true" data-s="ghost button">A</button><button class="bv-btn bv-btn--quiet" type="button" aria-pressed="true" data-s="quiet button">A</button><button class="bv-btn" type="button" aria-pressed="true" disabled data-off="button">A</button>
  <div class="bv-seg" role="radiogroup" aria-label="S"><button type="button" role="radio" aria-checked="true" data-s="seg">A</button><button type="button" role="radio" aria-checked="true" disabled data-off="seg">B</button></div>
  <div class="bv-header__nav"><a href="#x" aria-current="page" data-s="header link">A</a></div>
  <div class="bv-list"><a class="bv-list__item" href="#x" aria-current="page" data-s="list row">A</a></div>
  <ul class="bv-combo__list" role="listbox" aria-label="C"><li role="option" aria-selected="true" data-s="combo option">A</li><li role="option" aria-selected="false" data-active data-s="active combo option">A</li></ul>
  <button class="bv-daystrip__day" type="button" aria-pressed="true" data-s="day">1</button>
  <button class="bv-swatch" type="button" data-color="#e63946" aria-label="Red" aria-pressed="true" data-s="swatch"></button>
  <input type="checkbox" checked aria-label="c" data-s="checkbox"><input type="checkbox" aria-label="c" data-mixed data-s="mixed checkbox"><input type="radio" checked aria-label="r" data-s="radio"><input class="bv-switch" type="checkbox" role="switch" checked aria-label="s" data-s="switch">
  <input type="checkbox" checked disabled aria-label="c" data-off="checkbox"><input class="bv-switch" type="checkbox" role="switch" checked disabled aria-label="s" data-off="switch">
  <div class="bv-carousel__dots"><button type="button" aria-label="1" aria-current="true" data-s="carousel dot"></button></div>
  <div class="bv-row"><button class="bv-row__tick" type="button" aria-label="Done" aria-pressed="true" data-s="tick"></button><button class="bv-row__tick" type="button" aria-label="Done" aria-pressed="true" disabled data-off="tick"></button></div>`;
/** Contrast of an element's mark (its text, a ::after mark) on its fill, both as painted; null when it has no solid fill of its own. */
const contrast = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s); const tick = el.matches(".bv-row__tick"); const box = el.matches("input:not(.bv-switch)");
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const x = cv.getContext("2d", { willReadFrequently: true });
  const px = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
  const lum = (p) => { const [r, g, b] = p.map((v) => { const n = v / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bg = px(getComputedStyle(el, tick ? "::before" : null).backgroundColor); if (bg[3] < 255) return null;
  const fg = px(tick ? getComputedStyle(el, "::after").borderRightColor : box ? getComputedStyle(el, "::after").backgroundColor : getComputedStyle(el).color);
  const [a, b] = [lum(bg), lum(fg)]; return { ratio: Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100, need: tick || box ? 3 : 4.5 };
}, sel);
async function selectedHover(scheme) {
  const one = async (page, name, sel) => {
    const d = await hoverDiff(page, sel);
    check(d.length > 0, `selected hover: ${name} changes under the mouse, ${scheme} (${show(d)})`);
    await page.evaluate((s) => { for (const x of document.querySelectorAll("[data-hv]")) x.removeAttribute("data-hv"); document.querySelector(s).setAttribute("data-hv", ""); }, sel);
    const at = await place(page); await hoverOn(page, sel); const [over, c] = [await place(page), await contrast(page, sel)]; await away(page);
    check(at === over, `selected hover: ${name} stays in place, ${scheme} (${at} -> ${over})`);
    if (c && !/switch|swatch/.test(name)) check(c.ratio >= c.need, `selected hover: ${name} stays readable, ${scheme} (${c.ratio}, needs ${c.need})`);
    return c;
  };
  let { ctx, page } = await newPage("components/button.html", { width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: scheme });
  await add(page, SELECTED);
  await page.evaluate(() => { document.querySelector("[data-mixed]").indeterminate = true; const o = document.querySelector("[data-own]"); o.style.setProperty("--bv-btn-bg", "#000"); o.style.setProperty("--bv-btn-fg", "#fff"); });
  const names = await page.evaluate(() => [...document.querySelectorAll("#fixture [data-s]")].map((e) => e.dataset.s));
  const off = await page.evaluate(() => [...document.querySelectorAll("#fixture [data-off]")].map((e) => e.dataset.off));
  check(names.length === 21 && off.length === 8, `selected hover: the list of parts is complete (${names.length} parts, ${off.length} disabled)`);
  let read = 0;
  for (const n of names) if (await one(page, n, `[data-s="${n}"]`)) read++;
  check(read >= 14, `selected hover: contrast was read on the filled parts, ${scheme} (${read})`);
  for (const n of off) { const d = await hoverDiff(page, `[data-off="${n}"]`); check(d.length === 0, `selected hover: disabled ${n} does not change, ${scheme} (${show(d)})`); }
  await ctx.close();
  for (const [what, width] of [["sidebar", 1280], ["phone tab bar", 390]]) {
    ({ ctx, page } = await newPage("components/button.html", { width, height: 900 }));
    await page.emulateMedia({ colorScheme: scheme });
    // the first item is made the current one: the page's own item can sit below the window's edge, out of reach of the mouse
    const has = await page.evaluate(() => { const all = [...document.querySelectorAll(".bv-app__nav-item")]; const e = all.find((x) => x.checkVisibility({ visibilityProperty: true })); for (const x of all) x.removeAttribute("aria-current"); e?.setAttribute("aria-current", "page"); e?.setAttribute("data-nav", ""); return !!e; });
    check(has, `selected hover: ${what} has a visible current item`);
    if (has) await one(page, `current item, ${what}`, "[data-nav]");
    await ctx.close();
  }
}

// ---- #567: a part the kit disables or replaces while it has the focus hands it on, never to <body> ----
async function focusStays() {
  /** Where the focus is: a short name for the message. */
  const at = (page) => page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? "body" : a.id || a.getAttribute("aria-label") || a.textContent.trim().slice(0, 30) || a.className; });
  const is = async (page, want, what) => { const f = await at(page); check(f === want, `focus stays: ${what} (${f}, want ${want})`); };
  let { ctx, page } = await newPage("components/combo.html");
  /** The group has the focus, and shows it (keyboard) or not (mouse). */
  const ring = async (page, sel, want, what) => {
    const r = await page.evaluate((q) => { const e = document.querySelector(q); return { has: document.activeElement === e, ring: e.matches(":focus-visible") && getComputedStyle(e).outlineStyle !== "none" }; }, sel);
    check((r.has || !want) && r.ring === want, `focus stays: ${what} (has it: ${r.has}, visible: ${r.ring}, want ${want})`);
  };
  /** Counts form submits, and every frame in which <body> has the focus. */
  const watch = (page) => page.evaluate(() => {
    const w = /** @type {any} */ (window); w.sent = 0; w.lost = 0; w.watching = true;
    document.addEventListener("submit", (e) => { e.preventDefault(); w.sent++; });
    const look = () => { if (w.watching && document.activeElement === document.body) w.lost++; requestAnimationFrame(look); }; look();
  });
  const quiet = async (page, what) => {
    const r = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => { const w = /** @type {any} */ (window); w.watching = false; done([w.sent, w.lost]); }))));
    check(r[0] === 0 && r[1] === 0, `focus stays: ${what}: no form sent, never on <body> (sent ${r[0]}, frames on body ${r[1]})`);
  };
  await add(page, `<form id="fm"><div class="bv-stepper" id="st"><button class="bv-btn" type="button" data-bv-step="-1" id="less">-</button><input class="bv-input" type="number" id="num" value="1" min="0" max="2" aria-label="N"><button class="bv-btn" type="button" data-bv-step="1" id="more">+</button></div><button id="send">Send</button></form>`);
  const val = async (want, what) => { const v = await page.inputValue("#num"); check(v === want, `focus stays: ${what} (${v}, want ${want})`); };
  await page.focus("#more"); await watch(page); await page.keyboard.press("Enter");
  await ring(page, "#st", true, "stepper at its maximum: the stepper itself, visibly");
  await page.getByRole("group", { name: "N", exact: true }).and(page.locator("#st")).waitFor({ timeout: 2000 });
  await page.keyboard.press("Enter"); await val("2", "a second Enter does not undo the step up");
  await page.keyboard.press("Tab"); await is(page, "less", "Tab goes on from the stepper to its first working part");
  await page.keyboard.press("Enter"); await is(page, "less", "stepper between its limits: the same button");
  await page.keyboard.press("Enter"); await ring(page, "#st", true, "stepper at its minimum: the stepper itself, visibly");
  await page.keyboard.press("Enter"); await val("0", "a second Enter does not undo the step down");
  await page.keyboard.press("Tab"); await is(page, "num", "Tab goes on from the stepper to its field");
  await page.focus("#more"); for (let i = 0; i < 4; i++) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter"); await val("2", "Enter held on the stepper stops at the maximum");
  await quiet(page, "stepper by keyboard");
  await page.click("#less"); await page.click("#less"); await val("0", "stepper by mouse reaches its minimum");
  await ring(page, "#st", false, "stepper at its limit by mouse: no focus ring");
  const set = (k, v) => page.evaluate(([key, val]) => { const i = document.getElementById("num"); i[key] = val; i.dispatchEvent(new Event("input", { bubbles: true })); }, [k, v]);
  await page.focus("#less"); await set("min", "2");
  await is(page, "st", "stepper with one possible value: the stepper itself");
  await set("min", "0"); await page.focus("#less"); await set("disabled", true);
  await is(page, "st", "stepper switched off: the stepper itself");
  await ctx.close();

  ({ ctx, page } = await newPage("data.html"));
  const [prev, next] = [page.locator("#paged .bv-pager button").first(), page.locator("#paged .bv-pager button").last()];
  await next.focus(); await watch(page);
  for (let i = 0; i < 12; i++) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  check(await next.isDisabled(), "focus stays: Enter held on Next stops at the last page");
  await ring(page, "#paged .bv-pager", true, "pager on its last page: the pager itself, visibly");
  await page.keyboard.press("Enter"); check(await next.isDisabled(), "focus stays: a second Enter on the last page does not go back");
  await page.keyboard.press("Tab"); check(await prev.evaluate((b) => b === document.activeElement), `focus stays: Tab goes on from the pager to Previous (${await at(page)})`);
  for (let i = 0; i < 12 && !(await prev.isDisabled()); i++) await page.keyboard.press("Enter");
  await ring(page, "#paged .bv-pager", true, "pager on its first page: the pager itself, visibly");
  await page.keyboard.press("Enter"); check(await prev.isDisabled(), "focus stays: a second Enter on the first page does not go forward");
  await quiet(page, "pager by keyboard");
  for (let i = 0; i < 12 && !(await next.isDisabled()); i++) await next.click();
  await ring(page, "#paged .bv-pager", false, "pager on its last page by mouse: no focus ring");

  await add(page, `<div id="box" data-bv-state=""><button type="button" class="bv-btn" id="edit" data-bv-edit>Edit</button><button type="button" class="bv-btn" id="view">View</button></div>`);
  const state = async (s, focus) => { if (focus) await page.focus(focus); await page.evaluate((v) => { document.getElementById("box").dataset.bvState = v; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))); }, s); };
  await state("readonly", "#edit"); await is(page, "view", "read-only: the next part that still works");
  await state(""); await state("loading", "#view"); await is(page, "box", "loading: the box");
  await state("error"); await state("loading", "#box [data-bv-state-action]"); await is(page, "box", "Try again replaced by loading: the box");
  await state(""); await state("error", "#view"); await is(page, "Try again", "error: its Try again button");

  await add(page, `<figure id="ch"></figure>`);
  const draw = (n) => page.evaluate((v) => { window.bvChart(document.getElementById("ch"), { type: "bar", caption: "C", select: true, labels: ["Jan", "Feb"], series: [{ name: "A", values: [1, v] }] }); }, n);
  await draw(2); await page.focus("#ch .bv-chart__pt[data-i='1']"); await draw(3);
  const pt = await page.evaluate(() => [document.activeElement.closest("#ch") !== null, document.activeElement.getAttribute("data-i")].join());
  check(pt === "true,1", `focus stays: a chart drawn again keeps the focused point (${pt})`);
  await ctx.close();

  ({ ctx, page } = await newPage("components/alert.html"));
  const ask = (reason) => page.evaluate((r) => { window.bvConfirm("Sure?", { confirm: "Go", reason: r, run: () => new Promise((_, no) => { window.__fail = () => no(new Error("no")); }) }); }, reason);
  const fail = async () => { await page.evaluate(() => { window.__fail(); return new Promise((r) => requestAnimationFrame(() => r(null))); }); };
  const close = async () => { await page.keyboard.press("Escape"); await page.waitForSelector("dialog.bv-confirm", { state: "detached" }); };
  await ask(false); await page.keyboard.press("Enter");
  check(await page.evaluate(() => document.activeElement.matches("dialog.bv-confirm")), `focus stays: busy confirm: the dialog (${await at(page)})`);
  await fail(); await is(page, "Go", "confirm that failed: the confirm button again"); await close();
  await ask(true); await page.keyboard.type("why"); await page.focus("dialog.bv-confirm .bv-btn--primary"); await page.keyboard.press("Enter");
  check(await page.evaluate(() => document.activeElement.matches("dialog.bv-confirm input")), `focus stays: busy confirm with a reason: the reason field (${await at(page)})`);
  await page.keyboard.type("x");
  check(await page.locator("dialog.bv-confirm .bv-btn--primary").isDisabled(), "focus stays: typing in a busy confirm does not enable its button");
  await fail(); await close();
  const toast = () => page.evaluate(() => { window.bvToast("Deleted", { key: "k", action: { label: "Undo", onClick() {} } }); });
  await toast(); await page.focus(".bv-toast .bv-toast__action"); await toast(); await is(page, "Undo", "toast replaced by its key: the same action");
  await page.focus(".bv-toast .bv-close"); await toast(); await is(page, "Dismiss", "toast replaced by its key: the same cross");
  await ctx.close();

  ({ ctx, page } = await newPage("components/daystrip.html"));
  const day = await page.evaluate(() => { const s = [...document.querySelectorAll("*")].find((e) => e.bvDayStrip); s.querySelector("[aria-pressed=true]").focus(); s.bvDayStrip.set("2031-05-05"); return document.activeElement.dataset.date; });
  check(day === "2031-05-05", `focus stays: day strip drawn again: the selected day (${day})`);
  await add(page, `<div id="lang"></div><div id="theme"></div><form id="fm" data-bv-validate novalidate><div class="bv-field"><label for="a1">Name</label><input class="bv-input" id="a1" required></div><div class="bv-field"><label for="a2">Mail</label><input class="bv-input" id="a2" required></div><button class="bv-btn" type="submit" id="go">Save</button></form>`);
  const again = await page.evaluate(() => {
    const out = []; const o = { label: "Language", options: [{ value: "pt", label: "PT" }, { value: "gb", label: "EN" }] };
    const l = document.getElementById("lang"); window.bvLangPicker(l, o); l.querySelector("button").focus(); window.bvLangPicker(l, o); out.push(document.activeElement === l.querySelector("button"));
    const t = document.getElementById("theme"); window.bvThemeSwitch(t); t.querySelector("[aria-checked=true]").focus(); window.bvThemeSwitch(t); out.push(document.activeElement === t.querySelector("[aria-checked=true]"));
    return out.join();
  });
  check(again === "true,true", `focus stays: language picker and theme switch built again (${again})`);
  await page.click("#go");
  check(await page.locator("#fm .bv-error-summary a").count() === 2, "focus stays: the form shows its two errors");
  await page.focus("#fm .bv-error-summary li:nth-child(2) a");
  await page.evaluate(() => { const i = document.getElementById("a1"); i.value = "x"; for (const t of ["input", "focusout", "change"]) i.dispatchEvent(new Event(t, { bubbles: true })); });
  const link = await page.evaluate(() => [document.querySelectorAll("#fm .bv-error-summary a").length, document.activeElement.getAttribute("href")].join());
  check(link === "1,#a2", `focus stays: error list drawn again: the same link (${link})`);
  await ctx.close();
}

// ---- floating button: menu, one action, room under the last row, above the bottom bar, out of the way of the on-screen keyboard ----
async function floatingButton() {
  const btn = "#fab-demo > .bv-btn"; const menu = "#fab-menu";
  let { ctx, page } = await newPage("components/fab.html", { width: 1280, height: 900 });
  const at = () => page.evaluate(() => document.activeElement.textContent.trim() || document.activeElement.getAttribute("aria-label"));
  const opened = async () => { await page.focus(btn); await page.keyboard.press("Enter"); await page.waitForFunction(() => document.activeElement.textContent.trim() === "New task"); };
  await opened();
  const box = await page.evaluate(() => { const r = document.querySelector("#fab-menu").getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= document.querySelector("#fab-demo").getBoundingClientRect().top; });
  check(box, "floating button: the menu opens above the button, inside the screen");
  await page.keyboard.press("ArrowDown"); check(await at() === "New note", "floating button: ArrowDown moves to the next action");
  await page.keyboard.press("Escape"); await page.locator(menu).waitFor({ state: "hidden" });
  check(await at() === "Add", "floating button: Esc closes the menu and the focus returns");
  await opened(); await clearEvents(page);
  await page.click(`${menu} [data-value=note]`); await page.locator(menu).waitFor({ state: "hidden" });
  const got = await events(page, "bv:select"); check(got.join() === "bv:select:menu:note", `floating button: choosing fires bv:select once (${got.join()})`);
  await page.click(btn); await page.locator(menu).waitFor(); await page.mouse.click(700, 5);
  await page.locator(menu).waitFor({ state: "hidden" }); check(true, "floating button: a click outside closes it");
  await add(page, `<div class="bv-fab" id="one"><button class="bv-btn bv-btn--icon" type="button" popovertarget="om" aria-haspopup="menu" aria-label="Add"></button><div class="bv-menu" id="om" popover role="menu"><button role="menuitem" type="button" data-value="task">New task</button></div></div>`);
  await page.evaluate(() => document.getElementById("fab-demo").remove()); await clearEvents(page);
  await page.focus("#one > .bv-btn"); await page.keyboard.press("Enter");
  const one = await page.evaluate(() => { const b = document.querySelector("#one > .bv-btn"); return [b.getAttribute("aria-label"), b.hasAttribute("aria-haspopup"), document.querySelector("#om").matches(":popover-open"), document.activeElement === b].join(); });
  const ran = (await page.evaluate(() => window.__ev)).join();
  check(one === "New task,false,false,true" && ran === "bv:select:menu:task", `floating button with one action: it has its name and runs it, no menu (${one}; ${ran})`);
  await ctx.close();

  for (const [how, width, strip] of [["phone with the bottom bar", 360, ""], ["phone without a bottom bar", 360, ".bv-app__nav"], ["desktop", 1280, ""], ["page without the app shell, phone", 360, ".bv-app"]]) {
    ({ ctx, page } = await newPage("components/fab.html", { width, height: 780 }));
    const g = await page.evaluate((gone) => {
      const f = document.getElementById("fab-demo"); document.body.append(f); if (gone) document.querySelector(gone).remove();
      const list = document.createElement("div"); list.className = "bv-list"; list.innerHTML = '<div class="bv-list__item">Row</div>'.repeat(40);
      (document.querySelector("main") ?? document.body).append(list); scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      const r = (/** @type {Element} */ e) => e.getBoundingClientRect(); const nav = document.querySelector(".bv-app__nav"); const b = r(f);
      return { row: r(list.lastElementChild).bottom, top: b.top, bottom: b.bottom, right: innerWidth - b.right, floor: nav && innerWidth < 768 ? r(nav).top : innerHeight };
    }, strip);
    check(g.row <= g.top, `floating button, ${how}: the last row ends above it (${Math.round(g.row)} <= ${Math.round(g.top)})`);
    check(g.floor - g.bottom >= 8 && g.floor - g.bottom <= 40 && g.right >= 8, `floating button, ${how}: clear of the edge and of the bar (${Math.round(g.floor - g.bottom)} px)`);
    if (width === 360 && !strip) {
      await page.focus("#fab-field"); check(!(await page.locator("#fab-demo").isVisible()), "floating button, phone: hidden while a text field has the focus");
      await page.evaluate(() => document.activeElement.blur()); check(await page.locator("#fab-demo").isVisible(), "floating button, phone: back when the field loses the focus");
    }
    await ctx.close();
  }
}

export async function componentStates(deps) {
  ({ newPage, check } = deps);
  for (const part of [disabled, loading, floatingButton, focusAndOpen, () => hover("light"), () => hover("dark"), () => selectedHover("light"), () => selectedHover("dark"), focusStays]) { try { await part(); } catch (e) { check(false, `${part.name || "hover"}: stopped early (${e.message.split("\n")[0]})`); } }
}
