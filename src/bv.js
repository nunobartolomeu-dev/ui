/*! Bona Vulpes UI: theme toggle, range fill (--val), toggle groups, dismissible banners/alerts, toasts. Load in <head> to avoid a flash.
   Theme: [data-bv-theme-toggle] cycles system -> light -> dark. [data-bv-theme-switch] = segmented System/Light/Dark
   (bvThemeSwitch(el, { label, labels: {system, light, dark}, iconsOnly }) or data-label / data-label-system|light|dark on an empty element).
   Language picker: bvLangPicker(el, { label, value, options: [{ value, label, flag }] }) (or data-options JSON on [data-bv-lang]);
   fires "bv-lang-change" (detail.value) on the element. Keep this script in <head>, synchronous: it sets data-theme before first paint.
   Footer: [data-bv-year] gets the current year; [data-bv-slot="version"] gets "v1.2.3" from data-version or /version.json (data-src).
   Toggle group: .bv-group[data-bv-toggle] (each button flips aria-pressed) or [data-bv-single] (one pressed at a time).
   Dismiss: a .bv-close inside .bv-banner/.bv-alert/.bv-toast hides it (sets hidden; toasts are removed).
   Banner: bvBanner("Saved", { type, timeout: 0 }) slides a full-width bar down from under the .bv-header (top of the screen if none).
   App shell: [data-bv-nav-toggle] button collapses the desktop sidebar to the icon rail (remembered). [data-bv-more] button opens the phone "More" sheet (see README, Responsive).
   Dialog/sheet: a click on the backdrop of an open .bv-dialog/.bv-sheet closes it (closedby="none" opts out).
   <button commandfor="id" command="show-modal|close"> works in browsers without native invoker commands.
   Menu: <button popovertarget="m" aria-haspopup="menu"> + <div class="bv-menu" id="m" popover role="menu"> (role="menuitem" items):
   placed under its button (flips up when there is no room), arrow keys/Home/End move, picking an item closes it.
   Stepper: .bv-stepper button[data-bv-step="-1|1"] steps its number input (min/max respected, fires input + change).
   Combobox: .bv-combo > input[role=combobox] + ul.bv-combo__list[role=listbox] > li[role=option][data-value]: filters while typing
   (accents/case ignored), arrows + Enter/Esc, click; fires "bv-combo-change" (detail {value, label}) on the .bv-combo.
   Carousel: .bv-carousel[data-bv-carousel] gets dots (aria-current on the visible slide). Chat: .bv-chat__list starts at the newest
   message and stays pinned to the bottom when messages are added while you are there.
   Colour: [data-color="#e63946"] paints a .bv-swatch (--bv-swatch) or the identity colour of a .bv-dot / .bv-avatar (--bv-identity) through the CSSOM.
   Day strip: <div class="bv-daystrip" data-bv-daystrip data-value="2026-12-21" [data-today] [data-locale] [data-week-start="1"] [data-marked="2026-12-22,..."]> builds a Mon-Sun row paged by week;
   Floating button: <div class="bv-fab"> around that button (round, icon only) and its menu; with one menu item it runs the item, without a menu.
   bvDayStrip(el, opts) returns { value, set(date, emit?), mark(dates), today() }, also on el.bvDayStrip; a day press fires bv:select (kind "day", value "YYYY-MM-DD").
   Swipe days: [data-bv-swipe="#strip"] (or bvSwipeDays(el)): swiping the area sideways (touch/pen, vertical scroll untouched) or Left/Right keys fire bv:step (detail.step -1|1, cancelable), slide the content out and in
   (not with prefers-reduced-motion), and, when it names a strip, move that strip by a day (its bv:select fires). Chips: .bv-chips[data-bv-single] one-at-a-time filter row (bv:select kind "segment").
   Tabs: [role=tablist] > [role=tab][aria-controls] switches aria-selected + the panels. Events: every component fires bubbling bv:select / bv:change /
   bv:dismiss / bv:open / bv:close CustomEvents (README "Behaviour"). Markup added later is wired by a MutationObserver (wire() = no-op when done).
   Confirm: bvConfirm("Delete?", { confirm, cancel, danger, reason, run }) -> Promise; [data-bv-confirm="Delete?"] on a button or form.
   Toast: bvToast("Saved", { title, type: "info|success|warning|danger", timeout: 4000 }); timeout 0 = stays until closed. */
import { format } from "./format.js";
/**
 * @typedef {{ kind: "tab" | "segment" | "menu" | "theme" | "lang" | "combo" | "rows" | "chart" | "day", value: string, label: string, rows?: string[] }} BvSelectDetail
 * @typedef {{ kind: "switch" | "slider" | "stepper" | "toggle" | "page", value: boolean | number, name: string }} BvChangeDetail
 * @typedef {{ column: string, index: number, direction: "ascending" | "descending" | "none" }} BvSortDetail
 * @typedef {{ value: string, count: number }} BvFilterDetail
 * @typedef {{ state: "error", reference: string }} BvRetryDetail
 * @typedef {{ state: "empty" | "signedout", label: string }} BvActionDetail
 * @typedef {{ count: number, fields: string[] }} BvInvalidDetail
 * @typedef {{ problems: number }} BvContinueDetail
 * @typedef {{ value: string }} BvCopyDetail
 * @typedef {{ kind: "toast" | "banner" | "alert" | "dialog" | "sheet", reason: "close-button" | "timeout" | "backdrop" | "escape" | "action" }} BvDismissDetail
 * @typedef {{ kind: "dialog" | "sheet" | "menu" }} BvOpenDetail
 * @typedef {{ kind: "dialog" | "sheet" | "menu", returnValue?: string }} BvCloseDetail
 * @typedef {{ "bv:select": CustomEvent<BvSelectDetail>, "bv:change": CustomEvent<BvChangeDetail>, "bv:dismiss": CustomEvent<BvDismissDetail>, "bv:open": CustomEvent<BvOpenDetail>, "bv:close": CustomEvent<BvCloseDetail>, "bv:sort": CustomEvent<BvSortDetail>, "bv:filter": CustomEvent<BvFilterDetail>, "bv:retry": CustomEvent<BvRetryDetail>, "bv:action": CustomEvent<BvActionDetail>, "bv:invalid": CustomEvent<BvInvalidDetail>, "bv:continue": CustomEvent<BvContinueDetail>, "bv:copy": CustomEvent<BvCopyDetail>, "bv:step": CustomEvent<BvStepDetail> }} BvEventMap
 * @typedef {{ step: -1 | 1, via: "swipe" | "key" }} BvStepDetail
 * @typedef {"system" | "light" | "dark"} BvTheme
 * @typedef {{ value: string, label: string, flag?: string }} BvLangOption
 */
/** @param {Event} e @returns {HTMLElement} */
const T = (e) => /** @type {HTMLElement} */ (e.target);
/** @param {Event} e @param {string} sel @returns {HTMLElement | null} the closest matching ancestor of the event target */
const up = (e, sel) => /** @type {HTMLElement | null} */ (T(e).closest(sel));
const g = /** @type {any} */ (window);
/** Fire a bubbling bv:* CustomEvent from a component element (see the README event table). */
const emit = (/** @type {Element} */ el, /** @type {string} */ name, /** @type {object} */ detail) => el.dispatchEvent(new CustomEvent(`bv:${name}`, { bubbles: true, detail }));
const text = (/** @type {Element} */ el) => el.textContent.trim();
const isOff = (/** @type {Element} */ el) => el.matches(':disabled, [aria-disabled="true"]'); // disabled, natively or by ARIA: no click, skipped by the arrow keys
// Focus never falls to <body> when the kit itself disables, makes inert or replaces the part that has it. Call before the change; call the result after it with
// the parts that may take over, best first. When none can, the group or container `to` gets the focus.
/** @type {Element | null} */
let handed = null;
const canFocus = (/** @type {Element | null | undefined} */ el) => !!el?.isConnected && !el.closest("[inert]") && !isOff(el) && el.getClientRects().length > 0;
const keepFocus = (/** @type {HTMLElement} */ box) => {
  const had = document.activeElement; const inside = !!had && had !== box && box.contains(had);
  return (/** @type {(Element | null | undefined)[]} */ parts, /** @type {HTMLElement} */ to = box) => {
    const now = document.activeElement;
    if (!inside || canFocus(had) || (now && now !== had && now !== document.body)) return; // still usable, or somebody moved it already
    const next = /** @type {HTMLElement} */ (parts.find(canFocus) || to);
    if (next === to && !to.hasAttribute("tabindex")) to.tabIndex = -1;
    next.focus({ preventScroll: true }); handed = next;
  };
};
// a key still held down from the old part must not press the new one (Enter held on "Edit" would press the button after it)
document.addEventListener("keydown", (e) => { if (!e.repeat) handed = null; else if (handed && e.target === handed) e.preventDefault(); }, true);
const KEY = "bv-theme";
const root = document.documentElement;
const order = ["system", "light", "dark"];
/** @returns {string} */
const get = () => { try { return localStorage.getItem(KEY) || "system"; } catch { return "system"; } };
const apply = (/** @type {string} */ t) => {
  if (t === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll("[data-bv-theme-toggle]"))) {
    b.dataset.bvTheme = t;
    b.setAttribute("aria-label", `Theme: ${t} (click to change)`);
  }
  for (const g of document.querySelectorAll("[data-bv-theme-switch]")) for (const b of /** @type {NodeListOf<HTMLElement>} */ (g.querySelectorAll("[data-value]"))) {
    const on = b.dataset.value === t;
    b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1;
  }
};
const set = (/** @type {string} */ t) => { try { t === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, t); } catch {} apply(t); };
apply(get());
document.addEventListener("click", (e) => {
  if (up(e, "[data-bv-theme-toggle]")) set(order[(order.indexOf(get()) + 1) % 3]);
});
const fill = (/** @type {HTMLInputElement} */ r) => r.style.setProperty("--val", ((Number(r.value) - Number(r.min || 0)) / (Number(r.max || 100) - Number(r.min || 0)) * 100).toFixed(2));
document.addEventListener("input", (e) => { if (T(e).matches?.('input[type="range"]')) fill(/** @type {HTMLInputElement} */ (T(e))); });
export const bvTheme = { get, set };
g.bvTheme = bvTheme;
addEventListener("storage", (e) => { if (e.key === KEY) apply(get()); });

