// Form template: the kit validates (data-bv-validate); the page only decides what happens on a valid submit.
// Messages come from the kit in the page language; override one field with data-error-value-missing="..." (or another validity key) on it, as below.
(() => {
  const m = window.bvMock; m.apply();
  const form = document.getElementById("recipe-form"); const out = document.getElementById("out");
  form.dataset.summaryTitle = m.t("f_problem");
  form.dataset.continueLabel = m.t("f_continue");
  document.getElementById("f-title").dataset.errorValueMissing = m.t("f_name_missing");
  document.getElementById("f-email").dataset.errorTypeMismatch = m.t("f_email_bad");
  document.querySelector("[name=terms]").dataset.errorValueMissing = m.t("f_terms_missing");
  form.addEventListener("submit", (e) => { if (e.defaultPrevented) return; e.preventDefault(); out.textContent = m.t("f_saved"); }); // the kit stops it when fields have problems
  form.addEventListener("bv:continue", (e) => { e.preventDefault(); out.textContent = m.t("f_saved_problems", { n: e.detail.problems }); });
  form.addEventListener("bv:invalid", () => { out.textContent = ""; });
  form.addEventListener("input", () => { out.textContent = ""; });
})();
