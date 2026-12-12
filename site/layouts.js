  const stage = document.getElementById("stage");
  document.querySelector(".pv-bar .bv-group").addEventListener("click", (e) => { const b = e.target.closest("[data-show]"); if (b) { stage.dataset.show = b.dataset.show; fit(); } });
  // scale each fixed-size frame to fit the stage (desktop gets the remaining room next to the phone)
  function fit() {
    const avail = stage.clientWidth - 32;
    const both = stage.dataset.show === "both" && avail > 900;
    for (const f of stage.querySelectorAll(".pv-frame")) {
      const w = +f.dataset.w;
      const h = +f.dataset.h;
      const phone = w < 500;
      const room = phone ? Math.min(avail, w) : both ? avail - 390 - 80 : avail;
      const s = Math.min(1, Math.max(.2, room / w));
      f.style.setProperty("--w", `${w}px`); f.style.setProperty("--h", `${h}px`); f.style.setProperty("--s", s);
    }
  }
  new ResizeObserver(() => requestAnimationFrame(fit)).observe(stage); fit();
