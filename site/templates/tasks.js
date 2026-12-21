// Dense task screens (Today with a week strip and swipe, Agenda with filter chips, Task detail with property rows). Mock data; the kit parts do the work.
const TODAY = "2026-12-21";
const TOPIC = { Home: "#e76f51", Health: "#2a9d8f", Work: "#4361ee", Money: "#e9c46a", Family: "#b5179e" };
// [id, title, due (YYYY-MM-DD), time, topic, labels, repeat, needsOk, done]
const TASKS = [
  [16, "Call the plumber", "2026-12-19", "", "Home", [], false, false, false],
  [12, "Call the bank about the card", "2026-12-01", "", "Money", ["admin"], false, true, false],
  [11, "Fix the tap", "2026-12-12", "", "Home", [], false, false, false],
  [1, "Water the plants", TODAY, "08:00", "Home", [], true, false, true],
  [2, "Take vitamins (morning)", TODAY, "09:00", "Health", ["habit"], true, false, false],
  [3, "Take vitamins (night)", TODAY, "21:30", "Health", ["habit"], true, false, false],
  [5, "Stretch", TODAY, "", "Health", [], true, false, false],
  [6, "Journal", TODAY, "22:00", "Family", [], true, false, false],
  [8, "Change the sheets and put the old ones in the wash before the weekend", TODAY, "", "Home", [], true, false, false],
  [10, "Change toothbrush", TODAY, "", "Health", [], false, false, false],
  [13, "Rui's birthday: buy a present", TODAY, "", "Family", ["gift"], false, false, false],
  [14, "Send the invoice", TODAY, "17:00", "Work", ["billing"], false, true, false],
  [15, "Plan the sprint", "2026-12-22", "10:00", "Work", [], false, false, false],
  [17, "Dentist", "2026-12-22", "15:30", "Health", [], false, false, false],
  [18, "Renew the car insurance", "2026-12-23", "", "Money", ["admin"], false, false, false],
  [19, "Gift wrapping", "2026-12-24", "", "Family", ["gift"], false, false, false],
  [20, "Christmas dinner", "2026-12-25", "13:00", "Family", [], false, false, false],
  [21, "Take out the recycling", "2026-12-26", "", "Home", [], true, false, false],
];
const $ = (s) => document.querySelector(s);
const dt = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const NOW = dt(TODAY);
const fmt = (s, kind) => kind === "wd" ? window.bvFormat("date", dt(s), { locale: "en-GB", dateStyle: "weekdayLong" }).split(" ")[0] : window.bvFormat("date", dt(s), { locale: "en-GB", dateStyle: kind === "long" ? "weekdayLong" : "weekday" });
const days = (s) => Math.round((dt(s) - dt(TODAY)) / 864e5);
const rel = (s) => (days(s) === 0 ? "Today" : days(s) === 1 ? "Tomorrow" : days(s) < 0 ? window.bvFormat("late", dt(s), { now: NOW, locale: "en" }) : fmt(s, "short"));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const rowHtml = (t, view) => {
  const [, title, due, time, topic, labels, repeat, ok, done] = t;
  const state = done ? "done" : due < TODAY ? "overdue" : "due";
  const when = state === "overdue" ? rel(due) : view === "agenda" ? "" : "";
  const meta = [
    when && `<span class="bv-row__date">${esc(when)}</span>`,
    `<span class="bv-row__topic"><span class="bv-dot" data-color="${TOPIC[topic]}"></span>${esc(topic)}</span>`,
    ...labels.map((l) => `<span>#${esc(l)}</span>`),
    repeat && `<span aria-label="Repeats"><svg><use href="#i-repeat"/></svg></span>`,
    ok && `<span aria-label="Needs your OK"><svg><use href="#i-lock"/></svg></span>`,
  ].filter(Boolean).join("");
  return `<li class="bv-row" data-state="${state}" data-topic="${topic}">
    <button class="bv-row__tick" type="button" aria-pressed="${done}" aria-label="${done ? "Mark not done" : "Mark done"}: ${esc(title)}"></button>
    <a class="bv-row__main" href="#task"><span class="bv-row__title">${esc(title)}</span><span class="bv-row__meta">${meta}</span></a>
    ${time ? `<span class="bv-row__end">${time}</span>` : ""}
  </li>`;
};
const fold = (title, list, { open = true, danger = false, view = "today" } = {}) => list.length ? `<details class="bv-fold" ${open ? "open" : ""}>
  <summary class="bv-fold__head ${danger ? "bv-fold__head--danger" : ""}"><span class="bv-fold__title">${title}</span><span class="bv-fold__count">${list.length}</span></summary>
  <ul class="bv-rows">${list.map((t) => rowHtml(t, view)).join("")}</ul></details>` : "";

