// Demo glue for data.html: a 200-row table, the state switcher, and a log of the bv:* events the data parts emit.
const REGIONS = ["Portugal", "Spain", "Brazil", "Russia", "United Kingdom"];
const body = document.getElementById("big-body");
for (let i = 1; i <= 200; i++) {
  const tr = document.createElement("tr");
  const day = String((i * 7) % 28 + 1).padStart(2, "0"); const month = String((i * 5) % 12 + 1).padStart(2, "0");
  const cells = [
    [`Player ${i}`], [REGIONS[(i * 3) % REGIONS.length]],
    ["", { bvFormat: "date", value: `2026-${month}-${day}` }],
    [String((i * 379) % 1000)],
    ["", { bvFormat: "currency", currency: "EUR", value: String(((i * 2711) % 9000) / 10) }],
  ];
  for (const [txt, data] of cells) { const td = document.createElement("td"); td.textContent = txt; Object.assign(td.dataset, data); tr.append(td); }
  tr.dataset.id = `p${i}`;
  body.append(tr);
}

const demo = document.getElementById("state-demo");
const log = (id, msg) => { document.getElementById(id).textContent = msg; };
document.getElementById("state-pick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-state]"); if (!b) return;
  if (b.dataset.state) demo.dataset.bvState = b.dataset.state; else demo.removeAttribute("data-bv-state");
  log("state-log", b.dataset.state ? `State: ${b.dataset.state}` : "State: content");
});
document.addEventListener("bv:retry", (e) => { log("state-log", `bv:retry, reference ${e.detail.reference}`); if (e.target === demo) demo.dataset.bvState = "loading"; });
document.addEventListener("bv:action", (e) => log("state-log", `bv:action "${e.detail.label}"`));
const table = document.getElementById("big");
table.addEventListener("bv:sort", (e) => log("table-log", `bv:sort ${e.detail.column} ${e.detail.direction}`));
table.addEventListener("bv:filter", (e) => log("table-log", `bv:filter "${e.detail.value}", ${e.detail.count} rows`));
table.addEventListener("bv:select", (e) => log("table-log", `bv:select ${e.detail.label}`));
