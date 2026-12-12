// Demo wiring for the form template: the kit validates; the page only decides what happens on a valid submit.
const form = document.getElementById("demo-form");
const out = document.getElementById("demo-form-out");
form.addEventListener("submit", (e) => { if (e.defaultPrevented) return; e.preventDefault(); out.textContent = "Saved."; }); // the kit stopped it when fields have problems
form.addEventListener("bv:continue", (e) => { e.preventDefault(); out.textContent = `Saved with ${e.detail.problems} problems.`; });
form.addEventListener("input", () => { out.textContent = ""; });
form.addEventListener("bv:invalid", () => { out.textContent = ""; }); // a submit with problems must not leave an old "Saved." on screen

// Page wiring that used to be inline in templates.html
{
  const dedent = (s) => { const L = s.replace(/^\n+|\s+$/g, "").split("\n"); const n = Math.min(...L.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length)); return L.map((l) => l.slice(n)).join("\n"); };
  for (const d of document.querySelectorAll(".doc-screen")) {
    const det = document.createElement("details");
    const sum = document.createElement("summary");
    const pre = document.createElement("pre");
    const c = document.createElement("code");
    sum.textContent = "Show code"; pre.className = "doc-code"; c.textContent = dedent(d.innerHTML); pre.append(c); const body = document.createElement("div"); body.className = "bv-disclosure__body"; body.append(pre); det.className = "bv-disclosure"; det.append(sum, body); d.after(det);
  }
  bvLangPicker(document.getElementById("st-lang-pick"), { label: "Language", value: "pt", options: [{ value: "pt", label: "Português" }, { value: "en", label: "English", flag: "gb" }, { value: "es", label: "Español" }] });
}