// ---- theme switch (segmented System / Light / Dark) ----
const SVG = "http://www.w3.org/2000/svg";
const icon = (/** @type {any[][]} */ d) => {
  const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2.2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  for (const x of d) { const p = document.createElementNS(SVG, x[0]); for (const [k, v] of Object.entries(x[1])) p.setAttribute(k, v); s.append(p); }
  return s;
};
const THEME_ICONS = {
  system: [["rect", { x: 7, y: 2.5, width: 10, height: 19, rx: 2.5 }], ["path", { d: "M10.5 18.5h3" }]],
  light: [["circle", { cx: 12, cy: 12, r: 4 }], ["path", { d: "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" }]],
  dark: [["path", { d: "M20 14.2A8.5 8.5 0 0 1 9.8 4a8.5 8.5 0 1 0 10.2 10.2z" }]],
};
/** Build the segmented System/Light/Dark control inside `el`. */
export const bvThemeSwitch = (/** @type {HTMLElement} */ el, /** @type {{ label?: string, labels?: { system?: string, light?: string, dark?: string }, iconsOnly?: boolean }} */ { label = "Theme", labels = {}, iconsOnly = false } = {}) => {
  const names = { system: labels.system || "System", light: labels.light || "Light", dark: labels.dark || "Dark" }; // data-label-* may be unset (undefined)
  const hand = keepFocus(el); el.replaceChildren();
  el.classList.add("bv-seg"); el.classList.toggle("bv-seg--icons", iconsOnly);
  el.setAttribute("role", "radiogroup"); el.setAttribute("aria-label", label); el.setAttribute("data-bv-theme-switch", "");
  for (const t of order) {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.dataset.value = t;
    const l = document.createElement("span"); l.className = "bv-seg__label"; l.textContent = names[t];
    b.append(icon(THEME_ICONS[t]), l);
    if (iconsOnly) { b.title = names[t]; b.setAttribute("aria-label", names[t]); }
    el.append(b);
  }
  apply(get()); hand([el.querySelector('[aria-checked="true"]')]);
};
g.bvThemeSwitch = bvThemeSwitch;
const pickTheme = (/** @type {HTMLElement} */ b) => {
  const changed = b.dataset.value !== get(); set(b.dataset.value);
  if (changed) emit(b.parentElement, "select", { kind: "theme", value: b.dataset.value, label: text(b) });
};
document.addEventListener("click", (e) => { const b = up(e, "[data-bv-theme-switch] [data-value]"); if (b) pickTheme(/** @type {HTMLElement} */ (b)); });
document.addEventListener("keydown", (e) => {
  const b = up(e, "[data-bv-theme-switch] [data-value]");
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!b || !d) return;
  e.preventDefault();
  const bs = [...b.parentElement.querySelectorAll("[data-value]")];
  const n = bs[(bs.indexOf(b) + d + bs.length) % bs.length];
  pickTheme(/** @type {HTMLElement} */ (n)); /** @type {HTMLElement} */ (n).focus();
});

// ---- language picker (flag + name dropdown) ----
const langOpts = (el) => [...el.querySelectorAll('[role="option"]')];
const flagEl = (code) => { const f = document.createElement("span"); f.className = "bv-flag"; f.dataset.flag = code; f.setAttribute("aria-hidden", "true"); return f; };
// ---- popover placement, shared by bv-menu and the language picker: under the anchor, flips up near the bottom, clamped to the viewport ----
const invoker = (m) => (m.matches(".bv-lang__list") ? m.parentElement.querySelector(".bv-lang__btn") : document.querySelector(`[popovertarget="${CSS.escape(m.id)}"]`));
// Native CSS anchor positioning (position-area + position-try) where supported: the menu is tied to its button by an anchor name
// and the browser places/flips it, also on scroll. Everywhere else the manual placement below runs.
const NATIVE_ANCHOR = CSS.supports("position-area: block-end");
let anchors = 0;
const place = (m) => {
  const b = invoker(m); if (!b) return;
  if (NATIVE_ANCHOR) {
    if (m.dataset.bvAnchored === undefined) {
      const n = `--bv-anchor-${++anchors}`;
      b.style.setProperty("anchor-name", n); m.style.setProperty("position-anchor", n); m.dataset.bvAnchored = "";
    }
    return;
  }
  const r = b.getBoundingClientRect(); const w = m.offsetWidth; const h = m.offsetHeight; const gap = 6; const pad = 8;
  const rtl = getComputedStyle(b).direction === "rtl";
  let x = rtl ? r.right - w : r.left;
  x = Math.min(Math.max(pad, x), innerWidth - w - pad);
  let y = r.bottom + gap;
  if (y + h > innerHeight - pad && r.top - gap - h >= pad) y = r.top - gap - h;
  m.style.left = `${Math.round(x)}px`; m.style.top = `${Math.round(Math.max(pad, y))}px`;
};
const openPops = () => document.querySelectorAll(".bv-menu[popover]:popover-open, .bv-lang__list:popover-open");
addEventListener("resize", () => { for (const m of openPops()) place(m); });
addEventListener("scroll", () => { for (const m of openPops()) place(m); }, { passive: true, capture: true });
const langShow = (el, open, focusBtn) => {
  const btn = el.querySelector(".bv-lang__btn"); const list = el.querySelector(".bv-lang__list");
  if (open !== list.matches(":popover-open")) { if (open) { list.showPopover(); place(list); } else list.hidePopover(); }
  btn.setAttribute("aria-expanded", String(open));
  if (!open && focusBtn) btn.focus();
};
const langFocus = (el, i) => { const o = langOpts(el); if (o.length) o[(i + o.length) % o.length].focus(); };
const langSync = (el) => {
  const btn = el.querySelector(".bv-lang__btn"); const sel = langOpts(el).find((o) => o.getAttribute("aria-selected") === "true") || langOpts(el)[0];
  if (!btn || !sel) return;
  const name = sel.querySelector(".bv-lang__label")?.textContent ?? sel.textContent.trim();
  const code = sel.querySelector(".bv-flag")?.dataset.flag;
  const n = document.createElement("span"); n.className = "bv-lang__name"; n.textContent = name;
  btn.replaceChildren(...(code ? [flagEl(code)] : []), n);
  btn.setAttribute("aria-label", `${el.dataset.label || ""}${el.dataset.label ? ": " : ""}${name}`);
};
const langPick = (/** @type {HTMLElement} */ el, /** @type {HTMLElement} */ o) => {
  for (const x of langOpts(el)) x.setAttribute("aria-selected", String(x === o));
  langSync(el); langShow(el, false, true);
  el.dispatchEvent(new CustomEvent("bv-lang-change", { bubbles: true, detail: { value: o.dataset.value } }));
  emit(el, "select", { kind: "lang", value: o.dataset.value, label: text(o.querySelector(".bv-lang__label") ?? o) });
};
/** Build the flag + name language dropdown inside `el`; fires bv-lang-change / bv:select on pick. */
export const bvLangPicker = (/** @type {HTMLElement} */ el, /** @type {{ label?: string, value?: string, options?: BvLangOption[] }} */ { label = "Language", value, options = [] } = {}) => {
  const hand = keepFocus(el); el.replaceChildren(); el.classList.add("bv-lang"); el.setAttribute("data-bv-lang", ""); el.dataset.label = label;
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "bv-lang__btn"; btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
  const list = document.createElement("ul"); list.className = "bv-lang__list"; list.setAttribute("role", "listbox"); list.setAttribute("aria-label", label); list.popover = "manual";
  for (const o of options) {
    const li = document.createElement("li"); li.setAttribute("role", "option"); li.tabIndex = -1; li.dataset.value = o.value;
    li.setAttribute("aria-selected", String(o.value === (value ?? options[0]?.value)));
    const n = document.createElement("span"); n.className = "bv-lang__label"; n.textContent = o.label;
    li.append(flagEl(o.flag || o.value), n); list.append(li);
  }
  el.append(btn, list); langSync(el); hand([btn]);
};
g.bvLangPicker = bvLangPicker;
document.addEventListener("click", (e) => {
  const el = up(e, "[data-bv-lang]");
  for (const o of document.querySelectorAll("[data-bv-lang]")) if (o !== el && o.querySelector(".bv-lang__list").matches(":popover-open")) langShow(o, false);
  if (!el) return;
  if (up(e, ".bv-lang__btn")) { const list = el.querySelector(".bv-lang__list"); langShow(el, !list.matches(":popover-open")); if (list.matches(":popover-open")) langFocus(el, Math.max(0, langOpts(el).findIndex((x) => x.getAttribute("aria-selected") === "true"))); return; }
  const opt = up(e, '[role="option"]');
  if (opt) langPick(el, opt);
});
document.addEventListener("keydown", (e) => {
  const el = up(e, "[data-bv-lang]"); if (!el) return;
  const opts = langOpts(el); const i = opts.indexOf(e.target);
  if (up(e, ".bv-lang__btn")) {
    if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); langShow(el, true); const s = opts.findIndex((x) => x.getAttribute("aria-selected") === "true"); langFocus(el, e.key === "ArrowUp" ? opts.length - 1 : Math.max(0, s)); }
    return;
  }
  if (i < 0) return;
  if (e.key === "ArrowDown") { e.preventDefault(); langFocus(el, i + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); langFocus(el, i - 1); }
  else if (e.key === "Home") { e.preventDefault(); langFocus(el, 0); }
  else if (e.key === "End") { e.preventDefault(); langFocus(el, -1); }
  else if (e.key === "Enter" || e.key === " ") { if (!T(e).matches("a")) e.preventDefault(); langPick(el, T(e)); }
  else if (e.key === "Escape") { e.preventDefault(); langShow(el, false, true); }
  else if (e.key === "Tab") langShow(el, false);
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
    const k = e.key.toLowerCase(); const n = [...opts.slice(i + 1), ...opts.slice(0, i + 1)].find((x) => x.textContent.trim().toLowerCase().startsWith(k));
    if (n) n.focus();
  }
});

