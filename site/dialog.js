// Demo for the dialog page: bvConfirm() in its four forms.
const cOut = document.getElementById("confirm-out"); let tries = 0;
const say = (t) => { cOut.textContent = t; };
document.getElementById("confirm-js").onclick = async () => say(`Answer: ${await bvConfirm("Delete this den? Everything inside goes away.", { title: "Delete den", confirm: "Delete", danger: true })}`);
document.getElementById("confirm-reason").onclick = async () => say(`Answer: ${await bvConfirm("Why remove this fox?", { confirm: "Remove", danger: true, reason: "Reason" })}`);
document.getElementById("confirm-run").onclick = async () => say(`Answer: ${await bvConfirm("Delete on the server?", { confirm: "Delete", danger: true, run: async () => { await new Promise((r) => setTimeout(r, 600)); if (!tries++) throw new Error("Server said no. Try again."); } })}`);
document.getElementById("confirm-attr").addEventListener("click", () => say("Reset confirmed."));
