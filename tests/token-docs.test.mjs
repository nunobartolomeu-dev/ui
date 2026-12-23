// The README token table takes each description from the CSS comment above the token (scripts/gen-token-docs.mjs): node --test tests/token-docs.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const describes = (name) => readme.match(new RegExp(`^\\| \`${name}\` \\| [^|]+ \\| (.*) \\|$`, "m"))?.[1];

test("a pair of tokens with its own comment does not take over the comment of the tokens around it", () => {
  for (const name of ["--bv-control-sm", "--bv-control", "--bv-control-lg"]) assert.match(describes(name), /^controls/, name);
  for (const name of ["--bv-btn-bg", "--bv-btn-fg"]) assert.match(describes(name), /own colours/, name);
});
