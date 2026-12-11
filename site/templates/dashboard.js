// Dashboard template: a headline sentence, a stat row with sparks, a "needs attention" list.
// Data comes from bv-mock.js. For real data swap each get() for your API:  const series = await (await fetch("/api/series")).json();
(async () => {
  const m = window.bvMock; m.apply();
  const stats = document.getElementById("stats"); const attention = document.getElementById("attention");
  const BADGE = { paid: "bv-badge--success", pending: "bv-badge--yellow", failed: "bv-badge--red", refunded: "bv-badge--blue" };
  // [series, label key, format, unit factor, is higher better]
  const KPIS = [["revenue", "k_revenue", "currency", 1000, true], ["orders", "k_orders", "number", 1, true], ["errors", "k_errors", "percent", 0.01, false], ["players", "k_players", "number", 1, true]];
  try {
    const [series, tx] = await Promise.all([m.get("series"), m.get("transactions")]);
    const pct = (v) => Math.round((v.at(-1) / v.at(-2) - 1) * 100);
    stats.innerHTML = KPIS.map(([key, label, fmt, k, up]) => {
      const v = series[key]; const p = pct(v); const trend = p > 0 ? "up" : p < 0 ? "down" : "flat";
      const judge = !p ? "neutral" : (p > 0) === up ? "good" : "bad";
      const delta = m.t(p > 0 ? "more" : p < 0 ? "fewer" : "same", { pct: Math.abs(p) });
      const attrs = fmt === "currency" ? ' data-currency="EUR" data-notation="compact"' : fmt === "percent" ? ' data-decimals="1"' : "";
      return `<div class="bv-stat" data-trend="${trend}" data-judgement="${judge}"><span class="bv-stat__label">${m.esc(m.t(label))}</span><span class="bv-stat__value" data-bv-format="${fmt}"${attrs} data-value="${v.at(-1) * k}">${v.at(-1) * k}</span><span class="bv-stat__delta">${m.esc(delta)}</span><span class="bv-spark" data-values="${v.join(",")}" data-label="${m.esc(m.t(label))}, ${m.esc(m.t("k_week"))}"></span></div>`;
    }).join("");
    const todo = tx.filter((x) => x.status === "failed" || x.status === "pending");
    const rev = pct(series.revenue);
    document.getElementById("headline").textContent = m.t(rev >= 0 ? "headline" : "headline_down", { pct: Math.abs(rev), n: todo.length });
    attention.innerHTML = todo.length ? `<ul class="bv-list">${todo.slice(0, 4).map((x) => `<li><div class="bv-list__item"><span class="bv-list__main">${m.esc(x.label)} · ${m.esc(m.person(x.person).name)}<span class="bv-list__sub"><span data-bv-format="currency" data-currency="EUR" data-value="${x.amount}">${x.amount}</span> · <span data-bv-format="relative" data-value="${x.date}">${x.date}</span></span></span><span class="bv-badge ${BADGE[x.status]}">${m.esc(m.t(`st_${x.status}`))}</span><button class="bv-btn bv-btn--sm" type="button">${m.esc(m.t(x.status === "failed" ? "retry" : "review"))}</button></div></li>`).join("")}</ul>` : `<p class="bv-muted">${m.esc(m.t("none_attention"))}</p>`;
    delete attention.dataset.bvState;
    window.bvWire(); // wire the new markup now, before the next paint (no layout shift)
  } catch {
    stats.dataset.bvState = "error"; attention.dataset.bvState = "error";
  }
})();
