/*! Bona Vulpes UI data module: formatting (data-bv-format, bvFormat), four states (data-bv-state), stat verdict + spark, data tables, charts.
   Load AFTER bv.js, only on pages that use these parts (README "Data module"). Everything is wired like the core: now and for markup added later. */
import { format, bvLocale } from "./format.js";
import { draw } from "./charts.js";
/** @typedef {import("./bv.js").BvSelectDetail} BvSelectDetail */
const g = /** @type {any} */ (window);
const kit = g.bvKit;
const { emit, text, icon, up, mk, ext, keepFocus } = kit;
// ---- data: formatting by attribute, four states, stat spark + verdict, data tables ----
export const bvFormat = format;
g.bvFormat = format;
const FMT = "[data-bv-format]";
/** @type {WeakMap<Element, string>} */
const rawVal = new WeakMap();
/** data-bv-format="currency" data-currency="EUR" data-value="48200" [data-notation=compact] [data-decimals] [data-signed] [data-locale]: the text becomes the formatted value. */
const fmtEl = (/** @type {HTMLElement} */ el) => {
  const d = el.dataset;
  if (!rawVal.has(el)) rawVal.set(el, d.value ?? text(el));
  const out = format(/** @type {any} */ (d.bvFormat), d.value ?? rawVal.get(el), { locale: d.locale, currency: d.currency, decimals: d.decimals === undefined ? undefined : Number(d.decimals), notation: /** @type {any} */ (d.notation), signed: "signed" in d, dateStyle: /** @type {any} */ (d.dateStyle) });
  if (el.textContent !== out) el.textContent = out;
};

