// Copy to the app's scripts/responsive-extra.mjs (merge if it has one) and edit SCREENS. scripts/responsive-check.sh runs it
// for every size and theme: console errors on load, one picture per state, and every button clicked once.
// Per screen: page (as in responsive.conf), data (URL glob the page loads; leave out if it loads nothing),
// empty (the JSON body that means "nothing"; leave out if there is no empty state).
/* global document, localStorage -- run in the page, not here */
const SCREENS = [{ page: "books.html", data: "**/books.json", empty: "[]" }];

export default async ({ page, scheme, name, BASE, OUT, fail }) => {
  for (const s of SCREENS) {
    const tag = `${s.page.replace(/\.html$/, "")}-${name}-${scheme}`;
    const open = async () => {
      await page.goto(BASE + s.page, { waitUntil: "networkidle" });
      await page.evaluate(() => localStorage.clear()); // an earlier click on the theme button must not leak in
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(250);
    };
    const shot = (state) => page.screenshot({ path: `${OUT}/${tag}-${state}.png`, fullPage: true });
    const errors = [];
    const onError = (e) => errors.push(e.message);
    const onConsole = (m) => m.type() === "error" && errors.push(m.text());
    page.on("pageerror", onError);
    page.on("console", onConsole);
    await open();
    page.off("console", onConsole); // the forced failure below logs on purpose
    if (s.data) {
      const states = [["error", { status: 500, body: "" }]];
      if (s.empty) states.push(["empty", { contentType: "application/json", body: s.empty }]);
      for (const [state, answer] of states) {
        await page.route(s.data, (r) => r.fulfill(answer));
        await open();
        if (!(await page.locator(`[data-bv-state="${state}"]`).count())) fail(`${tag}: no ${state} state`);
        await shot(state);
        await page.unroute(s.data);
        if (state === "error") {
          // the data is back: the error state's own button must bring the content
          await page.locator('[data-bv-state="error"] button').first().click({ timeout: 2000 }).catch(() => fail(`${tag}: no retry button`));
          await page
            .waitForFunction(() => !document.querySelector("[data-bv-state]"), null, { timeout: 3000 })
            .catch(() => fail(`${tag}: the retry button did not bring the content`));
          await shot("retried");
        }
      }
      await open();
    }
    // no server behind the static copy: a click that saves or loads fails, and that alone is not an error
    const onClickConsole = (m) => m.text().startsWith("Failed to load resource") || onConsole(m);
    page.on("console", onClickConsole);
    const buttons = page.locator("button:visible:enabled");
    for (let i = 0; i < (await buttons.count()); i++) {
      await buttons
        .nth(i)
        .click({ timeout: 2000 })
        .catch((e) => fail(`${tag}: button ${i} not clickable: ${e.message.split("\n")[0]}`));
      await page.keyboard.press("Escape");
    }
    await shot("clicked");
    await open(); // the clicks changed the theme and the menu; add typing (search, a failed save) below this line
    for (const e of errors) fail(`${tag}: console: ${e}`);
    page.off("pageerror", onError);
    page.off("console", onClickConsole);
  }
};