// App shell "More" sheet (phones): <button class="bv-app__more-btn" data-bv-more aria-expanded="false"> toggles [data-open] on the .bv-app__nav.
// Closes on Escape, on a tap outside the sheet, on picking an item, and when the layout grows past the phone breakpoint.
const moreNav = (el) => el.closest?.(".bv-app__nav");
const setMore = (nav, open) => {
  if (open) nav.setAttribute("data-open", ""); else nav.removeAttribute("data-open");
  nav.querySelector("[data-bv-more]")?.setAttribute("aria-expanded", String(open));
};
document.addEventListener("click", (e) => {
  const btn = up(e, "[data-bv-more]");
  if (btn) { const nav = moreNav(btn); setMore(nav, !nav.hasAttribute("data-open")); return; }
  for (const nav of document.querySelectorAll(".bv-app__nav[data-open]")) if (e.target === nav || up(e, ".bv-app__nav-more a, .bv-app__nav-more button") || !nav.contains(T(e))) setMore(nav, false);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") for (const nav of document.querySelectorAll(".bv-app__nav[data-open]")) { setMore(nav, false); /** @type {HTMLElement | null} */ (nav.querySelector("[data-bv-more]"))?.focus(); } });
matchMedia("(min-width: 768px)").addEventListener("change", (e) => { if (e.matches) for (const nav of document.querySelectorAll(".bv-app__nav[data-open]")) setMore(nav, false); });

// Grouped app nav: items marked data-bv-tab (max 4) are the phone bottom bar; on phones they move out of their group into the bar, on wider
// screens they go back to their place (one element, so no duplicates and a sane Tab order). Without data-bv-tab nothing moves.
const tabsMQ = matchMedia("(max-width: 767px)");
const marks = new WeakMap();
const placeTabs = () => {
  for (const nav of document.querySelectorAll(".bv-app__nav")) {
    const before = nav.querySelector(":scope > .bv-app__nav-more") || nav.querySelector(".bv-app__more-btn");
    const items = [...nav.querySelectorAll(":scope [data-bv-tab]")].slice(0, 4);
    for (const el of items) {
      if (tabsMQ.matches && !marks.has(el) && before) { const m = document.createComment("bv-tab"); marks.set(el, m); el.before(m); before.before(el); }
      else if (!tabsMQ.matches && marks.has(el)) { marks.get(el).replaceWith(el); marks.delete(el); }
    }
  }
};
tabsMQ.addEventListener("change", placeTabs);

// data-min="12rem" on bv-grid / bv-switcher / bv-split--aside: the smallest column size (the part's --bv-grid-min / --bv-switch-at / --bv-aside), no style= needed.
const minVar = (el) => (el.classList.contains("bv-grid") ? "--bv-grid-min" : el.classList.contains("bv-switcher") ? "--bv-switch-at" : "--bv-aside");
const applyMin = (/** @type {HTMLElement} */ el) => { const v = el.dataset.min; if (v) el.style.setProperty(minVar(el), v); else el.style.removeProperty(minVar(el)); };
const allMin = () => { for (const el of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll("[data-min]"))) applyMin(el); };
new MutationObserver((ms) => { for (const m of ms) if (m.target instanceof HTMLElement) applyMin(m.target); }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-min"] });

// App shell sidebar -> icon rail (desktop): <button class="bv-app__collapse" data-bv-nav-toggle aria-label="Collapse menu"> flips
// html[data-bv-nav="rail"] (remembered in localStorage "bv-nav"; set before first paint, so no flash).
const NAV = "bv-nav";
const navSet = (rail) => {
  if (rail) root.setAttribute("data-bv-nav", "rail"); else root.removeAttribute("data-bv-nav");
  for (const b of document.querySelectorAll("[data-bv-nav-toggle]")) b.setAttribute("aria-expanded", String(!rail));
};
const navGet = () => { try { return localStorage.getItem(NAV) === "rail"; } catch { return false; } };
navSet(navGet());
document.addEventListener("click", (e) => {
  if (!up(e, "[data-bv-nav-toggle]")) return;
  const rail = !root.hasAttribute("data-bv-nav");
  try { rail ? localStorage.setItem(NAV, "rail") : localStorage.removeItem(NAV); } catch {}
  navSet(rail);
});

document.addEventListener("click", (e) => {
  const b = up(e, ".bv-group[data-bv-toggle] > button, .bv-group[data-bv-single] > button, .bv-swatches[data-bv-single] > button, .bv-chips[data-bv-single] > button");
  if (b && !isOff(b)) {
    const grp = b.parentElement; const was = b.getAttribute("aria-pressed") === "true"; const name = b.dataset.value ?? text(b);
    if (grp.hasAttribute("data-bv-single")) {
      for (const x of grp.children) x.setAttribute("aria-pressed", String(x === b));
      if (!was) emit(grp, "select", { kind: "segment", value: name, label: text(b) });
    } else {
      b.setAttribute("aria-pressed", String(!was));
      emit(grp, "change", { kind: "toggle", value: !was, name });
    }
  }
  const box = /** @type {HTMLElement | null} */ (up(e, ".bv-close")?.closest(".bv-banner, .bv-alert, .bv-toast"));
  if (box?.matches(".bv-toast, .bv-banner--float")) dismissToast(box, "close-button");
  else if (box) { box.hidden = true; emit(box, "dismiss", { kind: kindOf(box), reason: "close-button" }); }
});

// ---- copy: <button data-bv-copy="#id"> copies that element's value/text, data-bv-copy="text" copies the literal text; toast + bv:copy ----
document.addEventListener("click", async (e) => {
  const b = /** @type {HTMLElement | null} */ (up(e, "[data-bv-copy]")); if (!b || b.matches(":disabled")) return;
  const spec = b.dataset.bvCopy ?? "";
  const src = spec.startsWith("#") ? document.querySelector(spec) : null;
  const value = src ? ("value" in src ? String(/** @type {HTMLInputElement} */ (src).value) : text(src)) : spec;
  try {
    if (!navigator.clipboard) throw new Error("no clipboard");
    await navigator.clipboard.writeText(value);
  } catch {
    bvToast("Could not copy. Select the text and copy it by hand.", { type: "danger" });
    return;
  }
  bvToast("Copied", { type: "success", timeout: 2000 });
  emit(b, "copy", { value });
});

// ---- tabs: [role=tablist] > [role=tab][aria-controls]: aria-selected moves, the panels show/hide ----
document.addEventListener("click", (e) => {
  const tab = up(e, '[role="tablist"] > [role="tab"]'); if (!tab || tab.getAttribute("aria-selected") === "true" || isOff(tab)) return;
  const list = tab.parentElement;
  for (const x of list.children) {
    const on = x === tab; x.setAttribute("aria-selected", String(on));
    const panel = x.getAttribute("aria-controls") && document.getElementById(x.getAttribute("aria-controls")); if (panel) panel.hidden = !on;
  }
  emit(list, "select", { kind: "tab", value: tab.getAttribute("aria-controls") || tab.id || text(tab), label: text(tab) });
});

// ---- roving tabindex + arrow keys (WAI-ARIA tabs pattern) for tabs and data-bv-single groups: Tab reaches the selected item only; ----
// Left/Right (flipped in RTL; Up/Down when aria-orientation="vertical") move focus AND select, Home/End jump to the first/last; wraps.
const ROVE = '[role="tablist"] > [role="tab"], .bv-group[data-bv-single] > button, .bv-swatches[data-bv-single] > button, .bv-chips[data-bv-single] > button';
const isOn = (/** @type {Element} */ b) => b.getAttribute("aria-selected") === "true" || b.getAttribute("aria-pressed") === "true";
const rove = (/** @type {HTMLElement} */ list) => {
  const items = /** @type {HTMLButtonElement[]} */ ([...list.children]); const on = items.find(isOn) ?? items.find((b) => !isOff(b));
  for (const b of items) b.tabIndex = b === on ? 0 : -1;
};
document.addEventListener("click", (e) => { const b = up(e, ROVE); if (b && !isOff(b)) rove(b.parentElement); });
document.addEventListener("keydown", (e) => {
  const b = up(e, ROVE); if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
  const list = b.parentElement; const vertical = list.getAttribute("aria-orientation") === "vertical"; const rtl = getComputedStyle(list).direction === "rtl";
  const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: vertical ? 1 : 0, ArrowUp: vertical ? -1 : 0 }[e.key];
  if (!step && e.key !== "Home" && e.key !== "End") return;
  const items = /** @type {HTMLButtonElement[]} */ ([...list.children]).filter((x) => !isOff(x)); const i = items.indexOf(/** @type {HTMLButtonElement} */ (b));
  const n = items[e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + step + items.length) % items.length];
  e.preventDefault(); n.focus(); n.click();
});

// ---- change events: switch, slider, stepper (native change, re-fired as bv:change with a typed detail) ----
document.addEventListener("change", (e) => {
  const i = /** @type {HTMLInputElement} */ (T(e)); if (!i.matches?.("input")) return;
  const kind = i.matches(".bv-stepper input") ? "stepper" : i.matches('input[type="range"]') ? "slider" : i.matches(".bv-switch") ? "switch" : null;
  if (kind) emit(i, "change", { kind, name: i.name, value: kind === "switch" ? i.checked : Number(i.value) });
});

// ---- dialogs + sheets: backdrop click closes; invoker-command fallback ----
// The press must start AND end on the backdrop, so a text selection dragged out of the dialog never closes it.
const outside = (/** @type {HTMLElement} */ d, /** @type {MouseEvent} */ e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
/** @type {EventTarget | null} */
let downOnBackdrop = null;
document.addEventListener("pointerdown", (e) => { downOnBackdrop = e.target instanceof HTMLDialogElement && outside(e.target, e) ? e.target : null; });
const SHEETS = ".bv-dialog, .bv-sheet";
const dlgKind = (/** @type {Element} */ d) => (d.matches(".bv-sheet") ? "sheet" : "dialog");
// Esc and the backdrop dismiss; every close (any cause) fires bv:close; opening is seen through the [open] attribute (see the observer below).
document.addEventListener("cancel", (e) => { const d = T(e); if (d.matches?.(SHEETS)) emit(d, "dismiss", { kind: dlgKind(d), reason: "escape" }); }, true);
document.addEventListener("close", (e) => { const d = /** @type {HTMLDialogElement} */ (T(e)); if (d.matches?.(SHEETS)) emit(d, "close", { kind: dlgKind(d), returnValue: d.returnValue }); }, true);
document.addEventListener("click", (e) => {
  const d = e.target;
  if (!(d instanceof HTMLDialogElement) || !d.open || d !== downOnBackdrop || !d.matches(SHEETS) || d.getAttribute("closedby") === "none" || !outside(d, e)) return;
  emit(d, "dismiss", { kind: dlgKind(d), reason: "backdrop" });
  d.close();
});
if (!("commandForElement" in HTMLButtonElement.prototype)) document.addEventListener("click", (e) => {
  const b = up(e, "button[commandfor]"); const t = b && document.getElementById(b.getAttribute("commandfor"));
  if (!(t instanceof HTMLDialogElement)) return;
  const c = b.getAttribute("command");
  if (c === "show-modal" && !t.open) t.showModal(); else if ((c === "close" || c === "request-close") && t.open) t.close(/** @type {HTMLButtonElement} */ (b).value);
});

// ---- tooltips: [data-bv-tip] is CSS; on hover/focus shift it sideways (--bv-tip-x) so it stays inside the viewport ----
const tipClamp = (e) => {
  const el = up(e, "[data-bv-tip]"); if (!el) return;
  const w = Number.parseFloat(getComputedStyle(el, "::after").width); if (!w) return;
  const r = el.getBoundingClientRect(); const pad = 8; const left = r.left + r.width / 2 - w / 2;
  el.style.setProperty("--bv-tip-x", `${Math.round(Math.max(pad - left, Math.min(0, innerWidth - pad - (left + w))))}px`);
};
document.addEventListener("pointerover", tipClamp); document.addEventListener("focusin", tipClamp);

// ---- popover menus: position under the invoker, keyboard, close on pick ----
const menuItems = (m) => [...m.querySelectorAll(':scope > :is(button, a):not(:disabled, [aria-disabled="true"])')];
document.addEventListener("toggle", (e) => {
  const m = T(e); if (!m.matches?.(".bv-menu[popover]")) return;
  const open = /** @type {ToggleEvent} */ (e).newState === "open";
  if (open) { place(m); menuItems(m)[0]?.focus(); }
  emit(m, open ? "open" : "close", { kind: "menu" });
}, true);
document.addEventListener("keydown", (e) => {
  const m = up(e, ".bv-menu[popover]"); if (!m) return;
  const it = menuItems(m); const i = it.indexOf(e.target);
  const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: it.length - 1 }[e.key];
  if (n === undefined || !it.length) return;
  e.preventDefault(); it[(n + it.length) % it.length].focus();
});
document.addEventListener("click", (e) => {
  const item = up(e, ".bv-menu[popover] > :is(button, a)");
  if (item && isOff(item)) { e.preventDefault(); return; } // an aria-disabled link must not navigate either
  if (item && !item.hasAttribute("data-bv-keep")) {
    emit(item.parentElement, "select", { kind: "menu", value: item.dataset.value ?? text(item), label: text(item) });
    item.parentElement.hidePopover();
  }
});

