// Demo for tokens.html: one swatch per colour token.
document.getElementById("swatches").innerHTML = [["bg", "Background"], ["panel", "Panel"], ["raised", "Raised"], ["sunken", "Sunken"], ["ink", "Ink"], ["muted", "Muted"], ["line", "Line"], ["link", "Link"], ["accent", "Accent"], ["success", "Success"], ["warning", "Warning"], ["danger", "Danger"], ["info", "Info"]]
  .map(([k, n]) => `<div class="doc-swatch"><i data-token="${k}"></i><span><b>${n}</b>--bv-${k}</span></div>`).join("");
