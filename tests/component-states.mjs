// Component state tests (run inside scripts/gate-browser.sh behaviour, or alone: scripts/gate-browser.sh states): disabled, loading, focus,
// open/closed and hover, per component. docs/components.mjs (the completeness record) points at the check messages here.
// A state test compares computed styles before and after, so it fails when the kit has no rule for that state, not only when a class is missing.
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
  await add(page, `<div class="bv-chat"><ol class="bv-chat__list" aria-label="M"><li class="bv-msg bv-msg--mine" id="sent"><div class="bv-msg__body"><p class="bv-msg__bubble">Hi</p><span class="bv-msg__meta">09:45</span></div></li><li class="bv-msg bv-msg--mine" id="sending" aria-busy="true"><div class="bv-msg__body"><p class="bv-msg__bubble">Hi</p><span class="bv-msg__meta">Sending</span></div></li><li class="bv-msg bv-msg--typing" id="typing"><div class="bv-msg__body"><div class="bv-msg__bubble"><span class="bv-sr-only" role="status">Rita is typing</span></div></div></li></ol></div>`);
  const d = changed(await look(page, "#sent .bv-msg__bubble"), await look(page, "#sending .bv-msg__bubble"));
  check(d.includes("backgroundColor") && d.includes("borderTopStyle"), `chat sending: the bubble looks unsent, not by colour alone (${show(d)})`);
  const q = await page.evaluate(() => { const m = getComputedStyle(document.querySelector("#sending .bv-msg__meta"), "::before"); const b = document.querySelector("#typing .bv-msg__bubble"); const a = getComputedStyle(b, "::before"); const r = b.getBoundingClientRect(); return { spin: m.content !== "none" && m.animationName === "bv-spin", sentSpin: getComputedStyle(document.querySelector("#sent .bv-msg__meta"), "::before").content !== "none", dots: a.content !== "none" && a.backgroundImage.includes("radial-gradient"), w: Number.parseFloat(a.width), bw: Math.round(r.width), bh: Math.round(r.height) }; });
  check(q.spin && !q.sentSpin, "chat sending: a spinner turns beside the word until it is sent");
  check(q.dots && q.w >= 16 && q.bw >= 40 && q.bh >= 24, `chat typing: three dots in a bubble (${JSON.stringify(q)})`);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const mv = await page.evaluate(() => getComputedStyle(document.querySelector("#typing .bv-msg__bubble"), "::before").animationName);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await page.evaluate(() => getComputedStyle(document.querySelector("#typing .bv-msg__bubble"), "::before").animationName);
  check(mv !== "none" && still === "none", `chat typing: the dots move, and stay still with reduced motion (${mv}, ${still})`);
  check(await page.locator("#typing").getByRole("status").filter({ hasText: "Rita is typing" }).count() === 1, "chat typing: who is typing is in a live region");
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
async function hover() {
  let page;
  let ctx;
  let here = "";
  for (const [comp, url, sel, probe, setup] of HOVER) {
    if (url !== here || setup) { await ctx?.close(); ({ ctx, page } = await newPage(url, { width: 1280, height: 900 })); here = setup ? "" : url; }
    // the first visible match, marked so that every look() reads the same element
    const found = await page.locator(sel).filter({ visible: !setup }).first().count();
    if (!found) { check(false, `${comp}: ${sel} is on ${url}`); continue; }
    try {
      await setup?.(page);
      await page.evaluate(() => { for (const x of document.querySelectorAll("[data-hv]")) x.removeAttribute("data-hv"); });
      await page.locator(sel).filter({ visible: true }).first().evaluate((e) => e.setAttribute("data-hv", ""));
      const d = await hoverDiff(page, "[data-hv]", probe ?? "[data-hv]");
      check(d.length > 0, `${comp}: ${sel} changes under the mouse (${show(d)})`);
    } catch (e) { check(false, `${comp}: ${sel}: ${e.message.split("\n")[0]}`); }
  }
  await ctx?.close();
}

export async function componentStates(deps) {
  ({ newPage, check } = deps);
  for (const part of [disabled, loading, focusAndOpen, hover]) { try { await part(); } catch (e) { check(false, `${part.name}: stopped early (${e.message.split("\n")[0]})`); } }
}
