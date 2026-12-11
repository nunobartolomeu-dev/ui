// Demo glue for charts.html: wires now (before the first paint, so the tables are swapped for charts without a layout shift), logs bv:select from the clickable chart, and draws one chart from "fetched" data with bvChart().
window.bvWire();
document.addEventListener("bv:select", (e) => {
  if (e.detail.kind !== "chart") return;
  document.getElementById("chart-log").textContent = `bv:select ${e.detail.label}, selected: ${e.detail.rows.join(", ") || "none"}`;
});
const fetched = { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], series: [{ name: "Sessions", values: [120, 180, 150, 210, 260, 340, 290] }] };
window.bvChart(document.getElementById("fetched"), { type: "bar", caption: "Sessions per day (from bvChart)", labels: fetched.labels, series: fetched.series, highlight: "Sat" });