// ---- floating button: with one action in its menu there is nothing to choose, so the button takes that action's name and runs it ----
const fab = (/** @type {HTMLElement} */ el) => {
  const b = el.querySelector(".bv-btn"); const [item, more] = /** @type {NodeListOf<HTMLElement>} */ (el.querySelectorAll(".bv-menu > :is(button, a)"));
  if (!b || !item || more) return;
  b.removeAttribute("popovertarget"); b.removeAttribute("aria-haspopup"); b.setAttribute("aria-label", text(item));
  b.addEventListener("click", () => item.click());
};

// ---- stepper ----
// a group named by its field's own label, so the focus it keeps at a limit is announced; the page's own role or name wins
const stepName = (wrap, i) => {
  if (!wrap.hasAttribute("role")) wrap.setAttribute("role", "group");
  if (wrap.matches("[aria-label], [aria-labelledby]")) return;
  const label = i.labels?.[0];
  const ids = i.getAttribute("aria-labelledby") || label?.id;
  const text = i.getAttribute("aria-label") || label?.textContent.trim();
  if (ids) wrap.setAttribute("aria-labelledby", ids);
  else if (text) wrap.setAttribute("aria-label", text);
};
const stepSync = (wrap) => {
  const i = wrap.querySelector("input"); if (!i) return;
  stepName(wrap, i);
  const hand = keepFocus(wrap);
  for (const b of wrap.querySelectorAll("[data-bv-step]")) {
    const up = Number(b.dataset.bvStep) > 0; const v = Number(i.value);
    b.disabled = i.disabled || (up ? i.max !== "" && v >= Number(i.max) : i.min !== "" && v <= Number(i.min));
  }
  hand([]); // the stepper itself: the opposite button would undo the step on a second Enter, the field would open the phone keyboard or submit a form
};
document.addEventListener("click", (e) => {
  const b = up(e, ".bv-stepper [data-bv-step]"); if (!b) return;
  const wrap = b.closest(".bv-stepper"); const i = wrap.querySelector("input");
  if (Number(b.dataset.bvStep) > 0) i.stepUp(); else i.stepDown();
  i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
});
document.addEventListener("input", (e) => { const w = up(e, ".bv-stepper"); if (w) stepSync(w); });

// ---- combobox ----
const norm = (t) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
let comboN = 0;
const comboParts = (c) => ({ input: c.querySelector('[role="combobox"]'), list: c.querySelector('[role="listbox"]') });
const comboShown = (list) => [...list.querySelectorAll('[role="option"]:not([hidden])')];
const comboOpen = (c, open) => {
  const { input, list } = comboParts(c); list.hidden = !open; input.setAttribute("aria-expanded", String(open));
  if (!open) { input.removeAttribute("aria-activedescendant"); for (const o of list.querySelectorAll("[data-active]")) o.removeAttribute("data-active"); }
};
const comboActive = (c, o) => {
  const { input, list } = comboParts(c);
  for (const x of list.querySelectorAll("[data-active]")) x.removeAttribute("data-active");
  if (!o) { input.removeAttribute("aria-activedescendant"); return; }
  if (!o.id) o.id = `bv-opt-${++comboN}`;
  o.setAttribute("data-active", ""); input.setAttribute("aria-activedescendant", o.id); o.scrollIntoView({ block: "nearest" });
};
const comboFilter = (c) => {
  const { input, list } = comboParts(c); const q = norm(input.value.trim()); let n = 0;
  for (const o of list.querySelectorAll('[role="option"]')) {
    if (o.dataset.label === undefined) o.dataset.label = o.textContent.trim();
    const label = o.dataset.label;
    const hit = !q || norm(label).includes(q); o.hidden = !hit; if (hit) n++;
  }
  let empty = list.querySelector(".bv-combo__empty");
  if (!n && c.dataset.empty) { if (!empty) { empty = document.createElement("li"); empty.className = "bv-combo__empty"; empty.setAttribute("role", "presentation"); list.append(empty); } empty.textContent = c.dataset.empty; empty.hidden = false; }
  else if (empty) empty.hidden = true;
  comboOpen(c, n > 0 || Boolean(c.dataset.empty)); comboActive(c, q ? comboShown(list)[0] : null);
};
const comboPick = (c, o) => {
  const { input, list } = comboParts(c);
  for (const x of list.querySelectorAll('[role="option"]')) x.setAttribute("aria-selected", String(x === o));
  input.value = o.dataset.label ?? o.textContent.trim(); comboOpen(c, false);
  c.dispatchEvent(new CustomEvent("bv-combo-change", { bubbles: true, detail: { value: o.dataset.value ?? input.value, label: input.value } }));
  emit(c, "select", { kind: "combo", value: o.dataset.value ?? input.value, label: input.value });
};
document.addEventListener("input", (e) => { const c = up(e, ".bv-combo"); if (c && T(e).matches('[role="combobox"]')) comboFilter(c); });
document.addEventListener("keydown", (e) => {
  const c = up(e, ".bv-combo"); if (!c || !T(e).matches('[role="combobox"]')) return;
  const { list } = comboParts(c); const cur = list.querySelector("[data-active]");
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); if (list.hidden) comboFilter(c);
    const s2 = comboShown(list); if (!s2.length) return;
    const d = e.key === "ArrowDown" ? 1 : -1; const j = s2.indexOf(list.querySelector("[data-active]"));
    comboActive(c, s2[j < 0 ? (d > 0 ? 0 : s2.length - 1) : (j + d + s2.length) % s2.length]);
  } else if (e.key === "Enter" && !list.hidden && cur) { e.preventDefault(); comboPick(c, cur); }
  else if (e.key === "Escape" && !list.hidden) { e.preventDefault(); comboOpen(c, false); }
});
document.addEventListener("pointerdown", (e) => {
  const o = up(e, '.bv-combo [role="option"]');
  if (o) { e.preventDefault(); comboPick(o.closest(".bv-combo"), o); return; }
  for (const c of document.querySelectorAll(".bv-combo")) if (!c.contains(T(e))) comboOpen(c, false);
});
document.addEventListener("focusout", (e) => { const c = up(e, ".bv-combo"); if (c && !c.contains(/** @type {Node | null} */ (/** @type {FocusEvent} */ (e).relatedTarget))) comboOpen(c, false); });
document.addEventListener("click", (e) => { const c = up(e, ".bv-combo"); if (c && T(e).matches('[role="combobox"]') && comboParts(c).list.hidden) comboFilter(c); });

