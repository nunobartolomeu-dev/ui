// Demo for bvIdentity: each button feeds one source's own mock payload through its adapter (a real app gets these from /api/me, supabase.auth.getSession() or /cdn-cgi/access/get-identity).
const AVATAR = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%23ffa649'/%3E%3C/svg%3E";
const SOURCES = {
  me: [{ name: "Rita Oliveira", email: "rita@example.com", avatar_url: AVATAR, app: "Receitas" }, { adapter: "me" }],
  supabase: [{ user: { email: "rui.costa@example.com", user_metadata: { full_name: "Rui Costa" } } }, { adapter: "supabase" }],
  "cf-access": [{ name: "Ana Silva", email: "ana@corp.example", user_uuid: "0b1f", idp: { type: "google" } }, { adapter: "cf-access" }],
  signedout: [null, {}],
  noaccess: [{ state: "noaccess" }, {}],
};
const gate = document.getElementById("identity-gate");
gate.dataset.noaccessWho = "Ask the owner to add you to Foxbook.";
gate.dataset.signedoutAction = "Sign in";
document.getElementById("identity-demo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-source]");
  if (b) window.bvIdentity(...SOURCES[b.dataset.source]);
});

// Page wiring that used to be inline in shell.html
{
  const nav = document.querySelector(".bv-app__nav");
  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a.bv-app__nav-item"); if (!a) return; e.preventDefault();
    for (const x of nav.querySelectorAll("[aria-current]")) x.removeAttribute("aria-current");
    a.setAttribute("aria-current", "page"); document.getElementById("title").textContent = a.textContent.trim();
  });
  const tabs = document.querySelector(".bv-tabs");
  tabs.addEventListener("click", (e) => { const t = e.target.closest("[role=tab]"); if (t) for (const x of tabs.children) x.setAttribute("aria-selected", String(x === t)); });
}
