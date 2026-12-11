// Charts: draws an SVG chart from the parsed table of a figure.bv-chart (bv-data.js parses, wires and owns the toggle/legend/events).
// Geometry is in font-size units (fs = the tick font in px), so --bv-scale and the user's font setting carry through; colours, strokes and sizes come from CSS
// (charts.css) via data-c on the marks, so no inline styles. Every mark group (.bv-chart__pt) has a native <title> tooltip and, with data-select, is a button.
import { format } from "./format.js";
/**
 * @typedef {{ name: string, c?: string, values: (number | null)[], targets: (number | null)[] }} BvChartSeries
 * @typedef {{ type: string, labels: string[], series: BvChartSeries[], rowC: (string | undefined)[], total: boolean[], o: Record<string, any>, sel: Set<string>, caption: string }} BvChartData
 */
const NS = "http://www.w3.org/2000/svg";
/** @type {(tag: string, a?: Record<string, any>, p?: Element, txt?: string) => SVGElement} */
const el = (tag, a, p, txt) => {
  const e = document.createElementNS(NS, tag);
  for (const k in a) if (a[k] != null) e.setAttribute(k, String(a[k]));
  if (txt != null) e.textContent = txt;
  p?.append(e);
  return e;
};
const r2 = (/** @type {number} */ n) => Math.round(n * 100) / 100;
const MAX_SERIES = 5;
const MAX_BARS = 12;
const nice = (/** @type {number} */ lo, /** @type {number} */ top, n = 4) => {
  const hi = top === lo ? lo + 1 : top;
  const raw = (hi - lo) / n; const p = 10 ** Math.floor(Math.log10(raw)); const k = raw / p;
  const step = (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * p;
  const out = [];
  for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step / 2; v += step) out.push(Number(v.toFixed(10)));
  return out;
};
const arc = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ R, /** @type {number} */ r, /** @type {number} */ a0, /** @type {number} */ a1) => {
  const P = (/** @type {number} */ rad, /** @type {number} */ a) => `${r2(cx + rad * Math.cos(a))} ${r2(cy + rad * Math.sin(a))}`;
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${P(R, a0)}A${R} ${R} 0 ${big} 1 ${P(R, a1)}L${P(r, a1)}A${r} ${r} 0 ${big} 0 ${P(r, a0)}Z`;
};

/** Parts of a whole that exceed the limit are folded into "Other" (donut, unsigned ranked bar); anything else only warns. */
export function limit(/** @type {BvChartData} */ D) {
  const { type, o } = D; const n = D.labels.length;
  if ((type === "donut" || (type === "ranked" && D.series[0]?.values.every((v) => (v ?? 0) >= 0))) && n > (type === "donut" ? MAX_SERIES : MAX_BARS)) {
    const keep = type === "donut" ? MAX_SERIES : MAX_BARS; const v = D.series[0].values;
    const order = D.labels.map((_, i) => i).sort((a, b) => (v[b] ?? 0) - (v[a] ?? 0));
    const top = order.slice(0, keep - 1).sort((a, b) => a - b); const rest = order.slice(keep - 1);
    const other = rest.reduce((s, i) => s + (v[i] ?? 0), 0);
    console.warn(`bv chart: ${n} ${type === "donut" ? "slices" : "bars"}, more than ${keep}: the smallest ${rest.length} are folded into "Other"`);
    D.labels = [...top.map((i) => D.labels[i]), o.otherLabel || "Other"];
    D.series = D.series.map((s) => ({ ...s, values: [...top.map((i) => s.values[i]), other], targets: [...top.map((i) => s.targets[i]), null] }));
    D.rowC = [...top.map((i) => D.rowC[i]), "neutral"]; D.total = [...top.map((i) => D.total[i]), false];
  } else if (type !== "heat" && type !== "scatter" && type !== "spark" && type !== "donut" && type !== "gauge" && D.series.length > MAX_SERIES) console.warn(`bv chart: ${D.series.length} series, more than ${MAX_SERIES}: split the chart or fold the smallest into "Other"`);
  else if ((type === "bar" || type === "waterfall") && n > MAX_BARS && o.axis !== "time") console.warn(`bv chart: ${n} bars, more than ${MAX_BARS}: fold the rest into "Other" or set data-axis="time" for a time axis`);
}

/** Draw `D` into `fig`'s .bv-chart__plot; returns the legend entries [{ name, c, value? }] for the HTML legend. */
export function draw(/** @type {HTMLElement} */ fig, /** @type {BvChartData} */ D) {
  const plot = /** @type {HTMLElement} */ (fig.querySelector(".bv-chart__plot"));
  plot.replaceChildren();
  limit(D);
  const { type, labels: L, series: S, o } = D; const n = L.length;
  const W = Math.max(plot.clientWidth, 200);
  const svg = el("svg", { class: "bv-chart__svg" }, plot);
  const fs = Number.parseFloat(getComputedStyle(svg).fontSize) || 14;
  const kind = o.format || "number";
  const f = (/** @type {number | null} */ v, compact = false) => (v == null ? "" : format(/** @type {any} */ (kind), v, { locale: o.locale, currency: o.currency, decimals: o.decimals, notation: compact ? "compact" : undefined }));
  /** @type {{ name: string, c: string, value?: string }[]} */
  let legend = [];
  const cOf = (/** @type {number} */ j) => S[j].c || (S.length === 1 ? "neutral" : String((j % 6) + 1));
  const g0 = el("g", {}, svg);
  const H = (/** @type {number} */ h) => { svg.setAttribute("width", String(W)); svg.setAttribute("height", String(r2(h))); svg.setAttribute("viewBox", `0 0 ${W} ${r2(h)}`); };
  if (o.select) { svg.setAttribute("role", "group"); svg.setAttribute("aria-label", D.caption || "Chart"); } else svg.setAttribute("aria-hidden", "true");
  /** A mark group for row i: tooltip, hit band, button semantics when selectable, highlight. */
  const pt = (/** @type {number} */ i, /** @type {Element} */ parent, /** @type {string} */ tip, /** @type {string} */ c = "") => {
    const g = el("g", { class: "bv-chart__pt", "data-i": i, "data-c": c || null }, /** @type {any} */ (parent));
    el("title", {}, g, tip);
    if (o.select) { g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.setAttribute("aria-pressed", String(D.sel.has(L[i]))); g.setAttribute("aria-label", tip); if (D.sel.has(L[i])) g.classList.add("is-on"); }
    if (o.highlight && (o.highlight === L[i] || o.highlight === String(i + 1))) g.classList.add("is-hl");
    return g;
  };
  const tipOf = (/** @type {number} */ i) => `${L[i]}: ${S.length === 1 ? f(S[0].values[i]) : S.map((s) => `${s.name} ${f(s.values[i])}`).join(", ")}`;
  const refs = (/** @type {(v: number) => number} */ y, /** @type {number} */ x0, /** @type {number} */ x1) => { for (const r of o.refs || []) { el("line", { class: "bv-chart__ref", x1: x0, x2: x1, y1: y(r.value), y2: y(r.value) }, g0); el("text", { class: "bv-chart__reflabel", x: x1, y: y(r.value) - fs * 0.3, "text-anchor": "end" }, g0, `${r.label} ${f(r.value, true)}`); } };
  if (o.highlight) fig.dataset.hl = ""; else delete fig.dataset.hl;

  if (type === "spark") {
    const v = S[0].values.filter((x) => x != null); const lo = Math.min(...v); const hi = Math.max(...v); const h = fs * 2.4; const pad = fs * 0.3;
    H(h);
    const X = (/** @type {number} */ i) => pad + (i * (W - 2 * pad)) / Math.max(1, v.length - 1); const Y = (/** @type {number} */ x) => h - pad - ((x - lo) / (hi - lo || 1)) * (h - 2 * pad);
    const d = v.map((x, i) => `${i ? "L" : "M"}${r2(X(i))} ${r2(Y(x))}`).join("");
    const gs = el("g", { "data-c": cOf(0) }, g0);
    el("path", { class: "bv-chart__area", d: `${d}L${r2(X(v.length - 1))} ${h}L${r2(X(0))} ${h}Z` }, gs);
    el("path", { class: "bv-chart__line", d }, gs);
    el("circle", { class: "bv-chart__dot", cx: r2(X(v.length - 1)), cy: r2(Y(v[v.length - 1])), r: r2(fs * 0.3) }, gs);
    return [];
  }

  if (type === "donut" || type === "gauge") {
    const size = Math.min(W, fs * 17); const R = size / 2 - fs * 0.2; const r = R * (type === "gauge" ? 0.74 : 0.62); const cx = W / 2;
    const v = S[0].values.map((x) => Math.max(0, x ?? 0));
    if (type === "donut") {
      H(size); const cy = size / 2; const sum = v.reduce((a, b) => a + b, 0) || 1; let a = -Math.PI / 2;
      v.forEach((x, i) => {
        const sweep = Math.min((x / sum) * 2 * Math.PI, 2 * Math.PI - 0.0001); const c = D.rowC[i] || (i === n - 1 && L[i] === (o.otherLabel || "Other") ? "neutral" : String((i % 5) + 1));
        const g = pt(i, g0, `${L[i]}: ${f(x)} (${format("percent", x / sum, { locale: o.locale, decimals: 0 })})`, c);
        if (x > 0) el("path", { class: "bv-chart__bar", d: arc(cx, cy, R, r, a, a + sweep) }, g);
        a += sweep; legend.push({ name: L[i], c, value: `${f(x)} · ${format("percent", x / sum, { locale: o.locale, decimals: 0 })}` });
      });
      el("text", { class: "bv-chart__center", x: cx, y: cy, "text-anchor": "middle", dy: "0.1em" }, g0, f(sum, true));
      el("text", { class: "bv-chart__tick", x: cx, y: cy + fs * 1.1, "text-anchor": "middle" }, g0, o.totalLabel || "Total");
    } else {
      const max = Number(o.max) || 100; const val = Math.min(v[0], max); const h = R + fs * 2.4; H(h); const cy = R + fs * 0.2;
      const gs = el("g", { "data-c": cOf(0) === "neutral" ? "1" : cOf(0) }, g0);
      el("path", { class: "bv-chart__track", d: arc(cx, cy, R, r, Math.PI, 2 * Math.PI - 0.0001) }, gs);
      if (val > 0) el("path", { class: "bv-chart__bar", d: arc(cx, cy, R, r, Math.PI, Math.PI + Math.min(val / max, 0.9999) * Math.PI) }, gs);
      if (o.target) { const a = Math.PI + (Number(o.target) / max) * Math.PI; el("line", { class: "bv-chart__target", x1: r2(cx + (r - fs * 0.2) * Math.cos(a)), y1: r2(cy + (r - fs * 0.2) * Math.sin(a)), x2: r2(cx + (R + fs * 0.2) * Math.cos(a)), y2: r2(cy + (R + fs * 0.2) * Math.sin(a)) }, gs); }
      el("title", {}, gs, `${L[0]}: ${f(v[0])} / ${f(max)}`);
      el("text", { class: "bv-chart__center", x: cx, y: cy - fs * 0.2, "text-anchor": "middle" }, g0, f(v[0], true));
      el("text", { class: "bv-chart__tick", x: cx, y: cy + fs * 1.1, "text-anchor": "middle" }, g0, `${L[0]} · ${format("percent", v[0] / max, { locale: o.locale, decimals: 0 })}`);
    }
    return legend;
  }

  if (type === "ranked" || type === "funnel" || type === "heat") {
    const lw = Math.min(W * 0.4, Math.max(...L.map((s) => s.length)) * fs * 0.58 + fs);
    if (type === "heat") {
      const cols = S.length; const x0 = lw; const cw = (W - x0) / cols; const ch = fs * 2.1; const top = fs * 1.6; H(top + n * ch + fs * 0.2);
      const all = S.flatMap((s) => s.values).filter((x) => x != null); const lo = Math.min(...all); const hi = Math.max(...all);
      S.forEach((s, j) => el("text", { class: "bv-chart__tick", x: r2(x0 + (j + 0.5) * cw), y: fs, "text-anchor": "middle" }, g0, s.name));
      L.forEach((lab, i) => {
        el("text", { class: "bv-chart__tick", x: x0 - fs * 0.5, y: top + (i + 0.5) * ch, dy: "0.32em", "text-anchor": "end" }, g0, lab);
        const g = pt(i, g0, `${lab}: ${S.map((s) => `${s.name} ${f(s.values[i])}`).join(", ")}`);
        S.forEach((s, j) => { const t = s.values[i] == null ? 0 : (s.values[i] - lo) / (hi - lo || 1); el("rect", { class: "bv-chart__cell", "data-c": "1", "fill-opacity": r2(0.1 + 0.9 * t), x: r2(x0 + j * cw + 1), y: r2(top + i * ch + 1), width: r2(cw - 2), height: r2(ch - 2), rx: r2(fs * 0.25) }, g); });
      });
      return [];
    }
    const v = S[0].values.map((x) => x ?? 0); const rh = fs * 2.4; const vw = type === "funnel" ? fs * 8.4 : fs * 6.4; const signed = v.some((x) => x < 0); const x0 = lw + (signed ? vw * 0.8 : 0); const x1 = W - vw; H(n * rh + fs * 0.4); const hi = Math.max(...v, 0); const lo = signed ? Math.min(...v, 0) : 0;
    const X = (/** @type {number} */ x) => x0 + ((x - lo) / (hi - lo || 1)) * (x1 - x0);
    L.forEach((lab, i) => {
      const y = fs * 0.2 + i * rh; const c = D.rowC[i] || (signed ? (v[i] < 0 ? "bad" : "good") : cOf(0));
      el("text", { class: "bv-chart__tick", x: fs * 0.1, y: y + rh / 2, dy: "0.32em" }, g0, lab);
      const g = pt(i, g0, tipOf(i), c);
      el("rect", { class: "bv-chart__hit", x: 0, y: r2(y), width: W, height: r2(rh) }, g);
      if (type === "funnel") {
        const w = (v[i] / (hi || 1)) * (x1 - x0);
        el("rect", { class: "bv-chart__bar", x: r2(x0 + (x1 - x0 - w) / 2), y: r2(y + rh * 0.12), width: r2(Math.max(w, 1)), height: r2(rh * 0.76), rx: r2(fs * 0.25) }, g);
        el("text", { class: "bv-chart__val", x: x1 + fs * 0.5, y: y + rh / 2, dy: "0.32em" }, g, `${f(v[i], true)} · ${format("percent", v[i] / (v[0] || 1), { locale: o.locale, decimals: 0 })}`);
      } else {
        const a = X(0); const b = X(v[i]);
        el("rect", { class: "bv-chart__bar", x: r2(Math.min(a, b)), y: r2(y + rh * 0.18), width: r2(Math.max(Math.abs(b - a), 1)), height: r2(rh * 0.64), rx: r2(fs * 0.2) }, g);
        el("text", { class: "bv-chart__val", x: r2(v[i] < 0 ? b - fs * 0.4 : b + fs * 0.4), y: y + rh / 2, dy: "0.32em", "text-anchor": v[i] < 0 ? "end" : "start" }, g, f(v[i], true));
        const t = S[0].targets[i]; if (t != null) el("line", { class: "bv-chart__target", x1: r2(X(t)), x2: r2(X(t)), y1: r2(y + rh * 0.06), y2: r2(y + rh * 0.94) }, g);
      }
    });
    if (signed) el("line", { class: "bv-chart__axis", x1: r2(X(0)), x2: r2(X(0)), y1: 0, y2: r2(n * rh + fs * 0.4) }, g0);
    if (type === "ranked") for (const r of o.refs || []) { el("line", { class: "bv-chart__ref", x1: r2(X(r.value)), x2: r2(X(r.value)), y1: 0, y2: r2(n * rh + fs * 0.4) }, g0); el("text", { class: "bv-chart__reflabel", x: r2(X(r.value) + fs * 0.3), y: fs * 0.8 }, g0, r.label); }
    return legend;
  }

  // ---- cartesian: line, area, bar (grouped, stacked, 100%), waterfall, scatter ----
  const stacked = !!(o.stacked || o.percent) && (type === "bar" || type === "area") && S.length > 1; const pct = !!o.percent && stacked;
  const h = fs * 16; // fixed in font units: a width change (scrollbar) re-draws without moving the page
  /** @type {number[]} */ let vals; /** @type {number[][]} */ let lo0 = []; /** @type {number[][]} */ let hi0 = [];
  if (type === "waterfall") {
    let run = 0; lo0 = [[]]; hi0 = [[]];
    S[0].values.forEach((x, i) => { const v = x ?? 0; if (D.total[i]) { run = x ?? run; lo0[0].push(Math.min(0, run)); hi0[0].push(Math.max(0, run)); } else { lo0[0].push(Math.min(run, run + v)); hi0[0].push(Math.max(run, run + v)); run += v; } });
    vals = [...lo0[0], ...hi0[0]];
  } else if (stacked) {
    const tot = L.map((_, i) => S.reduce((a, s) => a + Math.max(0, s.values[i] ?? 0), 0));
    lo0 = S.map(() => []); hi0 = S.map(() => []);
    L.forEach((_, i) => { let a = 0; S.forEach((s, j) => { const v = Math.max(0, s.values[i] ?? 0) / (pct ? tot[i] || 1 : 1); lo0[j].push(a); a += v; hi0[j].push(a); }); });
    vals = hi0.flat();
  } else vals = S.flatMap((s) => s.values).filter((x) => x != null);
  if (type === "scatter") vals = S[1].values.filter((x) => x != null);
  for (const r of o.refs || []) vals.push(r.value);
  const bars = type === "bar" || type === "waterfall";
  const yMin = pct ? 0 : bars || type === "area" ? Math.min(0, ...vals) : Math.min(...vals);
  const ticks = pct ? [0, 0.25, 0.5, 0.75, 1] : nice(yMin, Math.max(...vals, bars || type === "area" ? 0 : Number.NEGATIVE_INFINITY));
  const top = fs * 0.8; const bot = h - fs * 2.3; const yLo = ticks[0]; const yHi = ticks[ticks.length - 1];
  const fy = (/** @type {number} */ x) => (pct ? format("percent", x, { locale: o.locale, decimals: 0 }) : f(x, true));
  const lw = Math.max(...ticks.map((t) => fy(t).length)) * fs * 0.58 + fs; const x0 = lw; const x1 = W - fs * 0.6; const pw = x1 - x0;
  H(h);
  const Y = (/** @type {number} */ x) => bot - ((x - yLo) / (yHi - yLo || 1)) * (bot - top);
  for (const t of ticks) { el("line", { class: "bv-chart__grid", x1: x0, x2: x1, y1: r2(Y(t)), y2: r2(Y(t)) }, g0); el("text", { class: "bv-chart__tick", x: x0 - fs * 0.5, y: r2(Y(t)), dy: "0.32em", "text-anchor": "end" }, g0, fy(t)); }
  if (yLo < 0) el("line", { class: "bv-chart__axis", x1: x0, x2: x1, y1: r2(Y(0)), y2: r2(Y(0)) }, g0);
  let X = (/** @type {number} */ i) => x0 + (i + 0.5) * (pw / n);
  const bw = pw / n;
  if (type === "line" || type === "area") X = (i) => (n === 1 ? x0 + pw / 2 : x0 + (i * pw) / (n - 1));
  if (type === "scatter") {
    const xs = S[0].values.filter((x) => x != null); const xt = nice(Math.min(...xs), Math.max(...xs)); const xa = xt[0]; const xb = xt[xt.length - 1];
    const SX = (/** @type {number} */ x) => x0 + ((x - xa) / (xb - xa || 1)) * pw;
    for (const t of xt) el("text", { class: "bv-chart__tick", x: r2(SX(t)), y: bot + fs * 1.7, "text-anchor": "middle" }, g0, f(t, true));
    el("text", { class: "bv-chart__reflabel", x: x1, y: bot + fs * 2.7, "text-anchor": "end" }, g0, S[0].name);
    el("text", { class: "bv-chart__reflabel", x: x0, y: fs * 0.4 }, g0, S[1].name);
    const sz = S[2]?.values.map((x) => x ?? 0); const mx = Math.max(...(sz || [1]), 1);
    H(h + fs * 0.8);
    L.forEach((lab, i) => {
      if (S[0].values[i] == null || S[1].values[i] == null) return;
      const g = pt(i, g0, `${lab}: ${S[0].name} ${f(S[0].values[i])}, ${S[1].name} ${f(S[1].values[i])}${sz ? `, ${S[2].name} ${f(sz[i])}` : ""}`, "1");
      el("circle", { class: "bv-chart__bar", cx: r2(SX(S[0].values[i])), cy: r2(Y(S[1].values[i])), r: r2(fs * (sz ? 0.35 + 0.9 * Math.sqrt(sz[i] / mx) : 0.45)) }, g);
    });
    refs(Y, x0, x1);
    return [];
  }
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / (Math.max(...L.map((s) => s.length)) * fs * 0.6 + fs)))));
  L.forEach((lab, i) => { if (i % every === 0) { el("text", { class: "bv-chart__tick", x: r2(X(i)), y: bot + fs * 1.7, "text-anchor": "middle" }, g0, lab); } });
  if (type === "line" || type === "area") {
    S.forEach((s, j) => {
      const gs = el("g", { class: "bv-chart__s", "data-c": cOf(j) }, g0);
      const idx = L.map((_, i) => i).filter((i) => s.values[i] != null);
      const yy = (/** @type {number} */ i) => Y(stacked ? hi0[j][i] : /** @type {number} */ (s.values[i]));
      const d = idx.map((i, k) => `${k ? "L" : "M"}${r2(X(i))} ${r2(yy(i))}`).join("");
      if (type === "area") {
        const back = stacked ? idx.slice().reverse().map((i) => `L${r2(X(i))} ${r2(Y(lo0[j][i]))}`).join("") : `L${r2(X(idx[idx.length - 1]))} ${r2(Y(0))}L${r2(X(idx[0]))} ${r2(Y(0))}`;
        el("path", { class: "bv-chart__area", d: `${d}${back}Z` }, gs);
      }
      el("path", { class: "bv-chart__line", d }, gs);
      legend.push({ name: s.name, c: cOf(j) });
    });
  } else if (bars) {
    if (type === "waterfall") legend = [{ name: o.upLabel || "Increase", c: "good" }, { name: o.downLabel || "Decrease", c: "bad" }, { name: o.totalLabel || "Total", c: "neutral" }];
    else S.forEach((s, j) => legend.push({ name: s.name, c: cOf(j) }));
  }
  L.forEach((lab, i) => {
    const g = pt(i, g0, type === "waterfall" ? `${lab}: ${f(S[0].values[i])}` : tipOf(i));
    const c0 = type === "line" || type === "area" ? X(i) - (i === 0 ? 0 : pw / (n - 1) / 2) : x0 + i * bw;
    const cw = type === "line" || type === "area" ? (n === 1 ? pw : (i === 0 || i === n - 1 ? 0.5 : 1) * (pw / (n - 1))) : bw;
    el("rect", { class: "bv-chart__hit", x: r2(c0), y: top, width: r2(cw), height: r2(bot - top) }, g);
    if (type === "line" || type === "area") S.forEach((s, j) => { if (s.values[i] != null) el("circle", { class: "bv-chart__dot", "data-c": cOf(j), cx: r2(X(i)), cy: r2(Y(stacked ? hi0[j][i] : s.values[i])), r: r2(fs * 0.3) }, g); });
    else if (type === "waterfall") {
      const total = D.total[i]; const v = S[0].values[i] ?? 0; const c = total ? "neutral" : v < 0 ? "bad" : "good";
      el("rect", { class: "bv-chart__bar", "data-c": c, x: r2(x0 + i * bw + bw * 0.15), y: r2(Y(hi0[0][i])), width: r2(bw * 0.7), height: r2(Math.max(Y(lo0[0][i]) - Y(hi0[0][i]), 1)) }, g);
    } else {
      const inner = bw * 0.7; const per = stacked ? inner : inner / S.length;
      S.forEach((s, j) => {
        const v = s.values[i]; if (v == null) return;
        const a = stacked ? lo0[j][i] : Math.min(0, v); const b = stacked ? hi0[j][i] : Math.max(0, v);
        const bx = x0 + i * bw + bw * 0.15 + (stacked ? 0 : j * per);
        el("rect", { class: "bv-chart__bar", "data-c": cOf(j), x: r2(bx), y: r2(Y(b)), width: r2(Math.max(per - (stacked ? 0 : fs * 0.1), 1)), height: r2(Math.max(Y(a) - Y(b), 1)), rx: r2(fs * 0.15) }, g);
        const t = s.targets[i]; if (t != null) el("line", { class: "bv-chart__target", x1: r2(bx - fs * 0.15), x2: r2(bx + per + fs * 0.05), y1: r2(Y(t)), y2: r2(Y(t)) }, g);
      });
    }
  });
  refs(Y, x0, x1);
  return legend;
}
