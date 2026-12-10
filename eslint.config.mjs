import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/**", "compose/**", "site/v1/flags/**", "tests/visual/**"] },
  js.configs.recommended,
  { rules: { "no-empty": ["error", { allowEmptyCatch: true }] } }, // best-effort localStorage etc.
  { files: ["site/app.js", "site/v1/bv.js"], languageOptions: { sourceType: "script", globals: globals.browser } },
  { files: ["scripts/**/*.mjs", "tests/**/*.mjs"], languageOptions: { sourceType: "module", globals: { ...globals.node, ...globals.browser } } },
];
