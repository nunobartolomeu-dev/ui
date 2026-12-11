// Theme builder: controls -> CSS custom properties on <html> (live) and the same declarations as a copyable :root block.
// One list of declarations (declarations()) feeds both, so what you see is exactly what the pasted block reproduces.
// Defaults are read from the kit's own tokens at load, so nothing here repeats a value from src/tokens.css.
(() => {
  const init = () => {
  const root = document.documentElement;
  const $ = (sel) => document.querySelector(sel);
  const probe = document.body.appendChild(document.createElement("span"));
  probe.className = "tb-probe";

  const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0");
  const resolve = (cssColor) => { // any plain colour (var() allowed) -> "#rrggbb"
    probe.style.color = "";
    probe.style.color = cssColor;
    const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
    return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  };
  const luminance = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const num = (n) => String(+n.toFixed(2));
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  // The computed value of a light-dark() token is already the current scheme's side, so read the authored text from the stylesheet
  // (the build turns light-dark() into var(--lightningcss-light, day) var(--lightningcss-dark, night)); the last plain :root rule wins.
  const authored = (name) => {
    let found = "";
    const walk = (rules) => { for (const r of rules) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText === ":root") { const v = r.style.getPropertyValue(name).trim(); if (v) found = v; } } };
    for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch { /* cross-origin sheet */ } }
    return found;
  };
  const pair = (name) => {
    const text = authored(name);
    const m = text.match(/^light-dark\((.+?),\s*([^,]+)\)$/) || text.match(/--lightningcss-light,\s*([^)]+)\)\s*var\(--lightningcss-dark,\s*([^)]+)\)/);
    return m ? { light: resolve(m[1]), dark: resolve(m[2]) } : { light: resolve(`var(${name})`), dark: resolve(`var(${name})`) }; // a theme colour is light-dark(day, night) or one plain value
  };
  const firstNumber = (s) => Number.parseFloat(s.match(/[\d.]+/)[0]);

  const COLOR_TOKENS = ["bg", "panel", "ink", "muted", "line"];
  const FONTS = { // option value -> font stack (null = leave the kit's own)
    kit: null,
    system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  };

  // the kit's defaults, read once before anything is overridden
  const DEFAULT = {
    accent: resolve("var(--bv-accent)"),
    onAccent: resolve("var(--bv-on-accent)"),
    radius: firstNumber(token("--bv-radius-base")),
    border: firstNumber(token("--bv-border-width")),
    shadow: firstNumber(token("--bv-shadow-offset")),
    scale: firstNumber(token("--bv-scale")),
  };
  for (const t of COLOR_TOKENS) DEFAULT[t] = pair(`--bv-${t}`);
  const SOFT = firstNumber(token("--bv-border-width-soft")) / DEFAULT.border; // the passive outline keeps its ratio to the chunky one

  const controls = {
    accent: $("#c-accent"),
    colors: [...document.querySelectorAll("input[data-scheme]")],
    display: $("#c-display"), body: $("#c-body"),
    radius: $("#c-radius"), border: $("#c-border"), shadow: $("#c-shadow"), scale: $("#c-scale"),
  };

  const state = () => ({
    accent: controls.accent.value,
    colors: Object.fromEntries(COLOR_TOKENS.map((t) => [t, Object.fromEntries(["light", "dark"].map((s) => [s, controls.colors.find((c) => c.dataset.token === t && c.dataset.scheme === s).value]))])),
    display: controls.display.value, body: controls.body.value,
    radius: +controls.radius.value, border: +controls.border.value, shadow: +controls.shadow.value, scale: +controls.scale.value,
  });

  // [property, value] pairs that differ from the kit
  function declarations(s) {
    const out = [];
    if (s.accent !== DEFAULT.accent) {
      out.push(["--bv-accent", s.accent]);
      const onAccent = contrast(s.accent, DEFAULT.onAccent) >= contrast(s.accent, "#ffffff") ? DEFAULT.onAccent : "#ffffff"; // whichever reads better on it
      out.push(["--bv-on-accent", onAccent]);
    }
    for (const t of COLOR_TOKENS) if (s.colors[t].light !== DEFAULT[t].light || s.colors[t].dark !== DEFAULT[t].dark) out.push([`--bv-${t}`, `light-dark(${s.colors[t].light}, ${s.colors[t].dark})`]);
    if (s.display !== "kit") out.push(["--bv-font-display", FONTS[s.display]]);
    if (s.body !== "kit") out.push(["--bv-font-body", FONTS[s.body]]);
    if (s.radius !== DEFAULT.radius) out.push(["--bv-radius-base", `${num(s.radius)}rem`]);
    if (s.border !== DEFAULT.border) out.push(["--bv-border-width", `calc(${num(s.border)} * var(--bv-u))`], ["--bv-border-width-soft", `calc(${num(s.border * SOFT)} * var(--bv-u))`]);
    if (s.shadow !== DEFAULT.shadow) out.push(["--bv-shadow-offset", `calc(${num(s.shadow)} * var(--bv-u))`]);
    if (s.scale !== DEFAULT.scale) out.push(["--bv-scale", num(s.scale)]);
    return out;
  }

  const OWNED = new Set(["--bv-accent", "--bv-on-accent", ...COLOR_TOKENS.map((t) => `--bv-${t}`), "--bv-font-display", "--bv-font-body", "--bv-radius-base", "--bv-border-width", "--bv-border-width-soft", "--bv-shadow-offset", "--bv-scale"]);
  const blockText = (decls) => (decls.length ? `:root {\n${decls.map(([p, v]) => `  ${p}: ${v};`).join("\n")}\n}` : ":root {\n  /* the kit's own look: nothing to override */\n}");

  function render() {
    const s = state();
    const decls = declarations(s);
    for (const p of OWNED) root.style.removeProperty(p);
    for (const [p, v] of decls) root.style.setProperty(p, v);
    $("#out").textContent = blockText(decls);
    $("#o-radius").textContent = `${num(s.radius)} rem`;
    $("#o-border").textContent = `${num(s.border)} px`;
    $("#o-shadow").textContent = `${num(s.shadow)} px`;
    $("#o-scale").textContent = `${Math.round(s.scale * 100)}%`;
    const on = decls.find(([p]) => p === "--bv-on-accent")?.[1] ?? DEFAULT.onAccent;
    $("#contrast-note").textContent = `Text on the accent: ${on === "#ffffff" ? "white" : "dark"}, contrast ${contrast(s.accent, on).toFixed(1)}:1 (AA needs 4.5).`;
  }

  function setControls() { // everything back to the kit
    controls.accent.value = DEFAULT.accent;
    for (const c of controls.colors) c.value = DEFAULT[c.dataset.token][c.dataset.scheme];
    controls.display.value = "kit"; controls.body.value = "kit";
    for (const k of ["radius", "border", "shadow", "scale"]) controls[k].value = DEFAULT[k];
  }

  $("#controls").addEventListener("input", render);
  $("#controls").addEventListener("change", render);
  $("#reset").addEventListener("click", () => { setControls(); render(); });
  $("#copy").addEventListener("click", async () => {
    const text = $("#out").textContent;
    try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents($("#out")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
    window.bvToast?.("Paste it into your app's CSS after bv.css.", { title: "Copied", type: "success" });
  });
  setControls();
  render();
  };
  // the kit's stylesheet must be applied before its tokens are read
  if (document.readyState === "complete") init(); else addEventListener("load", init);
})();