// ---- four states: data-bv-state="loading|empty|error|noaccess|readonly" on any container ----
// loading = the content stays and is painted as skeleton shapes (CSS), inert; empty/error/noaccess hide the content (CSS) and show a generated panel;
// readonly keeps the content and adds a note. Texts: data-empty-title|text|action, data-error-title|text|action|ref, data-noaccess-title|text|who,
// data-readonly-text|who, data-loading-text; elements marked data-bv-edit go inert in readonly. Retry button -> bv:retry, empty action -> bv:action.
const STATE_ICON = {
  empty: [["path", { d: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5" }]],
  error: [["path", { d: "M12 3L2 20h20z" }], ["path", { d: "M12 10v5M12 17.5v.1" }]],
  noaccess: [["rect", { x: 5, y: 11, width: 14, height: 9, rx: 2 }], ["path", { d: "M8 11V8a4 4 0 018 0v3" }]],
  signedout: [["circle", { cx: 12, cy: 8, r: 4 }], ["path", { d: "M4 21c0-4 3.5-6 8-6s8 2 8 6" }]],
};
const STATE_TEXT = { loading: ["Loading"], empty: ["Nothing here yet"], error: ["Something went wrong", "We could not load this. Try again in a moment."], noaccess: ["You do not have access"], signedout: ["You are signed out", "Sign in to see this."], readonly: ["You can view this, but not edit it."] };
const setState = (/** @type {HTMLElement} */ el) => {
  const hand = keepFocus(el); const had = document.activeElement;
  paintState(el);
  // the new panel's button, else (some parts went read-only) the next part that still works, else the box
  const rest = had?.isConnected ? [...el.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex='0']")].filter((x) => had.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING) : [];
  hand([el.querySelector(":scope > .bv-state [data-bv-state-action]"), ...rest]);
};
const paintState = (/** @type {HTMLElement} */ el) => {
  el.querySelector(":scope > .bv-state")?.remove();
  const s = el.dataset.bvState;
  const loading = s === "loading";
  for (const c of el.children) c.toggleAttribute("inert", loading);
  for (const c of el.querySelectorAll("[data-bv-edit]")) c.toggleAttribute("inert", s === "readonly");
  if (s) el.setAttribute("aria-busy", String(loading)); else el.removeAttribute("aria-busy");
  if (!s || !(s in STATE_TEXT)) return;
  const d = /** @type {Record<string, string>} */ (el.dataset);
  const [title, body] = STATE_TEXT[s];
  const line = (/** @type {string} */ t, cls = "") => { const p = document.createElement("p"); if (cls) p.className = cls; p.textContent = t; return p; };
  const p = document.createElement("div");
  p.className = loading ? "bv-state bv-sr-only" : s === "readonly" ? "bv-state bv-state--note" : "bv-state bv-empty";
  p.setAttribute("role", s === "error" ? "alert" : "status");
  if (STATE_ICON[s]) { const i = document.createElement("span"); i.className = "bv-empty__icon"; i.append(icon(STATE_ICON[s])); p.append(i); }
  const main = (s === "readonly" ? d.readonlyText : d[`${s}Title`]) || title;
  if (s === "readonly") p.append(line(main), ...(d.readonlyWho ? [line(d.readonlyWho)] : []));
  else if (loading) p.textContent = d.loadingText || title;
  else {
    p.append(line(main, "bv-empty__title"));
    const more = d[`${s}Text`] || body;
    if (more) p.append(line(more));
    if (s === "noaccess" && d.noaccessWho) p.append(line(d.noaccessWho));
    if (s === "error") p.append(line(`${d.errorRefLabel || "Reference"}: ${d.errorRef || Date.now().toString(36).slice(-6).toUpperCase()}`, "bv-state__ref"));
    const label = s === "error" ? d.errorAction || "Try again" : s === "empty" ? d.emptyAction : s === "signedout" ? d.signedoutAction : "";
    if (label) { const b = document.createElement("button"); b.type = "button"; b.className = `bv-btn${s === "error" ? " bv-btn--primary" : ""}`; b.dataset.bvStateAction = s; b.textContent = label; p.append(b); }
  }
  if (s === "readonly") el.prepend(p); else el.append(p);
};
document.addEventListener("click", (e) => {
  const b = up(e, "[data-bv-state] > .bv-state [data-bv-state-action]"); if (!b) return;
  const box = b.closest("[data-bv-state]");
  if (b.dataset.bvStateAction === "error") emit(box, "retry", { state: "error", reference: text(b.parentElement.querySelector(".bv-state__ref")).split(": ").pop() });
  else emit(box, "action", { state: b.dataset.bvStateAction, label: text(b) });
});

// ---- stat: [data-judgement] gets its verdict as a word; .bv-spark[data-values="3,5,4"] is drawn as an SVG line (aria-hidden) plus a text summary ----
const VERDICT = { good: "Good", bad: "Bad", neutral: "Neutral" };
const statWire = (/** @type {HTMLElement} */ s) => {
  const dl = /** @type {HTMLElement} */ (s.querySelector(".bv-stat__delta"));
  if (!dl || dl.querySelector(".bv-stat__verdict")) return;
  const v = document.createElement("span"); v.className = "bv-stat__verdict"; v.textContent = dl.dataset.verdict || VERDICT[s.dataset.judgement] || ""; dl.append(v);
};
const spark = (/** @type {HTMLElement} */ el) => {
  el.replaceChildren();
  const v = (el.dataset.values || "").split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);
  if (v.length < 2) return;
  const lo = Math.min(...v); const hi = Math.max(...v); const W = 100; const H = 28; const pad = 2;
  const pts = v.map((n, i) => `${(i * W / (v.length - 1)).toFixed(1)} ${(H - pad - (n - lo) / (hi - lo || 1) * (H - 2 * pad)).toFixed(1)}`);
  const line = `M${pts.join("L")}`;
  const svg = icon([["path", { class: "bv-spark__area", d: `${line}L${W} ${H}L0 ${H}Z` }], ["path", { class: "bv-spark__line", d: line }]]);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("preserveAspectRatio", "none"); svg.removeAttribute("fill"); svg.removeAttribute("stroke");
  const f = (/** @type {number} */ n) => format("number", n, { locale: el.dataset.locale, notation: "compact" });
  const sum = document.createElement("span"); sum.className = "bv-sr-only";
  sum.textContent = el.dataset.summary || `${el.dataset.label || "Trend"}: ${v.length} points, from ${f(v[0])} to ${f(v[v.length - 1])}, low ${f(lo)}, high ${f(hi)}`;
  el.append(svg, sum);
};

// ---- data table: <div class="bv-datatable" data-sortable data-filter data-selectable data-page-size="20" data-sticky> around a .bv-table-wrap > table.bv-table ----
// Sort: header buttons (aria-sort, numbers/dates/text by column; th data-type overrides; cells may carry data-sort). Filter: search box. Select: checkbox column +
// .bv-datatable__bulk (author's action buttons; shown with a count while rows are selected). Pager: prev/next + "1-20 of 200". Events: bv:sort, bv:filter, bv:select (kind "rows"), bv:change (kind "page").
const plain = (/** @type {string} */ s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const cellKey = (/** @type {HTMLElement} */ c) => (c ? c.dataset.sort ?? c.dataset.value ?? text(c) : "");
const asNum = (/** @type {string} */ k) => {
  const t = k.replace(/[\s\u00a0\u202f%€$£+]/g, "");
  return t !== "" && /^-?\d{1,3}(,\d{3})+(\.\d+)?$|^-?\d*\.?\d+$/.test(t) ? Number(t.replace(/,/g, "")) : Number.NaN;
};
const DATE = /^\d{4}-\d{2}-\d{2}/;
const dataTable = (/** @type {HTMLElement} */ root) => {
  const d = root.dataset;
  const table = root.querySelector("table"); const body = table.tBodies[0]; const head = table.tHead.rows[0];
  const rows = [...body.rows]; let order = [...rows];
  const sel = "selectable" in d;
  const size = Number(d.pageSize) || 0;
  const coll = new Intl.Collator(bvLocale(d.locale), { numeric: true, sensitivity: "base" });
  /** @type {Map<Element, string>} */
  const hay = new Map(rows.map((r) => [r, plain(r.textContent)]));
  let q = ""; let page = 1; let sortTh = /** @type {HTMLElement | null} */ (null); let dir = "none";
  const box = (/** @type {string} */ label) => { const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("aria-label", label); return i; };
  let all = /** @type {HTMLInputElement | null} */ (null);
  if (sel) {
    const th = mk("th", "bv-datatable__check"); th.scope = "col"; all = box(d.selectAllLabel || "Select all rows"); th.append(all); head.prepend(th);
    rows.forEach((r, n) => { const td = mk("td", "bv-datatable__check"); td.append(box(`${d.selectLabel || "Select row"} ${n + 1}`)); r.prepend(td); });
  }
  const off = sel ? 1 : 0;
  // columns: kind (number/date/text) from th data-type, .bv-num, or the cells; numeric columns get .bv-num (right-aligned, tabular figures)
  const cols = [...head.cells].slice(off).map((th, c) => {
    const keys = rows.map((r) => cellKey(/** @type {HTMLElement} */ (r.cells[c + off]))).filter(Boolean);
    const kind = th.dataset.type || (th.classList.contains("bv-num") || (keys.length && keys.every((k) => !Number.isNaN(asNum(k)))) ? "number" : keys.length && keys.every((k) => DATE.test(k) && !Number.isNaN(Date.parse(k))) ? "date" : "text");
    if (kind === "number") for (const r of [th, ...rows.map((x) => x.cells[c + off])]) r.classList.add("bv-num");
    return { th, kind };
  });
  const sortable = (/** @type {HTMLElement} */ th) => "sortable" in d && !("nosort" in th.dataset) || "sortable" in th.dataset;
  for (const { th } of cols) if (sortable(th)) {
    const b = mk("button", "bv-th-sort"); b.type = "button"; b.append(...th.childNodes); th.append(b); th.setAttribute("aria-sort", "none");
  }
  const tools = mk("div", "bv-datatable__tools");
  /** @type {HTMLInputElement | null} */
  let search = null;
  if ("filter" in d) {
    search = document.createElement("input"); search.type = "search"; search.className = "bv-input"; search.placeholder = d.filterLabel || "Filter"; search.setAttribute("aria-label", search.placeholder); tools.append(search);
    root.prepend(tools);
  }
  const bulk = /** @type {HTMLElement | null} */ (root.querySelector(".bv-datatable__bulk"));
  const count = mk("span", "bv-datatable__count"); count.setAttribute("role", "status");
  if (bulk) {
    const clear = mk("button", "bv-btn bv-btn--ghost", d.clearLabel || "Clear"); clear.type = "button"; clear.dataset.bvClear = "";
    bulk.prepend(count); bulk.append(clear);
  }
  const none = mk("p", "bv-datatable__none", d.noneLabel || "No matching rows"); none.hidden = true; none.setAttribute("role", "status");
  const wrap = root.querySelector(".bv-table-wrap"); wrap.after(none);
  const pager = mk("nav", "bv-pager"); pager.setAttribute("aria-label", d.pagerLabel || "Pages");
  const prev = mk("button", "bv-btn", d.prevLabel || "Previous"); prev.type = "button";
  const next = mk("button", "bv-btn", d.nextLabel || "Next"); next.type = "button";
  const info = mk("span", "bv-pager__info"); info.setAttribute("role", "status");
  pager.append(prev, info, next);
  if (size) root.append(pager);
  const checks = () => rows.map((r) => /** @type {HTMLInputElement} */ (r.querySelector(".bv-datatable__check input")));
  const sync = () => {
    const on = rows.filter((_, i) => checks()[i]?.checked); const shown = rows.filter((r) => !r.hidden);
    if (all) { const n = shown.filter((r) => on.includes(r)).length; all.checked = !!shown.length && n === shown.length; all.indeterminate = n > 0 && n < shown.length; }
    if (bulk) { bulk.hidden = !on.length; count.textContent = `${format("number", on.length, { locale: d.locale })} ${d.selectedLabel || "selected"}`; }
    return on;
  };
  const render = () => {
    const vis = order.filter((r) => !q || hay.get(r).includes(q));
    const pages = size ? Math.max(1, Math.ceil(vis.length / size)) : 1;
    page = Math.min(page, pages);
    const show = new Set(size ? vis.slice((page - 1) * size, page * size) : vis);
    for (const r of rows) r.hidden = !show.has(r);
    none.hidden = vis.length > 0;
    if (size) {
      const from = vis.length ? (page - 1) * size + 1 : 0; const n = (/** @type {number} */ v) => format("number", v, { locale: d.locale });
      info.textContent = `${n(from)}–${n(Math.min(vis.length, page * size))} ${d.ofLabel || "of"} ${n(vis.length)}`;
      const hand = keepFocus(pager); prev.disabled = page <= 1; next.disabled = page >= pages; hand([]); // the pager itself: the opposite button would undo the step on a second Enter
    }
    sync();
    return vis.length;
  };
  const sortBy = (/** @type {HTMLElement} */ th) => {
    dir = sortTh === th ? { none: "ascending", ascending: "descending", descending: "none" }[dir] : "ascending";
    for (const c of cols) c.th.setAttribute("aria-sort", c.th === th && dir !== "none" ? dir : "none");
    sortTh = dir === "none" ? null : th;
    const c = cols.findIndex((x) => x.th === th) + off; const kind = cols[c - off].kind; const k = dir === "descending" ? -1 : 1;
    const key = (/** @type {any} */ r) => cellKey(/** @type {HTMLElement} */ (r.cells[c]));
    order = dir === "none" ? [...rows] : [...rows].sort((a, b) => k * (kind === "number" ? asNum(key(a)) - asNum(key(b)) || 0 : kind === "date" ? Date.parse(key(a)) - Date.parse(key(b)) || 0 : coll.compare(key(a), key(b))));
    body.append(...order); page = 1; render();
    emit(root, "sort", { column: text(th), index: c - off, direction: dir });
  };
  root.addEventListener("click", (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    const sb = t.closest(".bv-th-sort"); if (sb) return sortBy(/** @type {HTMLElement} */ (sb.closest("th")));
    if (t.closest("[data-bv-clear]")) { for (const c of checks()) c.checked = false; sync(); return emit(root, "select", { kind: "rows", value: "0", label: count.textContent, rows: [] }); }
    if (t === prev || t === next) { page += t === next ? 1 : -1; render(); emit(root, "change", { kind: "page", value: page, name: d.name || "" }); }
  });
  root.addEventListener("change", (e) => {
    const c = /** @type {HTMLInputElement} */ (e.target);
    if (c.closest(".bv-datatable__check") === null) return;
    if (c === all) for (const r of rows) if (!r.hidden) /** @type {HTMLInputElement} */ (r.querySelector(".bv-datatable__check input")).checked = c.checked;
    const on = sync();
    emit(root, "select", { kind: "rows", value: String(on.length), label: count.textContent || `${on.length}`, rows: on.map((r) => r.dataset.id ?? String(rows.indexOf(r))) });
  });
  if (search) {
    search.addEventListener("input", () => { q = plain(search.value.trim()); page = 1; emit(root, "filter", { value: search.value, count: render() }); });
    search.addEventListener("keydown", (e) => { if (e.key === "Escape" && search.value) { e.preventDefault(); search.value = ""; search.dispatchEvent(new Event("input")); } });
  }
  render();
  root.dataset.bvReady = ""; // CSS stops reserving the space of what was just added
};
ext("format", FMT, fmtEl, (r, t) => {
  if (r.attributeName === "lang" && t === document.documentElement) { for (const el of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll(FMT))) fmtEl(el); return true; }
  if (r.type === "attributes" && (r.attributeName === "data-currency" || r.attributeName === "data-bv-format") && t.matches(FMT)) { fmtEl(t); return true; }
  return false;
});
ext("stat", ".bv-stat[data-judgement]", statWire);
ext("spark", ".bv-spark[data-values]", spark, (r, t) => { if (r.attributeName !== "data-values") return false; spark(t); return true; });
ext("datatable", ".bv-datatable", dataTable);

// ---- charts: <figure class="bv-chart" data-type="line|area|bar|ranked|donut|spark|heat|waterfall|funnel|gauge|scatter"> around a <table> (see README "Charts") ----
// First column = labels, header row = series. Options: data-stacked|percent|select|highlight="Label"|refs="Goal=500, Average=320"|format|currency|decimals|axis="time"|max|target
// (th data-c = series colour, tr data-c = row colour, tr data-total = waterfall total, td data-target = target tick). The table stays as the accessible text and the
// "View as table" view; marks with data-select are buttons and emit bv:select {kind: "chart", value, label, rows: selected labels}.
const OPTS = ["format", "currency", "decimals", "locale", "axis", "max", "target", "highlight", "refs", "otherLabel", "totalLabel", "upLabel", "downLabel"];
/** @type {WeakMap<HTMLElement, any>} */
const charts = new WeakMap();
const num = (/** @type {string | undefined} */ v) => { const n = v === undefined || v === "" ? Number.NaN : Number(v); return Number.isFinite(n) ? n : null; };
const chartData = (/** @type {HTMLElement} */ fig, /** @type {Set<string>} */ sel) => {
  const t = fig.querySelector("table"); const d = fig.dataset;
  const heads = [.../** @type {HTMLTableRowElement} */ (t.tHead.rows[0]).cells].slice(1); const rows = [...t.tBodies[0].rows];
  /** @type {Record<string, any>} */
  const o = { select: "select" in d, stacked: "stacked" in d, percent: "percent" in d };
  for (const k of OPTS) if (d[k] !== undefined) o[k] = d[k];
  o.decimals = d.decimals === undefined ? undefined : Number(d.decimals);
  o.refs = (d.refs || "").split(",").map((r) => { const i = r.lastIndexOf("="); return { label: r.slice(0, i).trim(), value: Number(r.slice(i + 1)) }; }).filter((r) => r.label && Number.isFinite(r.value));
  return {
    type: d.type || "bar", sel, o, caption: text(fig.querySelector("figcaption") || fig),
    labels: rows.map((r) => text(r.cells[0])), rowC: rows.map((r) => r.dataset.c), total: rows.map((r) => "total" in r.dataset),
    series: heads.map((h, j) => ({ name: text(h), c: h.dataset.c || d.c, values: rows.map((r) => { const k = asNum(cellKey(r.cells[j + 1])); return Number.isNaN(k) ? null : k; }), targets: rows.map((r) => num(r.cells[j + 1].dataset.target)) })),
  };
};
/** Before a chart is drawn again: the focused point (or its button) hands the focus to the same one in the new drawing. */
const keepPoint = (/** @type {HTMLElement} */ fig) => {
  const hand = keepFocus(fig); const at = /** @type {SVGElement | null} */ (document.activeElement);
  const sel = at?.matches(".bv-chart__pt") ? `.bv-chart__pt[data-i="${at.dataset.i}"]${at.dataset.c ? `[data-c="${at.dataset.c}"]` : ""}` : ".bv-chart__head button";
  return () => hand([fig.querySelector(sel), fig.querySelector(".bv-chart__pt[tabindex]")]);
};
const chartRender = (/** @type {HTMLElement} */ fig) => {
  const st = charts.get(fig); const leg = /** @type {HTMLElement} */ (fig.querySelector(".bv-chart__legend"));
  const D = chartData(fig, st.sel); st.w = st.plot.clientWidth;
  const hand = keepPoint(fig); const items = draw(fig, D); st.labels = D.labels; hand();
  leg.replaceChildren(...items.map((i) => { const li = mk("li", "bv-chart__key"); const sw = mk("span", "bv-chart__swatch"); sw.dataset.c = i.c; sw.setAttribute("aria-hidden", "true"); li.append(sw, i.name + (i.value ? ` ${i.value}` : "")); return li; }));
  leg.hidden = !items.length;
};
const chartWire = (/** @type {HTMLElement} */ fig) => {
  const table = fig.querySelector("table"); if (!table) return;
  if (!charts.has(fig)) {
    const d = fig.dataset; const plot = mk("div", "bv-chart__plot"); const leg = mk("ul", "bv-chart__legend"); const wrap = mk("div", "bv-chart__table");
    table.classList.add("bv-table"); const tw = mk("div", "bv-table-wrap"); table.replaceWith(wrap); tw.append(table); wrap.append(tw);
    const cap = fig.querySelector("figcaption"); const head = mk("div", "bv-chart__head"); const btn = mk("button", "bv-btn bv-btn--sm bv-chart__toggle", d.tableLabel || "View as table");
    btn.type = "button"; btn.setAttribute("aria-pressed", "false"); head.append(...(cap ? [cap] : []), ...(d.type === "spark" ? [] : [btn])); leg.hidden = true;
    fig.prepend(head); fig.append(plot, leg, wrap); fig.dataset.bvChart = "";
    const st = { plot, sel: new Set(), w: 0, raf: 0 }; charts.set(fig, st);
    btn.addEventListener("click", () => { const on = fig.dataset.view !== "table"; if (on) fig.dataset.view = "table"; else delete fig.dataset.view; btn.setAttribute("aria-pressed", String(on)); btn.textContent = on ? d.chartLabel || "View as chart" : d.tableLabel || "View as table"; if (!on) chartRender(fig); });
    const later = () => { cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(() => chartRender(fig)); };
    new ResizeObserver(() => { if (plot.clientWidth && plot.clientWidth !== st.w) later(); }).observe(plot);
    new MutationObserver(later).observe(table, { childList: true, subtree: true, characterData: true });
    const pick = (/** @type {HTMLElement} */ g) => {
      const label = st.labels[Number(g.dataset.i)];
      if (st.sel.has(label)) st.sel.delete(label); else st.sel.add(label);
      g.classList.toggle("is-on", st.sel.has(label)); g.setAttribute("aria-pressed", String(st.sel.has(label)));
      emit(fig, "select", { kind: "chart", value: label, label, rows: [...st.sel] });
    };
    fig.addEventListener("click", (e) => { const g = up(e, ".bv-chart__pt"); if (g && "select" in fig.dataset) pick(g); });
    fig.addEventListener("keydown", (e) => { const g = up(e, ".bv-chart__pt"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  }
  chartRender(fig);
};
/** Draw a chart from data: `el` becomes a .bv-chart whose table is built from `labels` + `series` ([{ name, values, color?, targets? }]); call again to update it.
 * Options as the data-* attributes above, camelCase: { type, caption, labels, series, totals: [indexes], stacked, percent, select, highlight, refs: [{ label, value }], format, currency, ... }. */
export const bvChart = (/** @type {HTMLElement} */ el, /** @type {{ type?: string, caption?: string, labels: string[], series: { name: string, values: (number | null)[], color?: string, targets?: (number | null)[] }[], totals?: number[], refs?: { label: string, value: number }[], [option: string]: any }} */ spec) => {
  const { type = "bar", caption, labels, series, totals = [], refs, ...opts } = spec;
  const hand = keepPoint(el); charts.delete(el); el.className = "bv-chart"; el.replaceChildren(); el.dataset.type = type;
  for (const [k, v] of Object.entries(opts)) if (v !== false && v != null) el.dataset[k] = v === true ? "" : String(v);
  if (refs) el.dataset.refs = refs.map((r) => `${r.label}=${r.value}`).join(", ");
  if (caption) el.append(mk("figcaption", "", caption));
  const t = document.createElement("table"); const hr = t.createTHead().insertRow(); hr.append(mk("th", "", " "), ...series.map((s) => { const th = mk("th", "", s.name); if (s.color) th.dataset.c = s.color; return th; }));
  const b = t.createTBody();
  labels.forEach((l, i) => { const r = b.insertRow(); r.append(mk("th", "", l)); if (totals.includes(i)) r.dataset.total = ""; for (const s of series) { const td = mk("td", "", s.values[i] == null ? "" : String(s.values[i])); if (s.targets?.[i] != null) td.dataset.target = String(s.targets[i]); r.append(td); } });
  el.append(t); chartWire(el); hand();
  if (el.dataset.bvState) setState(el);
  return el;
};
g.bvChart = bvChart;
ext("chart", ".bv-chart[data-type]", chartWire);
// last: the parts above build their controls first, so a chart or table that starts in data-bv-state="loading" gets all of them inert
ext("state", "[data-bv-state]", setState, (r, t) => { if (r.attributeName !== "data-bv-state") return false; setState(t); return true; });
