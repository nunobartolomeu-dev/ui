// #1018: while a text field has focus the phone bottom bar and the floating button step aside. A press on something standing
// where they come back must still reach it: real mouse steps (down, wait, up) and touch, never locator.click().
// Alone: scripts/gate-browser.sh press
const PAGE = `<div class="bv-app">
  <nav class="bv-app__nav" aria-label="Main"><a class="bv-app__nav-item" href="#home">Home</a><a class="bv-app__nav-item" href="#more">More</a></nav>
  <div class="bv-app__body"><main class="bv-app__main">
    <input class="bv-input" id="a" aria-label="First"><input class="bv-input" id="b" aria-label="Second">
    <div id="tall"></div>
    <button class="bv-btn" type="button" id="t">Target</button><a class="bv-link" id="l" href="#went">Link</a>
    <div class="bv-actionbar" id="bar" hidden><button class="bv-btn bv-btn--primary" type="button" id="save">Save</button></div>
  </main></div>
</div>
<div class="bv-fab"><button class="bv-btn bv-btn--icon" type="button" aria-label="Add">+</button></div>`;

export async function barPress({ browser, engine, BASE, check }) {
  for (const touch of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 700 }, hasTouch: touch, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${BASE}templates/shell.html`, { waitUntil: "load" });
    const cdp = touch && engine === "chromium" ? await ctx.newCDPSession(page) : null;
    const press = async (x, y, ms = 50) => {
      if (cdp) { // a finger that stays down for a moment
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        await page.waitForTimeout(ms);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else if (touch) await page.touchscreen.tap(x, y);
      else { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); }
      await page.waitForTimeout(100);
    };
    const shown = () => page.evaluate(() => [".bv-app__nav", ".bv-fab"].map((s) => document.querySelector(s)?.checkVisibility({ visibilityProperty: true }) ?? null));
    // place: "bar" / "fab" = fixed where the tab bar / floating button stand; "end" = in the flow at the end of a long page; "save" = the sticky action bar
    const cases = [["#t", "bar"], ["#t", "fab"], ["#l", "bar"], ["#t", "end"], ["#save", "save"], ["#save", "save-nofab"], ["#b", "bar"]];
    if (!touch || cdp) cases.push(["#t", "bar", 700]); // a slow press
    for (const [sel, place, ms] of cases) {
      const at = `press ${touch ? "touch" : "mouse"}: ${sel} ${place}${ms ? ` held ${ms} ms` : ""}`;
      await page.evaluate(([html, sel, place]) => {
        document.body.innerHTML = html; location.hash = "";
        const el = document.querySelector(sel);
        if (place === "bar" || place === "fab") Object.assign(el.style, { position: "fixed", zIndex: 1, inlineSize: "auto", bottom: place === "bar" ? "8px" : "88px", [place === "bar" ? "left" : "right"]: "20px" });
        if (/end|save/.test(place)) document.getElementById("tall").style.height = "900px";
        if (place === "save-nofab") document.querySelector(".bv-fab").remove();
        if (/save/.test(place)) document.getElementById("bar").hidden = false;
        window.__hit = 0;
        el.addEventListener(el.tagName === "INPUT" ? "focus" : "click", () => window.__hit++);
      }, [PAGE, sel, place]);
      await page.focus("#a");
      await page.waitForTimeout(250); // nobody presses sooner after entering a field
      const typing = await shown();
      if (/end|save/.test(place)) await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      const before = await page.locator(sel).boundingBox();
      const scroll = await page.evaluate(() => scrollY);
      await press(before.x + before.width / 2, before.y + before.height / 2, ms);
      await page.waitForTimeout(200);
      const hit = await page.evaluate(() => window.__hit);
      const after = await page.locator(sel).boundingBox();
      const back = await shown();
      const want = (sel === "#b" ? [false, false] : [true, true]).map((v, i) => (i === 1 && place === "save-nofab" ? null : v));
      check(!typing[0] && !typing[1], `${at}: bar and + step aside while typing`);
      check(hit === 1, `${at}: the press reaches it (${hit})`);
      check(String(back) === String(want), `${at}: afterwards bar and + are ${want[0] ? "back" : "still aside"} (${back})`);
      const moved = Math.round(after.y - before.y);
      const jumped = Math.round(await page.evaluate(() => scrollY) - scroll);
      if (moved || jumped) console.log(`note ${engine} ${at}: moved ${moved}px, scrolled ${jumped}px`);
    }
    // and they take presses again
    await page.evaluate((html) => { document.body.innerHTML = html; }, PAGE);
    await page.focus("#a");
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(300);
    const takes = await page.evaluate(() => [".bv-app__nav-item", ".bv-fab > .bv-btn"].map((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
    check(String(takes) === "true,true", `press ${touch ? "touch" : "mouse"}: after that the bar and + take presses again (${takes})`);
    // without a press (keyboard closed, Tab away) the bar is back at once
    await page.evaluate((html) => { document.body.innerHTML = html; }, PAGE);
    await page.focus("#a");
    await page.evaluate(() => document.activeElement.blur());
    check(String(await shown()) === "true,true", `press ${touch ? "touch" : "mouse"}: blur with no press brings bar and + straight back`);
    await ctx.close();
  }
}