// ---- day strip: [data-bv-daystrip] = a Mon-Sun row paged by week, one button per day (aria-pressed = the selected day, aria-current="date" = today, data-mark = has items) ----
const pad2 = (/** @type {number} */ n) => String(n).padStart(2, "0");
const isoDay = (/** @type {Date} */ d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseDay = (/** @type {string} */ s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (/** @type {string} */ s, /** @type {number} */ n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return isoDay(d); };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/**
 * Build a day strip in `el`. Options default to its data-* attributes (value, today, locale, week-start, marked).
 * @param {HTMLElement} el
 * @param {{ value?: string, today?: string, locale?: string, weekStart?: number, marked?: string[] }} [opts]
 * @returns {{ readonly value: string, set: (date: string, emit?: boolean) => void, mark: (dates: string[]) => void, today: (emit?: boolean) => void }}
 */
export function bvDayStrip(el, opts = {}) {
  const d = el.dataset;
  const today = opts.today || d.today || isoDay(new Date());
  const locale = opts.locale || d.locale || document.documentElement.lang || undefined;
  const weekStart = opts.weekStart ?? (d.weekStart === undefined ? 1 : Number(d.weekStart));
  let value = opts.value || d.value || today;
  let marked = new Set(opts.marked || (d.marked ? d.marked.split(",").map((x) => x.trim()) : []));
  const wd = new Intl.DateTimeFormat(locale, { weekday: "narrow" }); const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  if (!el.getAttribute("role")) el.setAttribute("role", "group");
  const track = mk("div", "bv-daystrip__track"); const hand0 = keepFocus(el); el.replaceChildren(track);
  let first = ""; const SPAN = 26; // weeks each side of the selected day; a date outside re-centres the strip
  const weekOf = (/** @type {string} */ s) => addDays(s, -((parseDay(s).getDay() - weekStart + 7) % 7));
  const page = (/** @type {string} */ s) => Math.round((parseDay(weekOf(s)).getTime() - parseDay(first).getTime()) / 6048e5);
  const days = () => /** @type {HTMLButtonElement[]} */ ([...track.querySelectorAll(".bv-daystrip__day")]);
  const refresh = () => {
    for (const b of days()) {
      const day = /** @type {string} */ (b.dataset.date); const on = day === value;
      b.setAttribute("aria-pressed", String(on)); b.tabIndex = on ? 0 : -1;
      if (day === today) b.setAttribute("aria-current", "date"); else b.removeAttribute("aria-current");
      if (marked.has(day)) b.setAttribute("data-mark", ""); else b.removeAttribute("data-mark");
    }
  };
  const align = (/** @type {boolean} */ smooth) => {
    if (track.clientWidth) track.scrollTo({ left: page(value) * track.clientWidth * (getComputedStyle(track).direction === "rtl" ? -1 : 1), behavior: smooth && !reduced() ? "smooth" : "instant" });
  };
  const render = () => {
    first = addDays(weekOf(value), -7 * SPAN); const weeks = [];
    for (let w = 0; w <= 2 * SPAN; w++) {
      const week = mk("div", "bv-daystrip__week");
      for (let i = 0; i < 7; i++) {
        const day = addDays(first, w * 7 + i); const dt = parseDay(day); const b = mk("button", "bv-daystrip__day"); b.type = "button"; b.dataset.date = day;
        const wdEl = mk("span", "bv-daystrip__wd", wd.format(dt)); const numEl = mk("span", "bv-daystrip__num", String(dt.getDate())); wdEl.setAttribute("aria-hidden", "true"); numEl.setAttribute("aria-hidden", "true");
        b.append(wdEl, numEl, mk("span", "bv-sr-only", long.format(dt)));
        week.append(b);
      }
      weeks.push(week);
    }
    const hand = keepFocus(el); track.replaceChildren(...weeks); refresh(); align(false); hand([track.querySelector('[aria-pressed="true"]')]);
  };
  const api = {
    get value() { return value; },
    set(/** @type {string} */ date, /** @type {boolean} */ fire = false) {
      const was = value; value = date;
      if (page(date) < 0 || page(date) > 2 * SPAN) render(); else { refresh(); align(true); }
      if (fire && date !== was) emit(el, "select", { kind: "day", value: date, label: long.format(parseDay(date)) });
    },
    mark(/** @type {string[]} */ dates) { marked = new Set(dates); refresh(); },
    today(fire = false) { api.set(today, fire); },
  };
  el.addEventListener("click", (e) => { const b = up(e, ".bv-daystrip__day"); if (b && b.dataset.date !== value) api.set(/** @type {string} */ (b.dataset.date), true); });
  el.addEventListener("keydown", (e) => {
    const b = up(e, ".bv-daystrip__day"); if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 7, ArrowUp: -7 }[e.key]; if (!step) return;
    e.preventDefault(); api.set(addDays(value, step), true); days().find((x) => x.dataset.date === value)?.focus();
  });
  addEventListener("resize", () => align(false));
  render(); hand0([track.querySelector('[aria-pressed="true"]')]);
  /** @type {any} */ (el).bvDayStrip = api;
  return api;
}
g.bvDayStrip = bvDayStrip;

// ---- swipe days: the content area follows a sideways swipe, fires bv:step, and slides the next day in ----
/** @param {HTMLElement} area  @param {{ strip?: string }} [opts] */
export function bvSwipeDays(area, opts = {}) {
  const sel = opts.strip || area.dataset.bvSwipe || "";
  const rtl = () => getComputedStyle(area).direction === "rtl";
  let busy = false; let id = -1; let sx = 0; let sy = 0; let t0 = 0; let dx = 0; let drag = false;
  const fire = (/** @type {-1|1} */ step, /** @type {"swipe"|"key"} */ via) => {
    const ev = new CustomEvent("bv:step", { bubbles: true, cancelable: true, detail: { step, via } });
    area.dispatchEvent(ev);
    const strip = sel ? /** @type {any} */ (document.querySelector(sel))?.bvDayStrip : null;
    if (!ev.defaultPrevented && strip) strip.set(addDays(strip.value, step), true);
  };
  const reset = () => { for (const a of area.getAnimations()) a.cancel(); area.style.translate = ""; };
  const go = async (/** @type {-1|1} */ step, /** @type {"swipe"|"key"} */ via, from = 0) => {
    if (busy) return; busy = true;
    try {
      if (reduced()) { fire(step, via); return; }
      const w = area.clientWidth || 320; const dir = rtl() ? -step : step; // dir 1 = the content leaves towards the start side
      await area.animate([{ translate: `${from}px 0`, opacity: 1 }, { translate: `${-dir * w * 0.35}px 0`, opacity: 0 }], { duration: 110, easing: "ease-in", fill: "forwards" }).finished;
      reset(); fire(step, via);
      await area.animate([{ translate: `${dir * w * 0.35}px 0`, opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 170, easing: "ease-out" }).finished;
    } catch {} finally { reset(); busy = false; }
  };
  const swallow = (/** @type {Event} */ c) => { c.stopPropagation(); c.preventDefault(); };
  area.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || !e.isPrimary || busy || /** @type {HTMLElement} */ (e.target).closest("input, textarea, select, .bv-chips, .bv-scroll-x, .bv-table-wrap, [data-bv-no-swipe]")) return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY; t0 = e.timeStamp; dx = 0; drag = false;
  });
  area.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const mx = e.clientX - sx; const my = e.clientY - sy;
    if (!drag) { if (Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) * 1.5) drag = true; else return; }
    dx = mx; area.style.translate = `${dx}px 0`;
  });
  const end = (/** @type {PointerEvent} */ e, /** @type {boolean} */ cancel) => {
    if (e.pointerId !== id) return; id = -1; if (!drag) return; drag = false;
    addEventListener("click", swallow, { capture: true, once: true }); setTimeout(() => removeEventListener("click", swallow, true), 50); // the lift of a drag is not a tap
    const quick = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > 0.5 && Math.abs(dx) > 40;
    if (!cancel && (Math.abs(dx) > Math.min(90, area.clientWidth * 0.25) || quick)) void go(/** @type {-1|1} */ ((dx > 0 ? -1 : 1) * (rtl() ? -1 : 1)), "swipe", dx);
    else if (reduced()) area.style.translate = "";
    else { const from = dx; area.style.translate = ""; area.animate([{ translate: `${from}px 0` }, { translate: "0 0" }], { duration: 150, easing: "ease-out" }); }
  };
  area.addEventListener("pointerup", (e) => end(e, false));
  area.addEventListener("pointercancel", (e) => end(e, true));
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight") || !area.isConnected || area.offsetParent === null) return;
    const t = /** @type {HTMLElement} */ (e.target);
    if (t.closest?.('input, textarea, select, [contenteditable], [role="tab"], [role="slider"], [role="radio"], [role="combobox"], [role="menuitem"], [role="listbox"], .bv-daystrip, .bv-chips[data-bv-single], .bv-group[data-bv-single]') || document.querySelector("dialog[open], [popover]:popover-open")) return;
    e.preventDefault(); void go(/** @type {-1|1} */ ((e.key === "ArrowRight" ? 1 : -1) * (rtl() ? -1 : 1)), "key");
  });
}
g.bvSwipeDays = bvSwipeDays;

// ---- carousel dots ----
const carousel = (c) => {
  const track = c.querySelector(".bv-carousel__track"); if (!track || c.querySelector(".bv-carousel__dots")) return;
  track.tabIndex = 0; // a scroll container must be reachable by keyboard (arrow keys scroll it)
  const slides = [...track.children]; if (slides.length < 2) return;
  const dots = document.createElement("div"); dots.className = "bv-carousel__dots";
  const mark = (k) => [...dots.children].forEach((b, n) => b.setAttribute("aria-current", String(n === k)));
  slides.forEach((sl, n) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `${c.dataset.labelSlide || "Slide"} ${n + 1}`);
    b.onclick = () => {
      const to = sl.offsetLeft - slides[0].offsetLeft; // negative in RTL; the track may end before the slide reaches the start edge
      const left = Math.sign(to) * Math.min(Math.abs(to), track.scrollWidth - track.clientWidth);
      pick = { left, there: Math.abs(track.scrollLeft - left) < 4 }; // already there: no scroll event will come to say so
      track.scrollTo({ left: to }); mark(n);
    };
    dots.append(b);
  });
  c.append(dots);
  // current = the slide nearest the start edge; the last one once scrolled to the end (several may be visible)
  // A picked dot stays current while its scroll travels and as long as the track rests where it led (no timer: a slow scroll outlived one and ended on the wrong dot); touching the track or scrolling on gives it back to the position.
  /** @type {{ left: number, there: boolean } | null} */
  let pick = null;
  for (const t of ["pointerdown", "wheel", "keydown"]) track.addEventListener(t, () => { pick = null; }, { passive: true });
  const sync = () => {
    if (pick) {
      if (Math.abs(track.scrollLeft - pick.left) < 4) pick.there = true; else if (pick.there) pick = null;
      if (pick) return;
    }
    const end = track.scrollLeft > 0 && track.scrollLeft + track.clientWidth >= track.scrollWidth - 2; // > 0: before the first layout every size is 0, which is not "the end"
    const x = track.scrollLeft + slides[0].offsetLeft;
    mark(end ? slides.length - 1 : slides.reduce((best, sl, n) => (Math.abs(sl.offsetLeft - x) < Math.abs(slides[best].offsetLeft - x) ? n : best), 0));
  };
  track.addEventListener("scroll", sync, { passive: true }); sync();
  track.addEventListener("scrollend", () => { if (pick && !pick.there) pick = null; sync(); }); // the scroll was cut short: it will never arrive
};
// ---- chat: start at the newest message, stay pinned while at the bottom ----
const chat = (l) => {
  l.scrollTop = l.scrollHeight;
  let pinned = true;
  l.addEventListener("scroll", () => { pinned = l.scrollHeight - l.scrollTop - l.clientHeight < 40; }, { passive: true });
  new MutationObserver(() => { if (pinned) l.scrollTop = l.scrollHeight; }).observe(l, { childList: true, subtree: true });
};

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const kindOf = (/** @type {Element} */ b) => (b.matches(".bv-toast") ? "toast" : b.matches(".bv-banner") ? "banner" : "alert");
function dismissToast(/** @type {HTMLElement} */ t, /** @type {string} */ reason) {
  if (t.dataset.leaving) return;
  t.dataset.leaving = "1";
  emit(t, "dismiss", { kind: kindOf(t), reason });
  setTimeout(() => t.remove(), reduce() ? 0 : 220);
}
const ICONS = { info: "M12 11v6M12 7.5v.1", success: "M5 12.5l5 5L19.5 7", warning: "M12 8v5M12 16.5v.1", danger: "M7 7l10 10M17 7L7 17" };
/** Show a toast; returns its element. timeout 0 = stays until closed (default 4 s, 8 s with an action).
 * `action: { label, onClick }` adds a button (Undo): it runs onClick (once per toast), then dismisses the toast. `key`: a toast with the same key is replaced in place instead of stacking. */
