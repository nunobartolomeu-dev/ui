// The screen skills name only things that exist, and the display font is the kit's own: node --test tests/kit-rules.test.mjs
// Apps' agents follow docs/skills/build-a-kit-screen/SKILL.md to the letter, so a renamed class or a moved page there breaks their screens.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const read = (f) => readFileSync(root + f, "utf8");
const all = (dir, ext) => readdirSync(root + dir).filter((f) => f.endsWith(ext)).map((f) => read(`${dir}/${f}`)).join("\n");
const css = all("src", ".css");
const js = all("src", ".js");
const templates = readdirSync(`${root}site/templates`).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));
const has = (text, name) => new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(text);

/** Read by the kit as the attribute itself, as el.dataset.someName / d.someName, or per state as d[`${state}Text`]. */
const attribute = (n) => {
  const camel = n.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase());
  const [, state, part] = n.match(/^data-(empty|error|noaccess|readonly|loading)-([a-z]+)$/) ?? [];
  return has(js + css, n) || new RegExp(`\\.${camel}\\b`).test(js) || Boolean(state && new RegExp(`\\}${part[0].toUpperCase()}${part.slice(1)}\\b`).test(js));
};

// [kind, pattern (group 1 = the name), does it exist]
const NAMES = [
  ["class", /(?<![\w./-])\.?(bv-[a-z][\w-]*)(?![\w.*-])/g, (n) => has(css, `.${n}`)],
  ["token", /(--bv-[a-z][\w-]*)(?![\w*-])/g, (n) => css.includes(`${n}:`)],
  ["attribute", /(?<![\w-])(data-(?!i18n)[a-z][a-z-]*[a-z])(?![\w*-])/g, attribute],
  ["event", /(bv:[a-z]+)/g, (n) => has(js, n)],
  ["function", /(?<!\w)(bv[A-Z]\w*)/g, (n) => has(js + read("site/v1/bv-mock.js"), n)],
  ["file", /(?:\$UI|~\/personal\/ui)\/([\w./-]*\w)/g, (n) => existsSync(root + n)],
];

const missing = (skill) => {
  const errs = [];
  for (const [kind, re, exists] of NAMES) for (const n of new Set([...skill.matchAll(re)].map((m) => m[1]))) if (!exists(n)) errs.push(`${kind} ${n}`);
  for (const [, list] of skill.matchAll(/data-bv-state="([a-z|]+)"/g)) for (const s of list.split("|")) if (!css.includes(`[data-bv-state="${s}"]`) && !js.includes(`"${s}"`)) errs.push(`state ${s}`);
  // names written as "data-empty-title|text|action"
  for (const [, first, rest] of skill.matchAll(/data-([a-z]+)-[a-z]+((?:\|[a-z]+)+)/g)) for (const s of rest.slice(1).split("|")) if (!attribute(`data-${first}-${s}`)) errs.push(`attribute data-${first}-${s}`);
  return errs;
};

for (const f of ["docs/skills/build-a-kit-screen/SKILL.md", ".claude/skills/kit-screen/SKILL.md"]) {
  test(`${f}: every class, token, attribute, event, function, state and file it names exists`, () => assert.deepEqual(missing(read(f)), []));
}

test("the screen skill offers the templates the kit has, all of them", () => {
  const pick = read("docs/skills/build-a-kit-screen/SKILL.md").match(/## 2\.[\s\S]*?(?=\n## 3\.)/)[0];
  const named = [...pick.matchAll(/: `([a-z]+)`/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(named)].sort(), [...templates].sort());
});

test("headings use Fredoka from the kit's own files", () => {
  assert.match(css, /--bv-font-display: "Fredoka",/);
  const files = [...read("src/fonts.css").matchAll(/font-family: Fredoka;[^}]*?src: url\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(files.length > 0, "no @font-face for Fredoka");
  for (const f of files) assert.ok(existsSync(`${root}site/v1/${f}`), f);
});
