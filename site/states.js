// Demo glue for states.html: the state switcher, and a log of the bv:* events the states emit.
const demo = document.getElementById("state-demo");
const log = (id, msg) => { document.getElementById(id).textContent = msg; };
document.getElementById("state-pick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-state]"); if (!b) return;
  if (b.dataset.state) demo.dataset.bvState = b.dataset.state; else demo.removeAttribute("data-bv-state");
  log("state-log", b.dataset.state ? `State: ${b.dataset.state}` : "State: content");
});
document.addEventListener("bv:retry", (e) => { log("state-log", `bv:retry, reference ${e.detail.reference}`); if (e.target === demo) demo.dataset.bvState = "loading"; });
document.addEventListener("bv:action", (e) => log("state-log", `bv:action "${e.detail.label}"`));

// Wire now, before the first paint, so the states are in place without a layout shift.
window.bvWire();