/** @type {WeakMap<Element, ReturnType<typeof setTimeout>>} */
const toastTimers = new WeakMap();
export const bvToast = (/** @type {string} */ message, /** @type {{ title?: string, type?: "info" | "success" | "warning" | "danger", timeout?: number, action?: { label: string, onClick: (e: MouseEvent) => void }, key?: string }} */ { title = "", type = "info", action, key, timeout = action ? 8000 : 4000 } = {}) => {
  let box = document.querySelector(".bv-toasts");
  if (!box) { box = document.createElement("div"); box.className = "bv-toasts"; box.setAttribute("aria-live", "polite"); document.body.append(box); }
  const t = document.createElement("div");
  t.className = `bv-alert bv-toast${type === "info" ? "" : ` bv-alert--${type}`}`;
  t.setAttribute("role", type === "danger" ? "alert" : "status");
  const ns = "http://www.w3.org/2000/svg";
  const ico = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  ico.setAttribute("viewBox", "0 0 24 24"); ico.setAttribute("aria-hidden", "true");
  for (const [k, v] of Object.entries({ d: ICONS[type] || ICONS.info, fill: "none", stroke: "currentColor", "stroke-width": "2.8", "stroke-linecap": "round", "stroke-linejoin": "round" })) path.setAttribute(k, v);
  ico.append(path);
  const body = document.createElement("div"); body.className = "bv-alert__body";
  if (title) { const h = document.createElement("span"); h.className = "bv-alert__title"; h.textContent = title; body.append(h); }
  body.append(message);
  const x = document.createElement("button"); x.className = "bv-close"; x.setAttribute("aria-label", "Dismiss"); x.type = "button";
  x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  if (action) {
    const a = mk("button", "bv-btn bv-btn--sm bv-toast__action", action.label); a.type = "button";
    a.addEventListener("click", (e) => { try { action.onClick(e); } finally { dismissToast(t, "action"); } }, { once: true }); // the button stays up while the toast leaves
    t.append(ico, body, a, x);
  } else t.append(ico, body, x);
  const old = key ? [...box.querySelectorAll(".bv-toast[data-key]")].find((o) => /** @type {HTMLElement} */ (o).dataset.key === key && !(/** @type {HTMLElement} */ (o).dataset.leaving)) : null;
  if (key) t.dataset.key = key;
  if (old) { const hand = keepFocus(/** @type {HTMLElement} */ (old)); const cross = !!document.activeElement?.matches(".bv-close"); clearTimeout(toastTimers.get(old)); old.replaceWith(t); hand([cross ? null : t.querySelector(".bv-toast__action"), x], t); } else box.append(t);
  if (timeout) toastTimers.set(t, setTimeout(() => dismissToast(t, "timeout"), timeout));
  return t;
};
const bannerTop = () => { const h = document.querySelector(".bv-header, .bv-app__top"); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; };
const placeBanners = () => { const b = /** @type {HTMLElement | null} */ (document.querySelector(".bv-banners")); if (b) b.style.top = `${bannerTop()}px`; };
addEventListener("scroll", placeBanners, { passive: true });
addEventListener("resize", placeBanners);
/** Slide a full-width banner down from under the header. timeout 0 = stays until closed. */
export const bvBanner = (/** @type {string} */ message, /** @type {{ title?: string, type?: "info" | "success" | "warning" | "danger", timeout?: number }} */ { title = "", type = "info", timeout = 0 } = {}) => {
  let box = document.querySelector(".bv-banners");
  if (!box) { box = document.createElement("div"); box.className = "bv-banners"; box.setAttribute("aria-live", "polite"); document.body.append(box); }
  placeBanners();
  const t = document.createElement("div");
  t.className = `bv-banner bv-banner--float${type === "info" ? "" : ` bv-banner--${type}`}`;
  t.setAttribute("role", type === "danger" ? "alert" : "status");
  const text = document.createElement("span"); text.className = "bv-banner__text";
  if (title) { const b = document.createElement("b"); b.textContent = `${title} `; text.append(b); }
  text.append(message);
  t.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${ICONS[type] || ICONS.info}" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const x = document.createElement("button"); x.className = "bv-close"; x.setAttribute("aria-label", "Dismiss"); x.type = "button";
  x.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  t.append(text, x); box.append(t);
  if (timeout) setTimeout(() => dismissToast(t, "timeout"), timeout);
  return t;
};
g.bvToast = bvToast;
g.bvBanner = bvBanner;

// ---- confirm: bvConfirm(message, opts) -> Promise, and [data-bv-confirm] on buttons and forms; a kit <dialog> that is built, used once and removed ----
let confirmUid = 0;
/**
 * Ask before a risky action. Resolves false on cancel/Esc/backdrop, true on confirm, or the typed text when `reason` is set (confirm stays disabled until there is some).
 * `run` (async) keeps the dialog open with the confirm button busy while it works; if it throws the message shows inline and the dialog stays. Focus returns to the element that was focused.
 */
