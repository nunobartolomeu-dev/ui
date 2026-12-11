// Table template: search, sort, select with a bulk bar, and a pager. All of it comes from attributes on .bv-datatable (see bv.js).
// Data comes from bv-mock.js. For real data:  const people = await (await fetch("/api/people")).json();
(async () => {
  const m = window.bvMock; m.apply();
  const slot = document.getElementById("slot");
  try {
    const people = await m.get("people");
    // the table is built whole and inserted once: bv.js wires markup the moment it appears
    slot.innerHTML = `<div class="bv-datatable" data-sortable data-filter data-selectable data-page-size="8" data-filter-label="${m.esc(m.t("filter"))}" data-selected-label="${m.esc(m.t("selected"))}" data-none-label="${m.esc(m.t("none"))}" data-prev-label="${m.esc(m.t("prev"))}" data-next-label="${m.esc(m.t("next"))}" data-clear-label="${m.esc(m.t("clear"))}">
      <div class="bv-datatable__bulk" hidden><button class="bv-btn" type="button">${m.esc(m.t("export"))}</button><button class="bv-btn bv-btn--danger" type="button">${m.esc(m.t("remove"))}</button></div>
      <div class="bv-table-wrap"><table class="bv-table"><thead><tr><th>${m.esc(m.t("col_name"))}</th><th>${m.esc(m.t("col_role"))}</th><th>${m.esc(m.t("col_joined"))}</th><th>${m.esc(m.t("col_score"))}</th></tr></thead><tbody>${people.map((p) => `<tr data-id="${p.id}"><td>${m.esc(p.name)}</td><td>${m.esc(m.t(`role_${p.role}`))}</td><td data-bv-format="date" data-value="${p.joined}">${p.joined}</td><td>${p.score}</td></tr>`).join("")}</tbody></table></div></div>`;
    delete slot.dataset.bvState;
    window.bvWire(); // wire the new markup now, before the next paint (no layout shift)
    document.getElementById("total").textContent = m.t("of_total", { n: people.length });
  } catch {
    slot.dataset.bvState = "error";
  }
})();
