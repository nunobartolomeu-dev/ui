// Demo wiring for the form template: the kit validates; the page only decides what happens on a valid submit.
const form = document.getElementById("demo-form");
const out = document.getElementById("demo-form-out");
form.addEventListener("submit", (e) => { e.preventDefault(); out.textContent = "Saved."; });
form.addEventListener("bv:continue", (e) => { e.preventDefault(); out.textContent = `Saved with ${e.detail.problems} problems.`; });
form.addEventListener("input", () => { out.textContent = ""; });
