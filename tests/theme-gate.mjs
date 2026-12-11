// Theme builder gate (gate.mjs mode "theme"): drive site/theme.html, take the :root block it prints, apply that block to a fresh
// copy of the page (no builder state) and require every preview element to compute to the same styles as in the live preview.
const PROPS = ["color", "backgroundColor", "borderTopColor", "borderTopWidth", "borderTopLeftRadius", "boxShadow", "fontFamily", "fontSize", "paddingTop", "paddingInlineStart", "minHeight", "outlineColor"];

const snapshot = (page) => page.evaluate((props) => {
  const rows = [];
  for (const el of [document.body, ...document.querySelectorAll("#preview, #preview *")]) {
    const c = getComputedStyle(el);
    rows.push(`${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className}|${props.map((p) => c[p]).join("|")}`);
  }
  return rows;
}, PROPS);

const SETTINGS = { // what a person would do in the builder
  light: { accent: "#3b6fd4", bg: ["#eef2ff", "#101428"], panel: ["#ffffff", "#1b2038"], radius: "0.2", border: "1", shadow: "6", scale: "1.2", display: "serif", body: "mono" },
  dark: { accent: "#7f9d3f", bg: ["#f3f0df", "#151713"], panel: ["#fbf9ee", "#23251e"], radius: "1.2", border: "3", shadow: "0", scale: "0.9", display: "system", body: "serif" },
};

export async function themeGate({ open, check, SCHEMES }) {
  for (const scheme of SCHEMES) {
    const s = SETTINGS[scheme];
    const { ctx, page } = await open(scheme, "theme.html");
    const base = await snapshot(page);
    const out = () => page.locator("#out").textContent();
    check((await out()).includes("nothing to override"), `theme ${scheme}: untouched builder prints no overrides`);

    // each column shows its own scheme: the swatch of the current scheme equals the page background, the other one differs
    const toHex = (rgb) => `#${rgb.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
    const pageBg = toHex(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
    const other = scheme === "light" ? "dark" : "light";
    const bgSwatch = (which) => page.locator(`input[data-token="bg"][data-scheme="${which}"]`).inputValue();
    check((await bgSwatch(scheme)) === pageBg && (await bgSwatch(other)) !== pageBg, `theme ${scheme}: Light and Dark swatches show their own scheme's page background (${scheme} ${await bgSwatch(scheme)}, ${other} ${await bgSwatch(other)}, page ${pageBg})`);
    // editing only the Dark swatch changes only the dark side of the printed block
    const lightBg = await bgSwatch("light");
    await page.locator('input[data-token="bg"][data-scheme="dark"]').fill("#123456");
    check((await out()).includes(`--bv-bg: light-dark(${lightBg}, #123456);`), `theme ${scheme}: editing the Dark swatch changes only the dark side`);
    await page.locator("#reset").click();

    await page.locator("#c-accent").fill(s.accent);
    for (const [i, which] of ["light", "dark"].entries()) {
      await page.locator(`input[data-token="bg"][data-scheme="${which}"]`).fill(s.bg[i]);
      await page.locator(`input[data-token="panel"][data-scheme="${which}"]`).fill(s.panel[i]);
    }
    for (const k of ["radius", "border", "shadow", "scale"]) await page.locator(`#c-${k}`).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, s[k]);
    await page.locator("#c-display").selectOption(s.display);
    await page.locator("#c-body").selectOption(s.body);
    const live = await snapshot(page);
    const block = await out();
    check(live.some((r, i) => r !== base[i]), `theme ${scheme}: the controls restyle the preview`);
    for (const p of ["--bv-accent", "--bv-on-accent", "--bv-bg", "--bv-panel", "--bv-font-display", "--bv-font-body", "--bv-radius-base", "--bv-border-width", "--bv-shadow-offset", "--bv-scale"]) {
      check(block.includes(`${p}:`), `theme ${scheme}: block sets ${p}`);
    }

    // a fresh page with the printed block pasted after bv.css, the way an app would, and no builder state
    const fresh = await open(scheme, "theme.html");
    await fresh.page.addStyleTag({ content: block });
    const pasted = await snapshot(fresh.page);
    const bad = live.map((r, i) => (r === pasted[i] ? null : `${r.split("|")[0]}: live ${r.split("|").slice(1).join(" ")} vs pasted ${(pasted[i] || "").split("|").slice(1).join(" ")}`)).filter(Boolean);
    check(live.length === pasted.length && bad.length === 0, `theme ${scheme}: pasted :root block computes like the live preview (${live.length} elements${bad.length ? `; first diff ${bad[0]}` : ""})`);
    await fresh.ctx.close();

    await page.locator("#reset").click();
    const reset = await snapshot(page);
    check(reset.every((r, i) => r === base[i]) && (await out()).includes("nothing to override"), `theme ${scheme}: reset returns to the kit's look`);
    await ctx.close();
  }
}
