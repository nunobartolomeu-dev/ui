// Behaviour checks for a button's own colours (--bv-btn-bg / --bv-btn-fg) and a button group inside a form field; run from tests/behaviour.mjs.
const STYLE = (el) => {
  const s = getComputedStyle(el);
  return { bg: s.backgroundColor, fg: s.color, transform: s.transform, shadow: s.boxShadow, outline: s.outlineStyle, border: s.borderTopStyle, height: el.getBoundingClientRect().height, radius: s.borderTopLeftRadius };
};
// computed colours come as rgb(...) or, out of color-mix, color(srgb ...)
const rgb = (c) => { const n = c.match(/-?[\d.]+(e-?\d+)?/g).map(Number); return c.startsWith("color(") ? n.slice(0, 3) : n.slice(0, 3).map((x) => x / 255); };
const lum = (c) => rgb(c).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const same = (a, b) => rgb(a).every((x, i) => Math.abs(x - rgb(b)[i]) < 0.01);

async function ownColours({ newPage, check }) {
  for (const scheme of ["light", "dark"]) {
    const { ctx, page } = await newPage("components/button.html");
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    const off = await page.locator("#own-colours button[disabled]").first().evaluate(STYLE);
    await page.evaluate(() => document.querySelector("main").insertAdjacentHTML("beforeend", '<style>.probe-half { --bv-btn-bg: var(--bv-chart-1-mark); }</style><div id="probe"><button class="bv-btn" id="plain">Plain</button><button class="bv-btn" id="off" disabled>Off</button><button class="bv-btn bv-btn--ghost" id="ghost0">g</button><button class="bv-btn bv-btn--quiet" id="quiet0">q</button><div class="doc-own--ink"><button class="bv-btn bv-btn--ghost" id="ghost1">g</button><button class="bv-btn bv-btn--quiet" id="quiet1">q</button></div><div class="doc-own--blue"><div class="bv-group"><button class="bv-btn" id="grouped">a</button><button class="bv-btn">b</button></div></div><button class="bv-btn probe-half" id="half">Half</button><button class="bv-btn bv-btn--primary doc-own--ink" id="self">Self</button></div>'));
    const get = (id) => page.locator(`#${id}`).evaluate(STYLE);
    const plain = await get("plain");
    const seen = [];
    for (const name of ["ink", "blue", "berry"]) {
      const row = page.locator(`#own-colours .doc-own--${name} button`);
      const [normal, pressed, disabled, busy] = [0, 1, 2, 3].map((i) => row.nth(i));
      const rest = await normal.evaluate(STYLE);
      seen.push(rest.bg);
      await normal.hover(); const hover = await normal.evaluate(STYLE);
      await page.mouse.down(); const down = await normal.evaluate(STYLE); await page.mouse.up();
      await page.mouse.move(0, 0);
      await normal.evaluate((el) => el.blur());
      await pressed.focus(); await page.keyboard.press("Shift+Tab"); // keyboard focus lands on the first of the row
      const focus = await normal.evaluate((el) => ({ on: el === document.activeElement, outline: getComputedStyle(el).outlineStyle }));
      const [p, d, b] = [await pressed.evaluate(STYLE), await disabled.evaluate(STYLE), await busy.evaluate(STYLE)];
      const ratios = [rest, hover, down, p].map((s) => ratio(s.bg, s.fg));
      check(!same(rest.bg, plain.bg) && ratios.every((r) => r >= 4.5), `own colours ${scheme} ${name}: own pair at rest, hover, down and toggled, contrast ${ratios.map((r) => r.toFixed(1)).join(" ")}`);
      check(hover.transform !== rest.transform && hover.shadow !== rest.shadow && down.transform !== hover.transform && same(hover.bg, rest.bg), `own colours ${scheme} ${name}: hover lifts and press sinks as on any button`);
      check(focus.on && focus.outline !== "none", `own colours ${scheme} ${name}: keyboard focus ring (${focus.outline})`);
      check(same(p.bg, rest.fg) && same(p.fg, rest.bg), `own colours ${scheme} ${name}: toggled on swaps the pair`);
      check(same(d.bg, off.bg) && same(d.fg, off.fg) && d.border === "dashed", `own colours ${scheme} ${name}: disabled is the kit's disabled look`);
      check(same(b.bg, rest.bg) && rest.height === plain.height && rest.radius === plain.radius, `own colours ${scheme} ${name}: busy keeps the fill; size and corners are the kit's`);
    }
    check(new Set(seen).size === 3, `own colours ${scheme}: three different buttons`);
    const [dis, half, self, g0, g1, q0, q1, grouped] = [await get("off"), await get("half"), await get("self"), await get("ghost0"), await get("ghost1"), await get("quiet0"), await get("quiet1"), await get("grouped")];
    check(same(half.bg, plain.bg) && same(half.fg, plain.fg) && !same(dis.bg, seen[0]), `own colours ${scheme}: one of the two alone = the normal button`);
    check(same(self.bg, seen[0]), `own colours ${scheme}: set on the button itself, wins over --primary`);
    check(g0.bg === g1.bg && g0.fg === g1.fg && q0.bg === q1.bg && q0.fg === q1.fg, `own colours ${scheme}: ghost and quiet buttons ignore a parent's pair`);
    // blue has room to move; ink is next to black (white in dark), where the inset line in the text colour is what shows
    await page.locator("#grouped").hover(); const gh = await get("grouped");
    check(!same(gh.bg, grouped.bg) && ratio(gh.bg, gh.fg) >= 4.5, `own colours ${scheme}: in a group hover moves the fill (contrast ${ratio(gh.bg, gh.fg).toFixed(1)})`);
    await page.mouse.move(0, 0);
    for (const box of ["group", "stepper"]) {
      await page.evaluate((box) => document.querySelector("#probe").insertAdjacentHTML("beforeend", ["doc-own--ink", ""].map((own, i) => `<div class="${own}"><div class="bv-${box}"><button class="bv-btn" id="in${i}">a</button><button class="bv-btn" id="in${i}off" disabled>b</button></div></div>`).join("")), box);
      const states = async (id) => {
        const rest = await get(id);
        await page.locator(`#${id}`).hover({ force: true }); const over = await get(id);
        await page.mouse.down(); const held = await get(id); await page.mouse.up();
        await page.mouse.move(0, 0);
        return [rest, over, held];
      };
      const [rest, over, held] = await states("in0");
      check(rest.shadow === "none" && over.shadow.includes("inset") && held.shadow.includes("inset") && over.shadow !== held.shadow, `own colours ${scheme} ink in a ${box}: hover changes something, press more (${over.shadow} / ${held.shadow})`);
      for (const [id, what] of [["in0off", "disabled"], ["in1", "normal"], ["in1off", "normal disabled"]]) {
        const s = (await states(id)).map((x) => x.shadow);
        check(s.every((x) => x === "none"), `own colours ${scheme} ${what} button in a ${box}: no line (${s.join(" / ")})`);
      }
      await page.evaluate(() => { for (const el of document.querySelectorAll("#probe > div:has(> .bv-group, > .bv-stepper) [id^=in]")) el.closest("#probe > div")?.remove(); });
    }
    // pairs barely over 4.5: hover and press in a group or stepper never take contrast below the pair's own
    for (const [name, bg, fg] of [["light text", "#757575", "#fff"], ["dark text", "#7a7a7a", "#000"]]) {
      await page.evaluate(([bg, fg]) => document.querySelector("#probe").insertAdjacentHTML("beforeend", `<div class="bv-group" style="--bv-btn-bg: ${bg}; --bv-btn-fg: ${fg}"><button class="bv-btn" id="tight">a</button><button class="bv-btn">b</button></div>`), [bg, fg]);
      const rest = await get("tight");
      await page.locator("#tight").hover(); const over = await get("tight");
      await page.mouse.down(); const held = await get("tight"); await page.mouse.up();
      await page.mouse.move(0, 0);
      const r = [rest, over, held].map((s) => ratio(s.bg, s.fg));
      check(!same(over.bg, rest.bg) && !same(held.bg, over.bg) && r[1] >= r[0] - 0.01 && r[2] >= r[1] - 0.01, `own colours ${scheme} ${name} in a group: rest, hover, press contrast ${r.map((x) => x.toFixed(2)).join(" ")}`);
      await page.locator("#tight").evaluate((el) => el.parentElement.remove());
    }
    if ((await page.evaluate(() => navigator.userAgent)).includes("Chrome")) {
      await page.emulateMedia({ colorScheme: scheme, forcedColors: "active" });
      const [a, z] = [await get("plain"), await get("self")];
      const own = await page.locator("#own-colours .doc-own--blue button").first().evaluate(STYLE);
      check(same(own.bg, a.bg) && same(own.fg, a.fg) && z.bg !== seen[0], `own colours ${scheme}: forced colours ignore them`);
    }
    await ctx.close();
  }
}

