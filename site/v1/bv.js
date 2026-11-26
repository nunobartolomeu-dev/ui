/* Bona Vulpes UI: theme toggle, range fill (--val), toggle groups, dismissible banners/alerts, toasts. Load in <head> to avoid a flash.
   Theme: [data-bv-theme-toggle] cycles system -> light -> dark.
   Toggle group: .bv-group[data-bv-toggle] (each button flips aria-pressed) or [data-bv-single] (one pressed at a time).
   Dismiss: a .bv-close inside .bv-banner/.bv-alert/.bv-toast hides it (sets hidden; toasts are removed).
   Banner: bvBanner("Saved", { type, timeout: 0 }) slides a full-width bar down from under the .bv-header (top of the screen if none).
   App shell: [data-bv-more] button opens the phone "More" sheet (see README, Responsive).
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
