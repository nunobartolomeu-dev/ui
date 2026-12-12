// Demo for theming.html: the presets are plain CSS an app would paste after bv.css; the snippet shown is the exact CSS applied.
const PRESETS = {
  "": "/* Bona Vulpes: the defaults, nothing to override */",
  olive: `--bv-accent: #7f9d3f;
--bv-on-accent: #141a08;
--bv-bg: light-dark(#f3f0df, #151713);
--bv-panel: light-dark(#fbf9ee, #23251e);
--bv-ink: light-dark(#262a1b, #ecefe2);
--bv-muted: light-dark(#575c47, #a5aa96);
--bv-line: light-dark(#262a1b, #000);
--bv-font-display: Georgia, "Times New Roman", serif;
--bv-font-body: "Trebuchet MS", "Gill Sans", sans-serif;
--bv-radius-base: 1.1rem;
--bv-shadow-offset: 2px;`,
  mono: `--bv-accent: light-dark(#2f6fed, #6b9bff);
--bv-on-accent: light-dark(#fff, #0b1020);
--bv-bg: light-dark(#f6f7f9, #0f1012);
--bv-panel: light-dark(#fff, #17181b);
--bv-ink: light-dark(#111418, #e8eaee);
--bv-muted: light-dark(#5a6270, #9aa1ad);
--bv-line: light-dark(#8a93a1, #3a3d44);
--bv-font-display: Inter, system-ui, sans-serif;
--bv-font-body: Inter, system-ui, sans-serif;
--bv-border-width: 1px;
--bv-border-width-soft: 1px;
--bv-shadow-offset: 0px;
--bv-radius-base: .375rem;`,
};
const presetStyle = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, presetStyle]; // adopted, not a <style> element (strict-CSP safe)
presetStyle.replaceSync( Object.entries(PRESETS).filter(([k]) => k).map(([k, v]) => `:root[data-preset="${k}"] {\n${v}\n}`).join("\n"));
document.getElementById("presets").addEventListener("click", (e) => {
  const b = e.target.closest("[data-preset]"); if (!b) return;
  const k = b.dataset.preset; document.documentElement.dataset.preset = k;
  document.getElementById("preset-code").textContent = k ? `:root {\n  ${PRESETS[k].split("\n").join("\n  ")}\n}` : PRESETS[k];
});
document.getElementById("preset-code").textContent = PRESETS[""];