async function groupInField({ newPage, check }) {
  for (const width of [390, 1440]) {
    const { ctx, page } = await newPage("components/seg.html", { width, height: 900 });
    const m = () => page.evaluate(() => {
      const box = (id) => {
        const f = document.getElementById(id); const g = f.querySelector(".bv-group"); const b = [...g.children].map((x) => x.getBoundingClientRect()); const r = g.getBoundingClientRect(); const o = f.getBoundingClientRect();
        return { group: r.width, buttons: Math.max(...b.map((x) => x.right)) - Math.min(...b.map((x) => x.left)), field: o.width, left: r.left - o.left, right: o.right - r.right, scroll: g.scrollWidth - g.clientWidth };
      };
      return { hug: box("field-group"), fill: box("field-group-fill"), page: document.documentElement.scrollWidth - innerWidth };
    });
    let r = await m();
    check(Math.abs(r.hug.group - r.hug.buttons) <= 2 && r.hug.group < r.hug.field - 20 && r.hug.left < 1, `group in a field ${width}px: ends at the last button (group ${Math.round(r.hug.group)}, buttons ${Math.round(r.hug.buttons)}, field ${Math.round(r.hug.field)})`);
    check(Math.abs(r.fill.group - r.fill.field) <= 1 && Math.abs(r.fill.buttons - r.fill.field) <= 2, `group in a field ${width}px: --fill still fills (${Math.round(r.fill.group)} of ${Math.round(r.fill.field)})`);
    await page.evaluate(() => { document.documentElement.dir = "rtl"; });
    r = await m();
    check(r.hug.right < 1 && r.hug.left > 20, `group in a field ${width}px: right-to-left aligns right`);
    await page.evaluate(() => { const g = document.querySelector("#field-group .bv-group"); for (let i = 0; i < 40; i++) g.append(g.lastElementChild.cloneNode(true)); });
    r = await m();
    check(r.hug.group <= r.hug.field + 1 && r.hug.scroll > 0 && r.page <= 0, `group in a field ${width}px: too many buttons scroll inside the field (group ${Math.round(r.hug.group)} of ${Math.round(r.hug.field)}, page overflow ${r.page})`);
    await ctx.close();
  }
}

export async function apiPieces(t) {
  await ownColours(t);
  await groupInField(t);
}
