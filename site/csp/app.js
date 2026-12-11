// The strict-CSP demo's only script: the ES module build of bv.js plus the buttons that raise toasts/banners.
import { bvBanner, bvToast } from "../v1/bv.mjs";
import "../v1/bv-data.mjs"; // after bv.mjs: adds the data parts (charts here)

document.getElementById("toast-btn").addEventListener("click", () => bvToast("Reload to get the latest version.", { title: "Update ready", timeout: 0 }));
document.getElementById("toast-timeout").addEventListener("click", () => bvToast("Fresh from the oven.", { title: "Saved", type: "success", timeout: 300 }));
document.getElementById("banner-btn").addEventListener("click", () => bvBanner("Reload to get the latest foxes.", { title: "New version.", timeout: 0 }));
