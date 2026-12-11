// Detail template: one record, with a facts list, tabs and a history timeline.
// Data comes from bv-mock.js. For real data:  const recipe = await (await fetch(`/api/recipes/${id}`)).json();
(async () => {
  const m = window.bvMock; m.apply();
  const record = document.getElementById("record");
  const BADGE = { published: "bv-badge--success", review: "bv-badge--yellow", draft: "" };
  try {
    const [recipes, history] = await Promise.all([m.get("recipes"), m.get("history")]);
    const r = recipes[0]; const events = history.find((h) => h.record === r.id).events;
    document.getElementById("rec-title").textContent = r.title;
    const st = document.getElementById("rec-status"); st.textContent = m.t(`rs_${r.status}`); if (BADGE[r.status]) st.classList.add(BADGE[r.status]);
    document.getElementById("method").textContent = m.t("method");
    document.getElementById("notes").textContent = m.t("notes");
    const fact = (label, value) => `<ul class="bv-list"><li><div class="bv-list__item"><span class="bv-list__main">${value}<span class="bv-list__sub">${m.esc(m.t(label))}</span></span></div></li></ul>`;
    document.getElementById("facts").innerHTML = [
      fact("fact_course", m.esc(m.t(`course_${r.course}`))), fact("fact_time", m.esc(m.t("min", { n: r.minutes }))), fact("fact_serves", r.serves),
      fact("fact_owner", m.esc(m.person(r.owner).name)), fact("fact_updated", `<span data-bv-format="relative" data-value="${r.updated}">${r.updated}</span>`),
    ].join("");
    document.getElementById("timeline").innerHTML = events.map((e) => `<li><div class="bv-notif"><span class="bv-avatar" aria-hidden="true">${m.esc(m.person(e.person).initials)}</span><span class="bv-notif__body"><span class="bv-notif__text"><b>${m.esc(m.person(e.person).name)}</b> ${m.esc(m.t(`ev_${e.what}`))}</span><span class="bv-notif__time" data-bv-format="relative" data-value="${e.at}">${e.at}</span></span></div></li>`).join("");
    delete record.dataset.bvState;
    window.bvWire();
  } catch {
    record.dataset.bvState = "error";
  }
})();
