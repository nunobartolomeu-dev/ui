/* Bona Vulpes UI: theme toggle only. system -> light -> dark. Load in <head> to avoid a flash. */
(() => {
  const KEY = "bv-theme", root = document.documentElement, order = ["system", "light", "dark"];
  const get = () => { try { return localStorage.getItem(KEY) || "system"; } catch { return "system"; } };
  const apply = (t) => {
    if (t === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
    document.querySelectorAll("[data-bv-theme-toggle]").forEach((b) => {
      b.dataset.bvTheme = t; b.setAttribute("aria-label", "Theme: " + t + " (click to change)");
    });
  };
  const set = (t) => { try { t === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, t); } catch {} apply(t); };
  apply(get());
  document.addEventListener("DOMContentLoaded", () => apply(get()));
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-bv-theme-toggle]")) set(order[(order.indexOf(get()) + 1) % 3]);
  });
  window.bvTheme = { get, set };
})();