export const bvConfirm = (/** @type {string} */ message, /** @type {{ title?: string, confirm?: string, cancel?: string, danger?: boolean, reason?: boolean | string, run?: (reason: string) => unknown }} */ { title = "Are you sure?", confirm = "OK", cancel = "Cancel", danger = false, reason = false, run } = {}) => new Promise((resolve) => {
  const opener = /** @type {HTMLElement | null} */ (document.activeElement);
  const id = `bv-confirm-${++confirmUid}`;
  const d = document.createElement("dialog"); d.className = "bv-dialog bv-confirm"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-labelledby", `${id}-t`); d.setAttribute("aria-describedby", `${id}-m`);
  const head = mk("div", "bv-dialog__head"); const h = mk("span", "", title); h.id = `${id}-t`; head.append(h);
  const body = mk("div", "bv-dialog__body bv-stack"); const msg = mk("p", "", message); msg.id = `${id}-m`; body.append(msg);
  /** @type {HTMLInputElement | null} */
  let input = null;
  if (reason) {
    const f = mk("div", "bv-field"); const l = document.createElement("label"); l.htmlFor = `${id}-r`; l.textContent = typeof reason === "string" ? reason : "Reason";
    input = mk("input", "bv-input"); input.id = `${id}-r`; input.required = true; input.autocomplete = "off"; f.append(l, input); body.append(f);
  }
  const err = mk("p", "bv-error-text"); err.setAttribute("role", "alert"); err.hidden = true; body.append(err);
  const foot = mk("div", "bv-dialog__foot");
  const no = mk("button", "bv-btn", cancel); no.type = "button";
  const yes = mk("button", `bv-btn ${danger ? "bv-btn--danger" : "bv-btn--primary"}`, confirm); yes.type = "button";
  foot.append(no, yes); d.append(head, body, foot); document.body.append(d);
  let busy = false;
  const sync = () => { yes.disabled = busy || (!!input && !input.value.trim()); }; // the reason stays editable while busy
  input?.addEventListener("input", sync); sync();
  no.addEventListener("click", () => d.close("cancel"));
  d.addEventListener("cancel", (e) => { if (busy) e.preventDefault(); });
  yes.addEventListener("click", async () => {
    const val = input ? input.value.trim() : "";
    if (!run) { d.close("ok"); return; }
    busy = true; d.setAttribute("closedby", "none"); err.hidden = true; const hand = keepFocus(d); yes.setAttribute("aria-busy", "true"); yes.disabled = no.disabled = true; hand([input]);
    try { await run(val); busy = false; d.close("ok"); } catch (x) { busy = false; d.removeAttribute("closedby"); yes.removeAttribute("aria-busy"); no.disabled = false; sync(); err.textContent = x instanceof Error ? x.message : String(x); err.hidden = false; if (document.activeElement === d) yes.focus(); }
  });
  d.addEventListener("close", () => {
    const ok = d.returnValue === "ok"; d.remove();
    if (opener?.isConnected) opener.focus();
    resolve(ok ? (input ? input.value.trim() : true) : false);
  });
  d.showModal(); (input || (danger ? no : yes)).focus();
});
g.bvConfirm = bvConfirm;
/** @type {WeakSet<Element>} */
const confirmed = new WeakSet();
/** [data-bv-confirm="message"] on a button or form asks first; data-bv-confirm-title|confirm|cancel, data-bv-danger, data-bv-reason ("Label") configure it. Declined = the click/submit never happens. */
const askFor = (/** @type {HTMLElement} */ el) => {
  const d = el.dataset;
  return bvConfirm(d.bvConfirm, { title: d.bvConfirmTitle, confirm: d.bvConfirmLabel, cancel: d.bvCancelLabel, danger: "bvDanger" in d, reason: "bvReason" in d ? d.bvReason || true : false });
};
document.addEventListener("click", (e) => {
  const b = up(e, "button[data-bv-confirm], a[data-bv-confirm]"); if (!b || confirmed.delete(b)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  askFor(b).then((ok) => { if (ok) { confirmed.add(b); b.click(); } });
}, true);
document.addEventListener("submit", (e) => {
  const f = /** @type {HTMLFormElement} */ (T(e)); if (!f.matches?.("form[data-bv-confirm]") || confirmed.delete(f)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const sub = /** @type {HTMLElement | null} */ (/** @type {SubmitEvent} */ (e).submitter);
  askFor(f).then((ok) => { if (ok) { confirmed.add(f); f.requestSubmit(sub); } });
}, true);

// ---- forms: <form data-bv-validate novalidate>: native constraint validation, shown inline once a field was touched (on leaving it, then live while fixing) and as an error summary on submit ----
// Summary (GOV.UK pattern): .bv-error-summary at the top, role=alert, takes focus; each link jumps to its field. Messages: the kit's own (see MSG below), or data-error / data-error-value-missing|type-mismatch|pattern-mismatch|too-short|... on the control.
// Texts: data-summary-title. data-bv-continue on the form adds a "Continue with {n} problems?" button (data-continue-label) that fires bv:continue (cancelable) and then submits without validating.
const WARN_ICON = [["path", { d: "M12 3L2 20h20zM12 10v5M12 17.5v.1" }]];
const touched = new WeakSet();
const skipCheck = new WeakSet();
let fieldUid = 0;
const fieldsOf = (/** @type {HTMLFormElement} */ f) => /** @type {any[]} */ ([...f.elements]).filter((c) => c.willValidate && c.type !== "hidden" && !(c.type === "radio" && c.name && f.elements[c.name][0] !== c));
// Kit messages, never the browser's own text (that follows the browser's language, not the page's). Reword or translate with data attributes:
// data-error-value-missing|type-mismatch|pattern-mismatch|too-short|too-long|range-underflow|range-overflow|step-mismatch|bad-input on the control (one field) or on the form (every field);
// data-error on a control says one thing for all its problems. {min} {max} {minlength} {maxlength} are filled from the control.
const MSG = { valueMissing: "Fill in this field.", typeMismatch: "Enter a valid value.", patternMismatch: "Use the format asked for.", tooShort: "Use at least {minlength} characters.", tooLong: "Use at most {maxlength} characters.", rangeUnderflow: "Use {min} or more.", rangeOverflow: "Use {max} or less.", stepMismatch: "Use a valid value.", badInput: "Enter a valid value." };
const TYPE_MSG = { email: "Enter an email address, like name@example.com.", url: "Enter a web address, like https://example.com.", number: "Enter a number." };
const fieldMsg = (/** @type {any} */ c) => {
  if (c.validity.customError) return c.validationMessage; // setCustomValidity: the app's own words
  let k = "valueMissing"; for (const x in c.validity) if (x !== "valid" && c.validity[x]) { k = x; break; }
  const a = `error${k[0].toUpperCase()}${k.slice(1)}`;
  const m = c.dataset[a] || c.dataset.error || c.form?.dataset[a] || (k === "typeMismatch" && /** @type {Record<string, string>} */ (TYPE_MSG)[c.type]) || /** @type {Record<string, string>} */ (MSG)[k] || "Check this field.";
  return m.replace(/\{(\w+)\}/g, (/** @type {string} */ _, /** @type {string} */ n) => c.getAttribute(n) ?? "");
};
const labelText = (/** @type {any} */ c) => {
  const l = c.labels?.[0]; if (!l) return c.getAttribute("aria-label") || c.name || "";
  const k = /** @type {HTMLElement} */ (l.cloneNode(true)); for (const x of k.querySelectorAll("input, select, textarea, button, .bv-error-text")) x.remove();
  return text(k);
};
const errOf = (/** @type {any} */ c) => (c.id ? document.getElementById(`${c.id}-err`) : null);
const clearErr = (/** @type {any} */ c) => {
  const p = errOf(c); if (!p) return;
  p.remove(); c.removeAttribute("aria-invalid");
  const rest = (c.getAttribute("aria-describedby") || "").split(" ").filter((x) => x && x !== p.id).join(" ");
  if (rest) c.setAttribute("aria-describedby", rest); else c.removeAttribute("aria-describedby");
};
const showErr = (/** @type {any} */ c, /** @type {string} */ msg) => {
  if (!c.id) c.id = `bv-f${++fieldUid}`;
  let p = errOf(c);
  if (!p) {
    p = mk("p", "bv-error-text"); p.id = `${c.id}-err`;
    (c.closest("label") || c).after(p);
    c.setAttribute("aria-describedby", `${c.getAttribute("aria-describedby") || ""} ${p.id}`.trim());
  }
  p.replaceChildren(icon(WARN_ICON), msg); c.setAttribute("aria-invalid", "true");
};
/** Validate one control; true when valid. */
const checkField = (/** @type {any} */ c) => { if (c.checkValidity()) { clearErr(c); return true; } showErr(c, fieldMsg(c)); return false; };
const summary = (/** @type {HTMLFormElement} */ f) => {
  let s = /** @type {HTMLElement | null} */ (f.querySelector(":scope > .bv-error-summary"));
  if (!s) { s = mk("div", "bv-error-summary"); f.prepend(s); }
  if (!s.firstElementChild) {
    const h = mk("h2", "bv-error-summary__title", f.dataset.summaryTitle || "There is a problem"); if (!f.id) f.id = `bv-form${++fieldUid}`; h.id = `${f.id}-sum`;
    s.append(h, mk("ul", "bv-error-summary__list")); s.tabIndex = -1; s.setAttribute("role", "alert"); s.setAttribute("aria-labelledby", h.id);
  }
  return s;
};
const refreshSummary = (/** @type {HTMLFormElement} */ f) => {
  const s = /** @type {HTMLElement | null} */ (f.querySelector(":scope > .bv-error-summary")); if (!s || s.hidden) return;
  const hand = keepFocus(s); const at = document.activeElement?.getAttribute("href");
  const errs = fieldsOf(f).filter(errOf);
  // update in place: a rebuilt link or button under the pointer would swallow the click that caused the blur
  const ul = s.querySelector("ul");
  const want = errs.map((c) => `${labelText(c)}: ${text(errOf(c))}`);
  const have = [...ul.querySelectorAll("a")];
  if (want.length !== have.length || want.some((t, i) => t !== text(have[i]) || have[i].getAttribute("href") !== `#${errs[i].id}`)) {
    ul.replaceChildren(...errs.map((c, i) => { const a = mk("a", "", want[i]); a.href = `#${c.id}`; const li = document.createElement("li"); li.append(a); return li; }));
  }
  const label = (f.dataset.continueLabel || "Continue with {n} problems?").replace("{n}", format("number", errs.length, { locale: f.dataset.locale }));
  let b = /** @type {HTMLButtonElement | null} */ (s.querySelector("button[data-bv-continue]"));
  if ("bvContinue" in f.dataset && errs.length) { if (!b) { b = mk("button", "bv-btn"); b.type = "button"; b.dataset.bvContinue = ""; s.append(b); } if (text(b) !== label) b.textContent = label; } else b?.remove();
  s.hidden = !errs.length;
  const links = [...ul.querySelectorAll("a")]; hand([links.find((a) => a.getAttribute("href") === at), ...links], s.hidden ? f : s);
};
const validated = (/** @type {any} */ c) => c.form?.hasAttribute?.("data-bv-validate");
document.addEventListener("input", (e) => { const c = /** @type {any} */ (e.target); if (!validated(c)) return; touched.add(c); if (errOf(c)) { checkField(c); refreshSummary(c.form); } });
// pressing a button inside the form must not validate the field being left: an error line appearing under the pointer moves the button and the click is lost
let pressing = false;
document.addEventListener("pointerdown", (e) => { pressing = !!T(e).closest?.("form[data-bv-validate] button"); }, true);
document.addEventListener("pointerup", () => setTimeout(() => { pressing = false; }, 50), true);
document.addEventListener("focusout", (e) => { const c = /** @type {any} */ (e.target); if (!pressing && validated(c) && touched.has(c) && c.willValidate) { checkField(c); refreshSummary(c.form); } });
document.addEventListener("submit", (e) => {
  const f = /** @type {HTMLFormElement} */ (e.target); if (!f.hasAttribute?.("data-bv-validate") || skipCheck.has(f)) return;
  const bad = fieldsOf(f).filter((c) => !checkField(c));
  if (!bad.length) { f.querySelector(":scope > .bv-error-summary")?.setAttribute("hidden", ""); return; }
  e.preventDefault();
  const s = summary(f); s.hidden = false; refreshSummary(f); s.focus();
  emit(f, "invalid", { count: bad.length, fields: bad.map((c) => c.name || c.id) });
}, true);
document.addEventListener("click", (e) => {
  const a = up(e, ".bv-error-summary a[href^='#']");
  if (a) { const c = document.getElementById(a.getAttribute("href").slice(1)); if (c) { e.preventDefault(); c.focus(); c.scrollIntoView({ block: "center" }); } return; }
  const b = up(e, "button[data-bv-continue]"); if (!b) return;
  const f = /** @type {HTMLFormElement} */ (b.closest("form"));
  if (f.dispatchEvent(new CustomEvent("bv:continue", { bubbles: true, cancelable: true, detail: { problems: fieldsOf(f).filter(errOf).length } }))) { skipCheck.add(f); f.requestSubmit(); skipCheck.delete(f); }
});

// ---- honest-data cues: .bv-source[data-state="live|stale|broken"][data-source][data-time][data-stale-after="minutes"] gets its word, a tooltip (source + how long ago) and screen-reader text ----
const SOURCE_WORD = { live: "Live", stale: "Stale", broken: "Broken" };
const sourcePill = (/** @type {HTMLElement} */ el) => {
  const d = el.dataset;
  const t = d.time ? new Date(d.time) : null; const when = t && !Number.isNaN(+t) ? t : null;
  const state = d.state || (when && d.staleAfter && (Date.now() - +when) / 60000 > Number(d.staleAfter) ? "stale" : "live");
  if (d.state !== state) d.state = state;
  const tip = [d.source, when && format("relative", when, { locale: d.locale })].filter(Boolean).join(" · ");
  if (tip) { d.bvTip = tip; el.tabIndex = 0; }
  if (!text(el) || "bvGen" in d) {
    d.bvGen = "";
    const word = d[`label${state[0].toUpperCase()}${state.slice(1)}`] || SOURCE_WORD[state] || state;
    el.replaceChildren(word);
    if (tip) { const s = mk("span", "bv-sr-only", `, ${tip}`); el.append(s); }
  }
};

// ---- provider sign-in button: <button class="bv-provider" data-bv-provider="google|bonavulpes" [data-intent="signup|continue"]> ----
// Google's branding rules (developers.google.com/identity/branding-guidelines): the standard-colour G unchanged, text "Sign in with / Sign up with / Continue with Google" (translate by writing your own text inside), light/dark fills from tokens.
const GOOGLE_G = [
  ["path", { d: "M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z", fill: "#4285f4" }],
  ["path", { d: "M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z", fill: "#34a853" }],
  ["path", { d: "M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9z", fill: "#fbbc05" }],
  ["path", { d: "M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6z", fill: "#ea4335" }],
];
const GOOGLE_TEXT = { signin: "Sign in with Google", signup: "Sign up with Google", continue: "Continue with Google" };
// Bona Vulpes: the brand logo as it is (logos/bona-vulpes.svg, set by CSS), Portuguese text when the page (or an ancestor) says lang="pt".
const BV_TEXT = {
  en: { signin: "Sign in with Bona Vulpes", signup: "Sign up with Bona Vulpes", continue: "Continue with Bona Vulpes" },
  pt: { signin: "Iniciar sessão com a Bona Vulpes", signup: "Registar com a Bona Vulpes", continue: "Continuar com a Bona Vulpes" },
};
const bvMark = () => { const m = mk("span", "bv-provider__mark"); m.setAttribute("aria-hidden", "true"); return m; };
const googleMark = () => { const g = icon(GOOGLE_G); g.removeAttribute("fill"); g.removeAttribute("stroke"); return g; };
const provider = (/** @type {HTMLElement} */ b) => {
  const name = b.dataset.bvProvider;
  if (name !== "google" && name !== "bonavulpes") return;
  const lang = b.closest("[lang]")?.getAttribute("lang")?.toLowerCase().startsWith("pt") ? "pt" : "en";
  const texts = /** @type {Record<string, string>} */ (name === "google" ? GOOGLE_TEXT : BV_TEXT[lang]);
  const label = text(b) || texts[b.dataset.intent || ""] || texts.signin;
  b.replaceChildren(name === "google" ? googleMark() : bvMark(), mk("span", "bv-provider__text", label));
  b.classList.add("bv-provider");
};

// ---- identity: one source fills every [data-bv-slot="name|email|avatar|app|env"] ----
// bvIdentity(data, { adapter: "me" | "supabase" | "cf-access" }): data = the JSON of /api/me, a Supabase session object (the app passes it; no SDK here) or Cloudflare Access get-identity; null = signed out;
// { state: "signedout" | "noaccess" | "error" } sets that state directly. Elements with [data-bv-identity-gate] get data-bv-state (the kit's four states plus "signedout") while not signed in.
// [data-bv-identity="/api/me"] fetches and applies it (401 = signed out, 403 = no access); data-bv-identity-adapter picks the adapter ("cf-access" is guessed from /cdn-cgi/access/).
// The env slot is hidden on prod: env = its data-env, else data.env, else the host (localhost, dev., staging. ... = that word; anything else = prod).
/** @typedef {{ name?: string, email?: string, avatar?: string, app?: string, env?: string, state?: string }} BvWho */
/** @type {Record<string, (j: any) => BvWho>} */
const ADAPTERS = {
  me: (j) => ({ name: j.name ?? j.displayName ?? j.username, email: j.email, avatar: j.avatar ?? j.avatar_url ?? j.picture, app: j.app, env: j.env }),
  supabase: (s) => { const u = s.user ?? s; const m = u.user_metadata ?? {}; return { name: m.full_name ?? m.name, email: u.email, avatar: m.avatar_url ?? m.picture }; },
  "cf-access": (j) => ({ name: j.name, email: j.email }),
};
/** The environment a host name suggests: "dev" for localhost, "staging"/"dev"/"test"/"preview" as a name part (dev.x.com, x-staging.y.com), else "prod". */
export const bvHostEnv = (/** @type {string} */ h = location.hostname) => (/^(localhost|127\.|\[::1\])|\.(local|localhost|test)$/.test(h) ? "dev" : /(^|[.-])(dev|staging|test|preview)([.-]|$)/.exec(h)?.[2] || "prod");
const initials = (/** @type {string} */ n) => n.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("");
const envSlot = (/** @type {HTMLElement} */ el, /** @type {string | undefined} */ env) => { const e = el.dataset.env || env || bvHostEnv(); el.hidden = e === "prod"; el.textContent = e === "prod" ? "" : e; };
/** @type {WeakMap<Element, Node[]>} */
const slotOrig = new WeakMap();
/** @param {any} data @param {{ adapter?: string }} [o] */
export const bvIdentity = (data, { adapter = "me" } = {}) => {
  const state = data?.state ?? (data ? "signedin" : "signedout");
  /** @type {BvWho} */
  const who = state === "signedin" ? ADAPTERS[adapter](data) : {};
  root.dataset.bvUser = state;
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll("[data-bv-slot]"))) {
    const kind = el.dataset.bvSlot;
    if (kind === "env") { envSlot(el, data?.env || who.env); continue; }
    if (kind === "version") continue; // filled from version.json / data-version, never by the identity
    if (!slotOrig.has(el)) slotOrig.set(el, [...el.childNodes]);
    const v = kind === "name" ? who.name || who.email : who[kind];
    if (kind === "avatar" && v === undefined && who.name) { el.replaceChildren(initials(who.name).toUpperCase()); continue; }
    if (kind === "avatar" && v) { const i = document.createElement("img"); i.src = v; i.alt = ""; el.replaceChildren(i); continue; }
    if (v) el.textContent = v; else el.replaceChildren(...slotOrig.get(el));
  }
  for (const gate of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll("[data-bv-identity-gate]"))) {
    if (state === "signedin") delete gate.dataset.bvState; else gate.dataset.bvState = state;
  }
  return { state, ...who };
};
g.bvIdentity = bvIdentity;
g.bvHostEnv = bvHostEnv;
/** [data-bv-slot="version"]: "v1.2.3" from data-version (a build stamp) or, failing that, the "version" field of data-src (default /version.json). Fetch fails: the markup stays as written. */
const versionSlot = async (/** @type {HTMLElement} */ el) => {
  const put = (/** @type {string} */ v) => { el.textContent = /^v/i.test(v) ? v : `v${v}`; };
  if (el.dataset.version) return put(el.dataset.version);
  try { const r = await fetch(el.dataset.src || "/version.json", { headers: { accept: "application/json" } }); const v = r.ok && (await r.json()).version; if (v) put(String(v)); } catch {}
};
const identityLoad = async (/** @type {HTMLElement} */ el) => {
  const url = el.dataset.bvIdentity; const adapter = el.dataset.bvIdentityAdapter || (url.includes("/cdn-cgi/access/") ? "cf-access" : "me");
  try {
    const r = await fetch(url, { credentials: "same-origin", headers: { accept: "application/json" } });
    bvIdentity(r.status === 401 ? null : r.status === 403 ? { state: "noaccess" } : r.ok ? await r.json() : { state: "error" }, { adapter });
  } catch { bvIdentity({ state: "error" }); }
};

