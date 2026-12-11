// Board template: items in status lanes (a bv-grid of columns, each a stack of cards). Phones show one lane under the other.
// Data comes from bv-mock.js. For real data:  const tasks = await (await fetch("/api/tasks")).json();
(async () => {
  const m = window.bvMock; m.apply();
  const lanes = document.getElementById("lanes");
  const LANES = ["todo", "doing", "review", "done"];
  try {
    const tasks = await m.get("tasks");
    lanes.innerHTML = LANES.map((lane) => {
      const mine = tasks.filter((t) => t.status === lane);
      const cards = mine.map((t) => `<article class="bv-card bv-stack"><h3 class="bv-card__title">${m.esc(t.title)}</h3><div class="bv-cluster"><span class="bv-badge">${m.esc(m.t(`tag_${t.tag}`))}</span><span class="bv-avatar bv-avatar--sm" title="${m.esc(m.person(t.person).name)}">${m.esc(m.person(t.person).initials)}</span></div><small>${m.esc(m.t("due"))} <span data-bv-format="date" data-value="${t.due}">${t.due}</span></small></article>`).join("");
      return `<section class="bv-stack" aria-labelledby="lane-${lane}"><h2 class="bv-section-title" id="lane-${lane}">${m.esc(m.t(`lane_${lane}`))} <span class="bv-badge">${mine.length}</span></h2>${cards || `<p class="bv-muted">${m.esc(m.t("empty_lane"))}</p>`}</section>`;
    }).join("");
    delete lanes.dataset.bvState;
    window.bvWire();
  } catch {
    lanes.dataset.bvState = "error";
  }
})();
