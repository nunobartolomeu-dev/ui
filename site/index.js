  // docs only: snippets are generated from the live demos, so they cannot drift.
  const dedent = (s) => { const L = s.replace(/^\n+|\s+$/g, "").split("\n"); const n = Math.min(...L.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length)); return L.map((l) => l.slice(n)).join("\n"); };
  for (const d of document.querySelectorAll(".doc-demo")) {
    const det = document.createElement("details");
    const sum = document.createElement("summary");
    const pre = document.createElement("pre");
    const c = document.createElement("code");
    sum.textContent = "Show code"; pre.className = "doc-code"; c.textContent = dedent(d.innerHTML); pre.append(c); const body = document.createElement("div"); body.className = "bv-disclosure__body"; body.append(pre); det.className = "bv-disclosure"; det.append(sum, body);
    d.after(det); d.parentElement.classList.add("doc-pair");
  }
  document.getElementById("swatches").innerHTML = [["bg", "Background"], ["panel", "Panel"], ["raised", "Raised"], ["sunken", "Sunken"], ["ink", "Ink"], ["muted", "Muted"], ["line", "Line"], ["link", "Link"], ["accent", "Accent"], ["success", "Success"], ["warning", "Warning"], ["danger", "Danger"], ["info", "Info"]]
    .map(([k, n]) => `<div class="doc-swatch"><i data-token="${k}"></i><span><b>${n}</b>--bv-${k}</span></div>`).join("");

  // Theming demo: the presets are plain CSS an app would paste after bv.css; the snippet shown is the exact CSS applied.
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
  bvLangPicker(document.getElementById("lang-demo"), { label: "Language", value: "pt", options: [{ value: "pt", label: "Português" }, { value: "en", label: "English", flag: "gb" }, { value: "es", label: "Español" }, { value: "ru", label: "Русский" }, { value: "fr", label: "Français" }, { value: "de", label: "Deutsch" }, { value: "it", label: "Italiano" }] });
  const cOut = document.getElementById("confirm-out"); let tries = 0;
  const say = (t) => { cOut.textContent = t; };
  document.getElementById("confirm-js").onclick = async () => say(`Answer: ${await bvConfirm("Delete this den? Everything inside goes away.", { title: "Delete den", confirm: "Delete", danger: true })}`);
  document.getElementById("confirm-reason").onclick = async () => say(`Answer: ${await bvConfirm("Why remove this fox?", { confirm: "Remove", danger: true, reason: "Reason" })}`);
  document.getElementById("confirm-run").onclick = async () => say(`Answer: ${await bvConfirm("Delete on the server?", { confirm: "Delete", danger: true, run: async () => { await new Promise((r) => setTimeout(r, 600)); if (!tries++) throw new Error("Server said no. Try again."); } })}`);
  document.getElementById("confirm-attr").addEventListener("click", () => say("Reset confirmed."));
  const TOASTS = { info: ["Update ready", "Reload to get the latest version."], success: ["Saved", "Fresh from the oven."], warning: ["Careful", "This cannot be undone."], danger: ["Failed", "The chicken coop is locked."] };
  document.getElementById("toast-undo").onclick = () => bvToast("Recipe deleted.", { type: "success", action: { label: "Undo", onClick: () => bvToast("Restored.", { type: "info" }) } });
  let keyed = 0;
  document.getElementById("toast-key").onclick = () => bvToast(`Saving... ${++keyed} change${keyed > 1 ? "s" : ""}`, { key: "saving" });
  for (const b of document.querySelectorAll("[data-toast]")) b.addEventListener("click", () => { const t = b.dataset.toast; bvToast(TOASTS[t][1], { title: TOASTS[t][0], type: t }); });
  const BANNERS = { info: ["New version.", "Reload to get the latest foxes."], success: ["Backup done.", "Everything is safe."], warning: ["Almost full.", "You have used 92% of your space."], danger: ["Offline.", "Changes will sync when you are back."] };
  for (const b of document.querySelectorAll("[data-banner]")) b.addEventListener("click", () => { const [t, m] = BANNERS[b.dataset.banner]; bvBanner(m, { title: t, type: b.dataset.banner, timeout: b.dataset.banner === "success" ? 4000 : 0 }); });
  document.getElementById("banners-reset").addEventListener("click", () => { for (const x of document.querySelectorAll("#banners .bv-banner")) x.hidden = false; });
