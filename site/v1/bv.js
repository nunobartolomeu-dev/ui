/* Bona Vulpes UI: theme toggle + range fill (--val). system -> light -> dark. Load in <head> to avoid a flash. */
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
})();
