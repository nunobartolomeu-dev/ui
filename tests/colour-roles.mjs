// Colour roles (gate mode "contrast", per scheme and preset): what a theme token may and may not reach.
// Owner's rules (docs/decisions/0003-design-rules.md): focus, selection, list markers and slider fills are the accent, blue is information only;
// dark surfaces are neutral, dark outlines and hard shadows black.
// Each part is looked at three times: as it is, with another accent (it must change) and with another info colour (it must not).
// Selected parts, markers and fills are compared in a picture, because computed styles show neither the slider track nor a marker;
// a focus ring is read from the computed styles, because only one part can have the focus at a time.
const FOCUS = {
  button: '<button class="bv-btn" type="button">Aa</button>',
  link: '<a href="#x">Aa</a>',
  input: '<input class="bv-input" aria-label="x">',
  checkbox: '<input type="checkbox" aria-label="x">',
  tab: '<button class="bv-tab" type="button" role="tab" aria-selected="false">Aa</button>',
  slider: '<input type="range" value="0" aria-label="x">',
};
const ACCENT = {
  "list bullet": "<ul><li>Aa</li></ul>",
  "list number": "<ol><li>Aa</li></ol>",
  "slider fill": '<input type="range" value="60" aria-label="x">',
  "selected tab": '<div class="bv-tabs" role="tablist"><button class="bv-tab" type="button" role="tab" aria-selected="true">Aa</button></div>',
  "pressed button": '<button class="bv-btn" type="button" aria-pressed="true">Aa</button>',
  "pressed chip": '<button class="bv-chip" type="button" aria-pressed="true">Aa</button>',
  "chosen segment": '<div class="bv-seg" role="radiogroup"><button type="button" role="radio" aria-checked="true">Aa</button></div>',
  "checked checkbox": '<input type="checkbox" checked aria-label="x">',
  "checked radio": '<input type="radio" checked aria-label="x">',
  "current page in the nav": '<a class="bv-app__nav-item" href="#x" aria-current="page">Aa</a>',
  "current list row": '<a class="bv-list__item" href="#x" aria-current="true">Aa</a>',
  "selected day": '<div class="bv-daystrip"><button class="bv-daystrip__day" type="button" aria-pressed="true">Aa</button></div>',
};
const SURFACES = ["bg", "panel", "raised", "sunken", "hover", "hover-strong", "disabled", "disabled-surface", "accent-soft", "warning-soft"];

// Demo presets that differ today, found when this check was written (2026-12-28). An app theme may set its own lines, so they are left as they are;
// remove a line here when the preset is changed.
const KNOWN = new Set(["olive disabled", "mono line", "mono shadow-color"]);

/** The token's colour as [r, g, b] in sRGB bytes. */
const rgb = (page, name) => page.evaluate((n) => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.color = `var(--bv-${n})`;
  const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
  c.fillStyle = getComputedStyle(probe).color; c.fillRect(0, 0, 1, 1); probe.remove();
  return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
}, name);

export async function colourRoles({ page, check, scheme, preset }) {
  const at = `roles ${scheme}/${preset || "default"}`;
  if (scheme === "dark") {
    for (const n of SURFACES.filter((t) => !KNOWN.has(`${preset} ${t}`))) { const c = await rgb(page, n); check(Math.max(...c) - Math.min(...c) <= (preset ? 8 : 6), `${at}: --bv-${n} is a neutral grey (${c})`); }
    for (const n of ["line", "shadow-color"].filter((t) => !KNOWN.has(`${preset} ${t}`))) { const c = await rgb(page, n); check(c.every((v) => v === 0), `${at}: --bv-${n} is black (${c})`); }
  }
  const parts = [...Object.entries(FOCUS).map(([n, h]) => [`focus ring of a ${n}`, h, true]), ...Object.entries(ACCENT).map(([n, h]) => [n, h, false])];
  await page.evaluate((ps) => {
    const box = document.createElement("div");
    box.id = "roles"; box.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--bv-panel);display:flex;flex-wrap:wrap;align-content:flex-start";
    box.innerHTML = ps.map(([, h]) => `<div style="padding:12px 12px 12px 32px">${h}</div>`).join("");
    document.body.append(box);
    document.head.append(Object.assign(document.createElement("style"), { textContent: "#roles, #roles * { transition: none !important; animation: none !important }" }));
  }, parts);
  /** One string per part: the ring's styles, or its piece of the picture. */
  const looks = async (token) => {
    await page.evaluate((t) => { const s = document.documentElement.style; s.removeProperty("--bv-accent"); s.removeProperty("--bv-info"); if (t) s.setProperty(t, "#c0f"); document.activeElement?.blur(); }, token);
    const png = (await page.screenshot()).toString("base64");
    return page.evaluate(async ([ps, src]) => {
      const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
      const c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const k = img.width / innerWidth;
      return ps.map(([, , focus], i) => {
        const cell = document.querySelectorAll("#roles > div")[i];
        if (focus) { const el = cell.firstElementChild; el.focus(); const s = getComputedStyle(el); return [el.matches(":focus-visible"), s.outlineStyle, s.outlineColor, s.boxShadow].join("|"); }
        const r = cell.getBoundingClientRect();
        if (r.bottom > innerHeight || r.right > innerWidth) return `outside the picture ${Math.random()}`; // never equal: fails instead of comparing nothing
        return c.getImageData(r.x * k, r.y * k, r.width * k, r.height * k).data.join();
      });
    }, [parts, png]);
  };
  const [base, accent, info] = [await looks(), await looks("--bv-accent"), await looks("--bv-info")];
  for (const [i, [name]] of parts.entries()) {
    check(base[i] !== accent[i], `${at}: ${name} follows the accent`);
    check(base[i] === info[i], `${at}: ${name} does not follow the info blue`);
  }
  const tab = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('#roles [role=tab][aria-selected="false"]')); return { style: c.borderTopStyle, width: Number.parseFloat(c.borderTopWidth), colour: c.borderTopColor }; });
  check(tab.style !== "none" && tab.width >= 1 && !/, 0\)$|\/ 0\)$/.test(tab.colour), `${at}: a tab that is not selected keeps an outline (${JSON.stringify(tab)})`);
}
