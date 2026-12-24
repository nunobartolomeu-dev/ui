// The home page's story: one shopping list shown in every step, looks and colours, day and night, bigger text. Without this file the page is the same steps, stacked.
// Loaded in the head after the stylesheets: the class is there before the first paint, and bv.css is there to read when the rest runs.
document.documentElement.classList.add("js");
document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const all = (sel, from = document) => [...from.querySelectorAll(sel)];
  const id = (name) => document.getElementById(name);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- the list: every copy shows the same items; one hidden status line speaks, so a screen reader hears each change once ----
  const live = document.createElement("p");
  live.className = "bv-sr-only"; live.setAttribute("role", "status");
  document.body.append(live);
  const apps = all(".home-app");
  let items = [["Bread", true], ["Milk", false], ["Apples", false]];
  const left = () => { const n = items.filter((i) => !i[1]).length; return n ? `${n} ${n === 1 ? "thing" : "things"} left to buy.` : "All done. Time to go home."; };
  const message = (app, text, good = true) => {
    const m = app.querySelector("[data-home-msg]"); if (!m) return;
    m.textContent = text;
    m.parentElement.classList.toggle("bv-alert--success", good); m.parentElement.classList.toggle("bv-alert--warning", !good);
    m.parentElement.querySelector("use").setAttribute("href", good ? "#i-check" : "#i-info");
  };
  const row = (item, ul) => {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const box = document.createElement("input");
    const name = document.createElement("span");
    label.className = "bv-list__item"; box.type = "checkbox"; box.checked = item[1]; name.className = "bv-list__main"; name.textContent = item[0];
    box.addEventListener("change", () => { item[1] = box.checked; draw(box.checked ? `${item[0]}: in the basket. ${left()}` : `${item[0]}: back on the list.`, ul); });
    label.append(box, name); li.append(label);
    return li;
  };
  // `keep` = the copy the visitor is using: it is right already, and drawing it again would lose the keyboard's place.
  const draw = (text, keep) => {
    for (const ul of all("[data-home-list]")) if (ul !== keep) ul.replaceChildren(...items.map((i) => row(i, ul)));
    for (const a of apps) message(a, text);
    live.textContent = text;
  };
  const note = (app, text) => { const p = app.parentElement.querySelector("[data-home-note]"); if (p) p.textContent = text; };
  const add = (app) => {
    const field = app.querySelector(".bv-input");
    if (!field) { note(app, "It works, but there is nothing to add yet."); live.textContent = "It works, but there is nothing to add yet."; return; }
    const name = field.value.trim();
    if (!name) { note(app, "Type something first."); message(app, "Type something first.", false); live.textContent = "Type something first."; field.focus(); return; }
    items = [[name, false], ...items];
    draw(`${name}: added. ${left()}`);
    for (const ul of all("[data-home-list]")) ul.scrollTop = 0;
    for (const f of all(".home-app .bv-input")) f.value = "";
    note(app, `“${name}” is waiting for its list. Keep going.`);
  };
  for (const app of apps) {
    app.querySelector("[data-home-add]").addEventListener("click", () => add(app));
    const field = app.querySelector(".bv-input");
    field?.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) add(app); });
    field?.addEventListener("focus", () => field.select());
  }
  draw(left()); live.textContent = "";

  // ---- the rule ----
  let presses = 0;
  id("pressme").addEventListener("click", () => { id("pressed").textContent = ++presses === 1 ? "You felt that. That is the rule." : "Still works."; });
  for (const li of all("[data-home-tint]")) li.style.setProperty("--home-tint", li.dataset.homeTint);

  // ---- day and night side by side: bv.css works its colours out once, on the page root; each screen gets those tokens again and so follows its own light ----
  const screens = all("[data-home-screen], [data-home-light]"); // the two devices, and the rule's example, which stays light
  const tokens = (rules) => [...rules].flatMap((r) => (r.selectorText === ":root" ? [...r.style].filter((p) => p.startsWith("--bv-") && r.style.getPropertyValue(p).includes("var(")).map((p) => [p, r.style.getPropertyValue(p)]) : r.cssRules && !r.selectorText && !r.media ? tokens(r.cssRules) : []));
  const sheet = [...document.styleSheets].find((s) => /\/v1\/bv\.css/.test(s.href || ""));
  const own = sheet ? tokens(sheet.cssRules) : [];
  for (const s of screens) for (const [p, v] of own) s.style.setProperty(p, v);
  id("home-swap").addEventListener("click", () => { for (const s of all("[data-home-screen]")) { s.classList.toggle("home-day"); s.classList.toggle("home-night"); } });

  // ---- looks and colours: tokens on the page root (and on the two screens), as an app would set them ----
  const both = (day, night) => `var(--lightningcss-light, ${day}) var(--lightningcss-dark, ${night})`; // how bv.css itself writes light-dark()
  const LOOKS = {
    todo: { set: {}, code: ":root { --bv-accent: #ffa649; }" },
    sumo: {
      set: { "--bv-accent": "#c8102e", "--bv-on-accent": "#fff", "--bv-font-body": '"Zen Maru Home", ui-rounded, system-ui, sans-serif' },
      code: ':root { --bv-accent: #c8102e;\n  --bv-on-accent: #fff;\n  --bv-font-body: "Zen Maru Gothic"; }',
    },
    receitas: {
      set: { "--bv-accent": both("#636b2f", "#d1a649"), "--bv-on-accent": both("#faf8f2", "#14150f"), "--bv-bg": both("#faf8f2", "#0e0f0b"), "--bv-panel": both("#fff", "#181a13"), "--bv-font-display": '"Playfair Home", Georgia, serif' },
      code: ':root { --bv-accent: #636b2f;\n  --bv-on-accent: #faf8f2;\n  --bv-font-display: "Playfair Display"; }',
    },
  };
  const DRESS = ["--bv-accent", "--bv-on-accent", "--bv-bg", "--bv-panel", "--bv-font-body", "--bv-font-display"];
  const dress = (set) => {
    for (const p of DRESS) {
      if (set[p]) root.style.setProperty(p, set[p]); else root.style.removeProperty(p);
      const kit = own.find(([k]) => k === p)?.[1];
      for (const s of screens) if (set[p] ?? kit) s.style.setProperty(p, set[p] ?? kit); else s.style.removeProperty(p);
    }
  };
  // What was pressed stays where it is on the screen while letters and sizes change around it.
  const still = (el, change) => {
    const y = el.getBoundingClientRect().top;
    const fix = () => scrollBy({ top: el.getBoundingClientRect().top - y, behavior: "instant" });
    change(); fix(); document.fonts.ready.then(fix);
  };
  const press = (buttons, on) => { for (const b of buttons) b.setAttribute("aria-pressed", String(b === on)); };
  const looks = all("[data-home-look]");
  const swatches = all("#home-own [data-color]");
  const any = id("home-any");
  const line = id("home-line");
  for (const b of looks) b.addEventListener("click", () => still(b, () => {
    const look = LOOKS[b.dataset.homeLook];
    dress(look.set); line.textContent = look.code; press(looks, b); press(swatches);
  }));
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const paint = (hex, b) => {
    const dark = light(hex) < 0.2; // the text on it: white on a dark colour, the kit's own ink on a light one
    dress({ "--bv-accent": hex, ...(dark && { "--bv-on-accent": "#fff" }) });
    line.textContent = `:root { --bv-accent: ${hex};${dark ? "\n  --bv-on-accent: #fff;" : ""} }`;
    press(looks); press(swatches, b);
  };
  for (const b of swatches) b.addEventListener("click", () => still(b, () => { paint(b.dataset.color, b); any.value = b.dataset.color; }));
  any.addEventListener("input", () => still(any, () => paint(any.value)));

  // ---- the theme button goes system, light, dark; on a light device the step to light would change nothing, so it is skipped here ----
  document.querySelector("[data-bv-theme-toggle]").addEventListener("click", () => {
    if (window.bvTheme.get() === "system" && matchMedia("(prefers-color-scheme: light)").matches) window.bvTheme.set("light"); // the kit's own listener, on the document, then takes the next step
  });

  // ---- bigger text ----
  const big = id("home-big");
  big.addEventListener("click", () => still(big, () => {
    const on = big.getAttribute("aria-pressed") !== "true";
    big.setAttribute("aria-pressed", String(on)); root.toggleAttribute("data-home-big", on);
    if (on) root.style.setProperty("--bv-scale", "1.25"); else root.style.removeProperty("--bv-scale");
  }));

  // ---- the new part pops into its place when its step comes into view (its place is kept, so nothing moves) ----
  if (calm || !("IntersectionObserver" in window)) return;
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { for (const x of all(".home-wait", e.target)) x.classList.remove("home-wait"); seen.unobserve(e.target); }
  }, { rootMargin: "0px 0px -35% 0px" });
  for (const s of all(".home-part")) { for (const x of all(".home-new", s)) x.classList.add("home-wait"); seen.observe(s); }
});
