// Framework examples (scripts/gate-browser.sh examples, after scripts/examples.sh): React (client render) and SvelteKit (prerendered +
// hydrated). In each: re-render, then click tabs / dialog / menu; mount a new section later and use that too.
const TARGETS = [["react", process.env.REACT_URL], ["sveltekit", process.env.SVELTE_URL]];

const RECORDER = () => {
  window.__ev = [];
  for (const t of ["select", "change", "dismiss", "open", "close"]) {
    document.addEventListener(`bv:${t}`, (e) => {
      const d = e.detail;
      window.__ev.push(`bv:${t}:${d.kind}${d.value !== undefined ? `:${d.value}` : d.reason ? `:${d.reason}` : ""}`);
    });
  }
};

export async function examples({ browser, check, sleep }) {
  for (const [name, url] of TARGETS) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.addInitScript(RECORDER);
    const html = await (await fetch(url)).text();
    if (name === "sveltekit") check(html.includes("Overview panel"), `${name}: the prerendered HTML already contains the markup (hydration, not client render)`);
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => typeof window.bvWire === "function");
    const events = async (action, wait = 150) => { await page.evaluate(() => { window.__ev.length = 0; }); await action(); await sleep(wait); return page.evaluate(() => window.__ev); };
    const same = (got, want, msg) => check(JSON.stringify(got) === JSON.stringify(want), `${name}: ${msg} -> ${want.join(" + ") || "no event"}${JSON.stringify(got) === JSON.stringify(want) ? "" : ` (got ${got.join(", ") || "none"})`}`);
    const selected = (id) => page.evaluate((i) => document.querySelector(`#demo-${i} [aria-controls=two-${i}]`).getAttribute("aria-selected") === "true" && !document.getElementById(`two-${i}`).hidden && document.getElementById(`one-${i}`).hidden, id);

    for (const id of ["a", "late"]) {
      if (id === "late") {
        await page.locator("#add").click();
        await page.waitForSelector("#demo-late [role=tab]");
        await sleep(100); // the MutationObserver wires the new section
      }
      const demo = `#demo-${id}`;
      // re-render, then click
      const before = await page.locator("#rerender").textContent();
      await page.locator("#rerender").click(); await page.locator("#rerender").click();
      check((await page.locator("#rerender").textContent()) !== before, `${name}/${id}: the framework re-rendered (${before} -> ${await page.locator("#rerender").textContent()})`);
      same(await events(() => page.locator(`${demo} [aria-controls=two-${id}]`).click()), [`bv:select:tab:two-${id}`], `${id} tabs click`);
      check(await selected(id), `${name}/${id}: tab click selects the tab and shows its panel`);
      await page.locator("#rerender").click();
      check(await selected(id), `${name}/${id}: the tab selection survives another re-render`);
      // dialog
      same(await events(() => page.locator(`${demo} [command=show-modal]`).click()), ["bv:open:dialog"], `${id} dialog opens`);
      check(await page.evaluate((i) => document.getElementById(`dlg-${i}`).open, id), `${name}/${id}: dialog is open`);
      same((await events(() => page.keyboard.press("Escape"))).sort(), ["bv:close:dialog", "bv:dismiss:dialog:escape"], `${id} dialog Esc`);
      check(await page.evaluate((i) => !document.getElementById(`dlg-${i}`).open, id), `${name}/${id}: dialog closed`);
      // menu
      await page.locator(`${demo} [popovertarget]`).click(); await sleep(150);
      check(await page.evaluate((i) => document.getElementById(`menu-${i}`).matches(":popover-open"), id), `${name}/${id}: menu is open`);
      same((await events(() => page.locator(`#menu-${id} [role=menuitem]`).click())).sort(), ["bv:close:menu", "bv:select:menu:Edit"], `${id} menu pick`);
      check((await page.locator("#picked").textContent()) === `${id}:edit` && (await page.evaluate((i) => !document.getElementById(`menu-${i}`).matches(":popover-open"), id)), `${name}/${id}: menu closed and the framework handler ran`);
    }
    const bad = errors.filter((e) => !/favicon/i.test(e));
    check(bad.length === 0, `${name}: no console or page errors${bad.length ? ` (${bad[0]})` : ""}`);
    await ctx.close();
  }
}