// ---- auto-wiring: elements that need set-up (not just a delegated listener) are wired once, now and whenever markup is added later ----
/** @type {Map<string, WeakSet<Element>>} */
const wired = new Map();
const once = (/** @type {string} */ kind, /** @type {Element} */ el) => {
  let seen = wired.get(kind);
  if (!seen) { seen = new WeakSet(); wired.set(kind, seen); }
  if (seen.has(el)) return false;
  seen.add(el); return true;
};
/** Size a div progress bar: data-value="62" -> --value: 62% (no inline style needed, so a strict CSP stays possible). */
const sizeBar = (/** @type {HTMLElement} */ el) => el.style.setProperty("--value", `${Math.min(100, Math.max(0, Number.parseFloat(el.dataset.value) || 0))}%`);
/** data-color="#e63946": the colour of a swatch (--bv-swatch) or the identity colour of a dot, avatar or any block (--bv-identity), set through the CSSOM (no style="" needed). */
const paint = (/** @type {HTMLElement} */ el) => el.style.setProperty(el.matches(".bv-swatch") ? "--bv-swatch" : "--bv-identity", el.dataset.color);
const BARS = ".bv-progress[data-value]:not(progress)";
/** Deprecated kit classes: `"bv-old": "use bv-new; removed in 1.2.0"`. A class stays here (warning once in the console) for one minor release before it is removed; see README "Versioning". */
/** @type {Record<string, string>} */
const DEPRECATED = {};
const warned = new Set();
/** @type {{ kind: string, sel: string, fn: (el: HTMLElement) => void }[]} */
const exts = [];
/** @type {((r: MutationRecord, t: HTMLElement) => boolean)[]} */
const muts = [];
/** Extension point for bv-data.js: wire `sel` with `fn` (now and for later markup) and offer attribute mutations to `mut` (true = handled). */
const ext = (/** @type {string} */ kind, /** @type {string} */ sel, /** @type {(el: HTMLElement) => void} */ fn, /** @type {(r: MutationRecord, t: HTMLElement) => boolean} */ mut) => { exts.push({ kind, sel, fn }); if (mut) muts.push(mut); if (document.readyState !== "loading") wire(); };
/** @returns {any} */
const mk = (/** @type {string} */ tag, /** @type {string} */ cls, /** @type {string} */ txt = "") => { const e = document.createElement(tag); e.className = cls; if (txt) e.textContent = txt; return e; };
g.bvKit = { emit, text, icon, up, mk, ext, keepFocus };
/**
 * Wire every not-yet-wired bv element inside `scope` (default: the whole document) and return how many were new.
 * Runs on load and, through a MutationObserver, for markup added later (SPAs, SvelteKit, React); calling it again is a no-op.
 */
export function wire(/** @type {ParentNode} */ scope = document) {
  let n = 0;
  if (scope === document) { placeTabs(); allMin(); } // they move and size boxes: part of wiring, so a page that wires before its first paint has no shift from them later
  const each = (/** @type {string} */ kind, /** @type {string} */ sel, /** @type {(el: HTMLElement) => void} */ fn) => {
    const all = /** @type {HTMLElement[]} */ ([...(/** @type {Element} */ (scope).matches?.(sel) ? [scope] : []), ...scope.querySelectorAll(sel)]);
    for (const el of all) if (once(kind, el)) { fn(el); n++; }
  };
  for (const c in DEPRECATED) if (!warned.has(c) && /** @type {Element} */ (scope).querySelector?.(`.${c}`)) { warned.add(c); console.warn(`bv: .${c} is deprecated: ${DEPRECATED[c]}`); }
  each("themeswitch", "[data-bv-theme-switch]:empty", (el) => {
    const d = el.dataset;
    bvThemeSwitch(el, { label: d.label || "Theme", iconsOnly: "iconsOnly" in d, labels: { system: d.labelSystem, light: d.labelLight, dark: d.labelDark } });
  });
  each("themetoggle", "[data-bv-theme-toggle], [data-bv-theme-switch]", () => {});
  each("year", "[data-bv-year]", (y) => { y.textContent = String(new Date().getFullYear()); });
  each("lang", "[data-bv-lang][data-options]:empty", (el) => {
    try { bvLangPicker(el, { label: el.dataset.label || "Language", value: el.dataset.value, options: JSON.parse(el.dataset.options) }); } catch {}
  });
  each("range", 'input[type="range"]', (r) => fill(/** @type {HTMLInputElement} */ (r)));
  each("stepper", ".bv-stepper", stepSync);
  each("fab", ".bv-fab", fab);
  each("carousel", ".bv-carousel[data-bv-carousel]", carousel);
  each("chat", ".bv-chat__list", chat);
  each("rove", '[role="tablist"], .bv-group[data-bv-single], .bv-swatches[data-bv-single], .bv-chips[data-bv-single]', rove);
  each("daystrip", "[data-bv-daystrip]", (el) => bvDayStrip(el));
  each("swipe", "[data-bv-swipe]", (el) => bvSwipeDays(el));
  each("color", "[data-color]", paint);
  each("navtoggle", "[data-bv-nav-toggle]", () => {});
  each("bar", BARS, sizeBar);
  for (const x of exts) each(x.kind, x.sel, x.fn);
  each("source", ".bv-source", sourcePill);
  each("provider", "[data-bv-provider]", provider);
  each("env", '[data-bv-slot="env"]', (el) => envSlot(el, undefined));
  each("version", '[data-bv-slot="version"]', versionSlot);
  each("identity", "[data-bv-identity]", identityLoad);
  if (n) { apply(get()); navSet(navGet()); }
  if (scope === document && document.readyState !== "loading") watch();
  return n;
}
g.bvWire = wire;

let watching = false;
/** Follow later changes. Starts with the first whole-page wiring, not at DOMContentLoaded: a page script that runs in between (it fills a box and drops its data-bv-state) must be seen, or the box stays inert. */
const watch = () => {
  if (watching) return;
  watching = true;
  new MutationObserver((records) => {
    for (const r of records) {
      const t = /** @type {HTMLElement} */ (r.target);
      if (muts.some((m) => m(r, t))) continue;
      if (r.type === "childList") { for (const node of r.addedNodes) if (node instanceof Element) wire(node); }
      else if (r.attributeName === "data-value" && t.matches(BARS)) sizeBar(t);
      else if (r.attributeName === "data-color") paint(t);
      else if (r.attributeName === "data-state" || r.attributeName === "data-time") { if (t.matches(".bv-source")) sourcePill(t); }
      else if (r.attributeName === "open" && r.oldValue === null && t.matches(SHEETS) && t.hasAttribute("open")) emit(t, "open", { kind: dlgKind(t) });
    }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-value", "data-color", "open", "lang", "data-bv-state", "data-values", "data-currency", "data-bv-format", "data-state", "data-time"] });
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => wire(), { once: true }); else wire();
