// Demo glue for data.html: a log of the bv:* events the data table emits.
const log = (id, msg) => { document.getElementById(id).textContent = msg; };
const table = document.getElementById("big");
table.addEventListener("bv:sort", (e) => log("table-log", `bv:sort ${e.detail.column} ${e.detail.direction}`));
table.addEventListener("bv:filter", (e) => log("table-log", `bv:filter "${e.detail.value}", ${e.detail.count} rows`));
table.addEventListener("bv:select", (e) => log("table-log", `bv:select ${e.detail.label}`));

// Wire now, before the first paint, so the table gets its checkbox column and formatted cells without a layout shift.
window.bvWire();
