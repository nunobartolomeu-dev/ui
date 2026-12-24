// The provider sign-in buttons side by side (Google and Bona Vulpes, #894): same size, texts, states, logo, light and dark.
// Run inside scripts/gate-browser.sh behaviour, or alone: scripts/gate-browser.sh provider.
const G = '#auth [data-live] >> nth=0 >> [data-bv-provider="google"]';
const B = '#auth [data-live] >> nth=0 >> [data-bv-provider="bonavulpes"]';

const paint = (loc) => loc.evaluate((e) => {
  const c = getComputedStyle(e);
  return [c.backgroundColor, c.color, c.borderTopColor, c.borderTopWidth, c.borderTopLeftRadius, c.paddingLeft, c.paddingRight, c.opacity, c.cursor, c.outlineStyle, c.outlineColor, c.outlineWidth, c.font].join("|");
});

export async function providerButtons({ browser, engine, BASE, check }) {
  const open = async (width, colorScheme) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const failed = [];
    page.on("response", (r) => { if (r.status() >= 400) failed.push(r.url()); });
    await page.goto(`${BASE}templates.html`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    return { ctx, page, failed, g: page.locator(G), b: page.locator(B) };
  };

  for (const [width, scheme] of [[390, "light"], [390, "dark"], [1440, "light"], [1440, "dark"]]) {
    const at = `bona vulpes button ${width}px ${scheme} (${engine})`;
    const { ctx, page, failed, g, b } = await open(width, scheme);
    const [gr, br] = [await g.boundingBox(), await b.boundingBox()];
    check(gr && br && Math.abs(gr.width - br.width) < 0.5 && Math.abs(gr.height - br.height) < 0.5 && br.height >= 40, `${at}: same size as Google's (${gr?.width}x${gr?.height} / ${br?.width}x${br?.height})`);
    const fill = scheme === "light" ? "rgb(255, 255, 255)" : "rgb(19, 19, 20)";
    const rest = [await paint(g), await paint(b)];
    check(rest[0] === rest[1] && rest[1].startsWith(fill), `${at}: rest paint as Google's, fill ${fill}`);
    for (const state of ["hover", "focus", "active", "disabled"]) {
      const seen = [];
      for (const el of [g, b]) {
        await el.scrollIntoViewIfNeeded();
        if (state === "hover" || state === "active") await el.hover();
        if (state === "active") await page.mouse.down();
        if (state === "focus") { await page.keyboard.press("Shift"); await el.focus(); }
        if (state === "disabled") await el.evaluate((e) => { e.disabled = true; });
        await page.waitForTimeout(250); // the background transition (--bv-fast)
        seen.push(await paint(el));
        if (state === "active") await page.mouse.up();
        if (state === "focus") await el.evaluate((e) => e.blur());
        await page.mouse.move(0, 0);
      }
      check(seen[0] === seen[1] && seen[1] !== rest[1], `${at}: ${state} changes it, the same way as Google's`);
    }
    const mark = await b.locator(".bv-provider__mark").evaluate(async (e) => {
      const url = /url\("?(.*?)"?\)/.exec(getComputedStyle(e).backgroundImage)?.[1];
      const r = url && (await fetch(url));
      return { url: url ?? "none", ok: !!r && r.ok && (await r.text()).includes("<svg"), hidden: e.getAttribute("aria-hidden"), alt: e.hasAttribute("alt") || e.hasAttribute("aria-label"), size: `${e.offsetWidth}x${e.offsetHeight}` };
    });
    check(mark.ok && mark.url.endsWith("/v1/logos/bona-vulpes.svg") && mark.size === "20x20" && !failed.length, `${at}: the brand logo loads at 20x20 (${mark.url} ${mark.size})`);
    check(mark.hidden === "true" && !mark.alt && (await page.getByRole("button", { name: "Sign in with Bona Vulpes", exact: true }).count()) === 1, `${at}: named by its text alone, the logo is silent`);
    await ctx.close();
  }

  const { ctx, page } = await open(390, "light");
  const made = await page.evaluate(() => {
    const one = (attrs, inner = "", lang = "") => {
      const box = document.createElement("div");
      if (lang) box.lang = lang;
      box.innerHTML = `<button type="button" ${attrs}>${inner}</button>`;
      document.body.append(box);
      window.bvWire(box);
      const b = box.firstElementChild;
      return { text: b.textContent.trim(), cls: b.className, kids: b.children.length };
    };
    const bv = (intent, lang, inner) => one(`data-bv-provider="bonavulpes"${intent ? ` data-intent="${intent}"` : ""}`, inner, lang).text;
    return {
      en: [bv("signin"), bv("signup"), bv("continue"), bv()].join("/"),
      pt: [bv("signin", "pt-PT"), bv("signup", "pt"), bv("continue", "pt")].join("/"),
      own: bv("signin", "pt", "Entrar"),
      unknown: one('data-bv-provider="nobody"', "Sign in"),
    };
  });
  check(made.en === "Sign in with Bona Vulpes/Sign up with Bona Vulpes/Continue with Bona Vulpes/Sign in with Bona Vulpes", `bona vulpes button (${engine}): English texts per intent (${made.en})`);
  check(made.pt === "Iniciar sessão com a Bona Vulpes/Registar com a Bona Vulpes/Continuar com a Bona Vulpes" && made.own === "Entrar", `bona vulpes button (${engine}): Portuguese under lang=pt, written text wins (${made.pt} / ${made.own})`);
  check(made.unknown.text === "Sign in" && made.unknown.cls === "" && made.unknown.kids === 0, `provider button (${engine}): an unknown provider stays a plain button`);
  const narrow = await page.locator(B).evaluate((e) => {
    e.querySelector(".bv-provider__text").textContent = "Iniciar sessão com a Bona Vulpes";
    e.style.inlineSize = "180px";
    const t = e.querySelector(".bv-provider__text").getBoundingClientRect();
    const r = e.getBoundingClientRect();
    return { fits: e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight && t.left >= r.left && t.right <= r.right && t.top >= r.top && t.bottom <= r.bottom, height: r.height, lines: e.querySelector(".bv-provider__text").getClientRects().length && Math.round(t.height / Number.parseFloat(getComputedStyle(e).lineHeight)) };
  });
  check(narrow.fits && narrow.lines > 1, `bona vulpes button (${engine}): in 180px the text wraps, nothing is cut (${narrow.lines} lines in ${narrow.height}px)`);
  await ctx.close();
}
