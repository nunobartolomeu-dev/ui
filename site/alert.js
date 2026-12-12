// Demo for the alert page: toasts and banners.
const TOASTS = { info: ["Update ready", "Reload to get the latest version."], success: ["Saved", "Fresh from the oven."], warning: ["Careful", "This cannot be undone."], danger: ["Failed", "The chicken coop is locked."] };
document.getElementById("toast-undo").onclick = () => bvToast("Recipe deleted.", { type: "success", action: { label: "Undo", onClick: () => bvToast("Restored.", { type: "info" }) } });
let keyed = 0;
document.getElementById("toast-key").onclick = () => bvToast(`Saving... ${++keyed} change${keyed > 1 ? "s" : ""}`, { key: "saving" });
for (const b of document.querySelectorAll("[data-toast]")) b.addEventListener("click", () => { const t = b.dataset.toast; bvToast(TOASTS[t][1], { title: TOASTS[t][0], type: t }); });
const BANNERS = { info: ["New version.", "Reload to get the latest foxes."], success: ["Backup done.", "Everything is safe."], warning: ["Almost full.", "You have used 92% of your space."], danger: ["Offline.", "Changes will sync when you are back."] };
for (const b of document.querySelectorAll("[data-banner]")) b.addEventListener("click", () => { const [t, m] = BANNERS[b.dataset.banner]; bvBanner(m, { title: t, type: b.dataset.banner, timeout: b.dataset.banner === "success" ? 4000 : 0 }); });
document.getElementById("banners-reset").addEventListener("click", () => { for (const x of document.querySelectorAll("#banners .bv-banner")) x.hidden = false; });