document.addEventListener("DOMContentLoaded", () => {
const strip = $("#strip").bvDayStrip;
const marked = () => [...new Set(TASKS.filter((t) => !t[8]).map((t) => t[2]))].filter((d) => d >= TODAY);
const renderDay = () => {
  const day = strip.value;
  const mine = TASKS.filter((t) => t[2] === day);
  const overdue = day === TODAY ? TASKS.filter((t) => t[2] < TODAY && !t[8]) : [];
  const open = mine.filter((t) => !t[8]);
  const done = mine.filter((t) => t[8]);
  $("#day").innerHTML = fold("Overdue", overdue, { danger: true }) + fold(day === TODAY ? "Today" : rel(day), open) + fold("Done", done, { open: false }) +
    (!overdue.length && !mine.length ? `<div class="bv-empty"><h3 class="bv-empty__title">Nothing planned</h3><p>Swipe sideways for another day.</p></div>` : "");
  const total = mine.length + overdue.length;
  $("#day-title").textContent = day === TODAY ? "Today" : Math.abs(days(day)) === 1 ? rel(day).replace(/^./, (c) => c.toUpperCase()) : fmt(day, "wd");
  $("#day-sub").textContent = `${fmt(day, "long")}${total ? ` · ${done.length} of ${total} done` : ""}`;
  $("#to-today").hidden = day === TODAY;
};
const renderAgenda = () => {
  const f = $("#filters").querySelector("[aria-pressed=true]").dataset.value;
  const open = TASKS.filter((t) => !t[8] && t[2] >= TODAY);
  for (const k of ["all", ...Object.keys(TOPIC)]) $(`#n-${k}`).textContent = k === "all" ? open.length : open.filter((t) => t[4] === k).length;
  let html = "";
  for (let i = 0; i < 7; i++) {
    const d = add(TODAY, i); const list = open.filter((t) => t[2] === d && (f === "all" || t[4] === f));
    html += fold(`${rel(d) === fmt(d, "short") ? "" : `${rel(d)}, `}${fmt(d, "short")}`, list, { view: "agenda" });
  }
  $("#agenda-list").innerHTML = html || `<div class="bv-empty"><h3 class="bv-empty__title">Nothing here</h3></div>`;
};

// events: the strip tells which day was picked, the swipe area steps it, the chips filter
strip.mark(marked());
$("#strip").addEventListener("bv:select", renderDay);
$("#to-today").addEventListener("click", () => strip.today(true));
$("#filters").addEventListener("bv:select", renderAgenda);
document.addEventListener("click", (e) => {
  const tick = e.target.closest(".bv-row__tick"); if (!tick) return;
  const row = tick.closest(".bv-row"); const id = row.querySelector(".bv-row__title")?.textContent; const t = TASKS.find((x) => x[1] === id);
  if (t) { t[8] = !t[8]; renderDay(); renderAgenda(); strip.mark(marked()); return; } // the detail page's steps are plain rows
  const on = tick.getAttribute("aria-pressed") !== "true"; tick.setAttribute("aria-pressed", String(on)); row.dataset.state = on ? "done" : "due";
});

// tickless rows and the field: the ⋯ button, Add topic and Save talk back with toasts
document.addEventListener("click", (e) => {
  const more = e.target.closest(".bv-row__more"); if (more) window.bvToast(`${more.getAttribute("aria-label")} opened`, { timeout: 2500 });
  if (e.target.closest("#add-topic")) window.bvToast("Add topic", { timeout: 2500 });
  if (e.target.closest("#save")) window.bvToast("Saved", { type: "success", timeout: 2500 });
});
// views by hash
const views = ["today", "agenda", "map", "task"];
const show = () => {
  const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "today";
  scrollTo(0, 0);
  for (const s of document.querySelectorAll("[data-view]")) s.hidden = s.dataset.view !== v;
  for (const a of document.querySelectorAll("[data-view-link]")) { if (a.dataset.viewLink === v || (v === "task" && a.dataset.viewLink === "task")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
};
addEventListener("hashchange", show);
renderDay(); renderAgenda(); show();
});
