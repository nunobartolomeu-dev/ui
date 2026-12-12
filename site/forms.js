// Demo wiring for the form template: the kit validates; the page only decides what happens on a valid submit.
const form = document.getElementById("demo-form");
const out = document.getElementById("demo-form-out");
form.addEventListener("submit", (e) => { if (e.defaultPrevented) return; e.preventDefault(); out.textContent = "Saved."; }); // the kit stopped it when fields have problems
form.addEventListener("bv:continue", (e) => { e.preventDefault(); out.textContent = `Saved with ${e.detail.problems} problems.`; });
form.addEventListener("input", () => { out.textContent = ""; });
form.addEventListener("bv:invalid", () => { out.textContent = ""; }); // a submit with problems must not leave an old "Saved." on screen

bvLangPicker(document.getElementById("st-lang-pick"), { label: "Language", value: "pt", options: [{ value: "pt", label: "Português" }, { value: "en", label: "English", flag: "gb" }, { value: "es", label: "Español" }] });
