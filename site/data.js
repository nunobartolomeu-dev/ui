// Demo glue for data.html: the state switcher, and a log of the bv:* events the data parts emit.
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

// Wire now, before the first paint, so the table gets its checkbox column and formatted cells without a layout shift.
window.bvWire();
