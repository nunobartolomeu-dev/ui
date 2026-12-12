import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/**", "compose/**", "site/v1/flags/**", "site/v1/bv.js", "site/v1/bv.mjs", "site/v1/bv.d.ts", "site/v1/bv-data.js", "site/v1/bv-data.mjs", "site/v1/bv-data.d.ts", "tests/visual/**", "examples/*/dist/**", "examples/*/build/**", "examples/*/.svelte-kit/**"] },
  js.configs.recommended,
  { rules: { "no-empty": ["error", { allowEmptyCatch: true }] } }, // best-effort localStorage etc.
  { files: ["site/app.js", "site/index.js", "site/layouts.js", "site/theme.js", "site/forms.js", "site/shell.js", "site/v1/bv-mock.js", "site/templates/*.js"], languageOptions: { sourceType: "script", globals: { ...globals.browser, bvLangPicker: "readonly", bvConfirm: "readonly", bvToast: "readonly", bvBanner: "readonly" } } },
  { files: ["src/bv.js", "src/bv-data.js", "src/charts.js", "src/format.js", "site/data.js", "site/charts.js", "site/csp/app.js", "examples/**/*.js"], languageOptions: { sourceType: "module", globals: globals.browser } },
  { files: ["scripts/**/*.mjs", "tests/**/*.mjs"], languageOptions: { sourceType: "module", globals: { ...globals.node, ...globals.browser } } },
];
