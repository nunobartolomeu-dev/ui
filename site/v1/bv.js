/* Bona Vulpes UI: theme toggle, range fill (--val), toggle groups, dismissible banners/alerts, toasts. Load in <head> to avoid a flash.
   Theme: [data-bv-theme-toggle] cycles system -> light -> dark. [data-bv-theme-switch] = segmented System/Light/Dark
   (bvThemeSwitch(el, { label, labels: {system, light, dark}, iconsOnly }) or data-label / data-label-system|light|dark on an empty element).
   Language picker: bvLangPicker(el, { label, value, options: [{ value, label, flag }] }) (or data-options JSON on [data-bv-lang]);
   fires "bv-lang-change" (detail.value) on the element. Keep this script in <head>, synchronous: it sets data-theme before first paint.
   Footer: [data-bv-year] gets the current year.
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
   Toast: bvToast("Saved", { title, type: "info|success|warning|danger", timeout: 4000 }); timeout 0 = stays until closed. */
(() => {
  const KEY = "bv-theme";
  const root = document.documentElement;
  const order = ["system", "light", "dark"];
  const get = () => { try { return localStorage.getItem(KEY) || "system"; } catch { return "system"; } };
  const apply = (t) => {
    if (t === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
    for (const b of document.querySelectorAll("[data-bv-theme-toggle]")) {
      b.dataset.bvTheme = t;
      b.setAttribute("aria-label", `Theme: ${t} (click to change)`);
    }
    for (const g of document.querySelectorAll("[data-bv-theme-switch]")) for (const b of g.querySelectorAll("[data-value]")) {
      const on = b.dataset.value === t;
      b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1;
    }
  };
  const set = (t) => { try { t === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, t); } catch {} apply(t); };
  apply(get());
  document.addEventListener("DOMContentLoaded", () => apply(get()));
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-bv-theme-toggle]")) set(order[(order.indexOf(get()) + 1) % 3]);
  });
  const fill = (r) => r.style.setProperty("--val", ((r.value - (r.min || 0)) / ((r.max || 100) - (r.min || 0)) * 100).toFixed(2));
  const fillAll = () => { for (const r of document.querySelectorAll('input[type="range"]')) fill(r); };
  document.addEventListener("input", (e) => { if (e.target.matches?.('input[type="range"]')) fill(e.target); });
  document.addEventListener("DOMContentLoaded", fillAll);
  window.bvTheme = { get, set };
  addEventListener("storage", (e) => { if (e.key === KEY) apply(get()); });

  // ---- theme switch (segmented System / Light / Dark) ----
  const SVG = "http://www.w3.org/2000/svg";
  const icon = (d) => {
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
  window.bvThemeSwitch = (el, { label = "Theme", labels = {}, iconsOnly = false } = {}) => {
    const names = { system: labels.system || "System", light: labels.light || "Light", dark: labels.dark || "Dark" }; // data-label-* may be unset (undefined)
    el.replaceChildren();
    el.classList.add("bv-seg"); el.classList.toggle("bv-seg--icons", iconsOnly);
    el.setAttribute("role", "radiogroup"); el.setAttribute("aria-label", label); el.setAttribute("data-bv-theme-switch", "");
    for (const t of order) {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.dataset.value = t;
      const l = document.createElement("span"); l.className = "bv-seg__label"; l.textContent = names[t];
      b.append(icon(THEME_ICONS[t]), l);
      if (iconsOnly) { b.title = names[t]; b.setAttribute("aria-label", names[t]); }
      el.append(b);
    }
    apply(get());
  };
  const autoSwitches = () => {
    for (const el of document.querySelectorAll("[data-bv-theme-switch]:empty")) {
      const d = el.dataset;
      window.bvThemeSwitch(el, { label: d.label || "Theme", iconsOnly: "iconsOnly" in d, labels: { system: d.labelSystem, light: d.labelLight, dark: d.labelDark } });
    }
    apply(get());
    for (const y of document.querySelectorAll("[data-bv-year]")) y.textContent = String(new Date().getFullYear());
  };
  document.addEventListener("DOMContentLoaded", autoSwitches);
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-bv-theme-switch] [data-value]"); if (b) set(b.dataset.value); });
  document.addEventListener("keydown", (e) => {
    const b = e.target.closest?.("[data-bv-theme-switch] [data-value]");
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!b || !d) return;
    e.preventDefault();
    const bs = [...b.parentElement.querySelectorAll("[data-value]")];
    const n = bs[(bs.indexOf(b) + d + bs.length) % bs.length];
    set(n.dataset.value); n.focus();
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
  const langPick = (el, o) => {
    for (const x of langOpts(el)) x.setAttribute("aria-selected", String(x === o));
    langSync(el); langShow(el, false, true);
    el.dispatchEvent(new CustomEvent("bv-lang-change", { bubbles: true, detail: { value: o.dataset.value } }));
  };
  window.bvLangPicker = (el, { label = "Language", value, options = [] } = {}) => {
    el.replaceChildren(); el.classList.add("bv-lang"); el.setAttribute("data-bv-lang", ""); el.dataset.label = label;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "bv-lang__btn"; btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
    const list = document.createElement("ul"); list.className = "bv-lang__list"; list.setAttribute("role", "listbox"); list.setAttribute("aria-label", label); list.popover = "manual";
    for (const o of options) {
      const li = document.createElement("li"); li.setAttribute("role", "option"); li.tabIndex = -1; li.dataset.value = o.value;
      li.setAttribute("aria-selected", String(o.value === (value ?? options[0]?.value)));
      const n = document.createElement("span"); n.className = "bv-lang__label"; n.textContent = o.label;
      li.append(flagEl(o.flag || o.value), n); list.append(li);
    }
    el.append(btn, list); langSync(el);
  };
  const autoLang = () => { for (const el of document.querySelectorAll("[data-bv-lang][data-options]:empty")) { try { window.bvLangPicker(el, { label: el.dataset.label || "Language", value: el.dataset.value, options: JSON.parse(el.dataset.options) }); } catch {} } };
  document.addEventListener("DOMContentLoaded", autoLang);
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-bv-lang]");
    for (const o of document.querySelectorAll("[data-bv-lang]")) if (o !== el && o.querySelector(".bv-lang__list").matches(":popover-open")) langShow(o, false);
    if (!el) return;
    if (e.target.closest(".bv-lang__btn")) { const list = el.querySelector(".bv-lang__list"); langShow(el, !list.matches(":popover-open")); if (list.matches(":popover-open")) langFocus(el, Math.max(0, langOpts(el).findIndex((x) => x.getAttribute("aria-selected") === "true"))); return; }
    const opt = e.target.closest('[role="option"]');
    if (opt) langPick(el, opt);
  });
  document.addEventListener("keydown", (e) => {
    const el = e.target.closest?.("[data-bv-lang]"); if (!el) return;
    const opts = langOpts(el); const i = opts.indexOf(e.target);
    if (e.target.closest(".bv-lang__btn")) {
      if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); langShow(el, true); const s = opts.findIndex((x) => x.getAttribute("aria-selected") === "true"); langFocus(el, e.key === "ArrowUp" ? opts.length - 1 : Math.max(0, s)); }
      return;
    }
    if (i < 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); langFocus(el, i + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); langFocus(el, i - 1); }
    else if (e.key === "Home") { e.preventDefault(); langFocus(el, 0); }
    else if (e.key === "End") { e.preventDefault(); langFocus(el, -1); }
    else if (e.key === "Enter" || e.key === " ") { if (!e.target.matches("a")) e.preventDefault(); langPick(el, e.target); }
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
    const btn = e.target.closest?.("[data-bv-more]");
    if (btn) { const nav = moreNav(btn); setMore(nav, !nav.hasAttribute("data-open")); return; }
    for (const nav of document.querySelectorAll(".bv-app__nav[data-open]")) if (e.target === nav || e.target.closest?.(".bv-app__nav-more a, .bv-app__nav-more button") || !nav.contains(e.target)) setMore(nav, false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") for (const nav of document.querySelectorAll(".bv-app__nav[data-open]")) { setMore(nav, false); nav.querySelector("[data-bv-more]")?.focus(); } });
  matchMedia("(min-width: 768px)").addEventListener("change", (e) => { if (e.matches) for (const nav of document.querySelectorAll(".bv-app__nav[data-open]")) setMore(nav, false); });

  // App shell sidebar -> icon rail (desktop): <button class="bv-app__collapse" data-bv-nav-toggle aria-label="Collapse menu"> flips
  // html[data-bv-nav="rail"] (remembered in localStorage "bv-nav"; set before first paint, so no flash).
  const NAV = "bv-nav";
  const navSet = (rail) => {
    if (rail) root.setAttribute("data-bv-nav", "rail"); else root.removeAttribute("data-bv-nav");
    for (const b of document.querySelectorAll("[data-bv-nav-toggle]")) b.setAttribute("aria-expanded", String(!rail));
  };
  const navGet = () => { try { return localStorage.getItem(NAV) === "rail"; } catch { return false; } };
  navSet(navGet());
  document.addEventListener("DOMContentLoaded", () => navSet(navGet()));
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("[data-bv-nav-toggle]")) return;
    const rail = !root.hasAttribute("data-bv-nav");
    try { rail ? localStorage.setItem(NAV, "rail") : localStorage.removeItem(NAV); } catch {}
    navSet(rail);
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(".bv-group[data-bv-toggle] > button, .bv-group[data-bv-single] > button");
    if (b && !b.disabled) {
      if (b.parentElement.hasAttribute("data-bv-single")) for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b));
      else b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    }
    const box = e.target.closest?.(".bv-close")?.closest(".bv-banner, .bv-alert, .bv-toast");
    if (box?.matches(".bv-toast, .bv-banner--float")) dismissToast(box);
    else if (box) box.hidden = true;
  });

  // ---- dialogs + sheets: backdrop click closes; invoker-command fallback ----
  // The press must start AND end on the backdrop, so a text selection dragged out of the dialog never closes it.
  const outside = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let downOnBackdrop = null;
  document.addEventListener("pointerdown", (e) => { downOnBackdrop = e.target instanceof HTMLDialogElement && outside(e.target, e) ? e.target : null; });
  document.addEventListener("click", (e) => {
    const d = e.target;
    if (!(d instanceof HTMLDialogElement) || !d.open || d !== downOnBackdrop || !d.matches(".bv-dialog, .bv-sheet") || d.getAttribute("closedby") === "none" || !outside(d, e)) return;
    d.close();
  });
  if (!("commandForElement" in HTMLButtonElement.prototype)) document.addEventListener("click", (e) => {
    const b = e.target.closest?.("button[commandfor]"); const t = b && document.getElementById(b.getAttribute("commandfor"));
    if (!(t instanceof HTMLDialogElement)) return;
    const c = b.getAttribute("command");
    if (c === "show-modal" && !t.open) t.showModal(); else if ((c === "close" || c === "request-close") && t.open) t.close(b.value);
  });

  // ---- tooltips: [data-bv-tip] is CSS; on hover/focus shift it sideways (--bv-tip-x) so it stays inside the viewport ----
  const tipClamp = (e) => {
    const el = e.target.closest?.("[data-bv-tip]"); if (!el) return;
    const w = Number.parseFloat(getComputedStyle(el, "::after").width); if (!w) return;
    const r = el.getBoundingClientRect(); const pad = 8; const left = r.left + r.width / 2 - w / 2;
    el.style.setProperty("--bv-tip-x", `${Math.round(Math.max(pad - left, Math.min(0, innerWidth - pad - (left + w))))}px`);
  };
  document.addEventListener("pointerover", tipClamp); document.addEventListener("focusin", tipClamp);

  // ---- popover menus: position under the invoker, keyboard, close on pick ----
  const menuItems = (m) => [...m.querySelectorAll(':scope > :is(button, a):not(:disabled, [aria-disabled="true"])')];
  document.addEventListener("toggle", (e) => {
    const m = e.target; if (!m.matches?.(".bv-menu[popover]")) return;
    if (e.newState === "open") { place(m); menuItems(m)[0]?.focus(); }
  }, true);
  document.addEventListener("keydown", (e) => {
    const m = e.target.closest?.(".bv-menu[popover]"); if (!m) return;
    const it = menuItems(m); const i = it.indexOf(e.target);
    const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: it.length - 1 }[e.key];
    if (n === undefined || !it.length) return;
    e.preventDefault(); it[(n + it.length) % it.length].focus();
  });
  document.addEventListener("click", (e) => {
    const item = e.target.closest?.(".bv-menu[popover] > :is(button, a)");
    if (item && !item.disabled && !item.hasAttribute("data-bv-keep")) item.parentElement.hidePopover();
  });

  // ---- stepper ----
  const stepSync = (wrap) => {
    const i = wrap.querySelector("input"); if (!i) return;
    for (const b of wrap.querySelectorAll("[data-bv-step]")) {
      const up = Number(b.dataset.bvStep) > 0; const v = Number(i.value);
      b.disabled = i.disabled || (up ? i.max !== "" && v >= Number(i.max) : i.min !== "" && v <= Number(i.min));
    }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(".bv-stepper [data-bv-step]"); if (!b) return;
    const wrap = b.closest(".bv-stepper"); const i = wrap.querySelector("input");
    if (Number(b.dataset.bvStep) > 0) i.stepUp(); else i.stepDown();
    i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
  });
  document.addEventListener("input", (e) => { const w = e.target.closest?.(".bv-stepper"); if (w) stepSync(w); });
  document.addEventListener("DOMContentLoaded", () => document.querySelectorAll(".bv-stepper").forEach(stepSync));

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
  };
  document.addEventListener("input", (e) => { const c = e.target.closest?.(".bv-combo"); if (c && e.target.matches('[role="combobox"]')) comboFilter(c); });
  document.addEventListener("keydown", (e) => {
    const c = e.target.closest?.(".bv-combo"); if (!c || !e.target.matches('[role="combobox"]')) return;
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
    const o = e.target.closest?.('.bv-combo [role="option"]');
    if (o) { e.preventDefault(); comboPick(o.closest(".bv-combo"), o); return; }
    for (const c of document.querySelectorAll(".bv-combo")) if (!c.contains(e.target)) comboOpen(c, false);
  });
  document.addEventListener("focusout", (e) => { const c = e.target.closest?.(".bv-combo"); if (c && !c.contains(e.relatedTarget)) comboOpen(c, false); });
  document.addEventListener("click", (e) => { const c = e.target.closest?.(".bv-combo"); if (c && e.target.matches('[role="combobox"]') && comboParts(c).list.hidden) comboFilter(c); });

  // ---- carousel dots ----
  const carousel = (c) => {
    const track = c.querySelector(".bv-carousel__track"); if (!track || c.querySelector(".bv-carousel__dots")) return;
    track.tabIndex = 0; // a scroll container must be reachable by keyboard (arrow keys scroll it)
    const slides = [...track.children]; if (slides.length < 2) return;
    const dots = document.createElement("div"); dots.className = "bv-carousel__dots";
    const mark = (k) => [...dots.children].forEach((b, n) => b.setAttribute("aria-current", String(n === k)));
    slides.forEach((sl, n) => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `${c.dataset.labelSlide || "Slide"} ${n + 1}`);
      b.onclick = () => { track.scrollTo({ left: sl.offsetLeft - slides[0].offsetLeft }); mark(n); setTimeout(() => { lock = false; }, 600); lock = true; };
      dots.append(b);
    });
    c.append(dots);
    // current = the slide nearest the start edge; the last one once scrolled to the end (several may be visible)
    let lock = false;
    const sync = () => {
      if (lock) return;
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      const x = track.scrollLeft + slides[0].offsetLeft;
      mark(end ? slides.length - 1 : slides.reduce((best, sl, n) => (Math.abs(sl.offsetLeft - x) < Math.abs(slides[best].offsetLeft - x) ? n : best), 0));
    };
    track.addEventListener("scroll", sync, { passive: true }); sync();
  };
  // ---- chat: start at the newest message, stay pinned while at the bottom ----
  const chat = (l) => {
    l.scrollTop = l.scrollHeight;
    let pinned = true;
    l.addEventListener("scroll", () => { pinned = l.scrollHeight - l.scrollTop - l.clientHeight < 40; }, { passive: true });
    new MutationObserver(() => { if (pinned) l.scrollTop = l.scrollHeight; }).observe(l, { childList: true, subtree: true });
  };
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".bv-carousel[data-bv-carousel]").forEach(carousel);
    document.querySelectorAll(".bv-chat__list").forEach(chat);
  });

  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function dismissToast(t) {
    if (t.dataset.leaving) return;
    t.dataset.leaving = "1";
    setTimeout(() => t.remove(), reduce() ? 0 : 220);
  }
  const ICONS = { info: "M12 11v6M12 7.5v.1", success: "M5 12.5l5 5L19.5 7", warning: "M12 8v5M12 16.5v.1", danger: "M7 7l10 10M17 7L7 17" };
  window.bvToast = (message, { title = "", type = "info", timeout = 4000 } = {}) => {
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
    t.append(ico, body, x); box.append(t);
    if (timeout) setTimeout(() => dismissToast(t), timeout);
    return t;
  };
  const bannerTop = () => { const h = document.querySelector(".bv-header, .bv-app__top"); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; };
  const placeBanners = () => { const b = document.querySelector(".bv-banners"); if (b) b.style.top = `${bannerTop()}px`; };
  addEventListener("scroll", placeBanners, { passive: true });
  addEventListener("resize", placeBanners);
  window.bvBanner = (message, { title = "", type = "info", timeout = 0 } = {}) => {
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
    if (timeout) setTimeout(() => dismissToast(t), timeout);
    return t;
  };
})();
