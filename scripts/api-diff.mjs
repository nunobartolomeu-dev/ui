// What a version added, deprecated and removed, made from the API lists in git.
// Usage (through scripts/api-diff.sh, which gives Docker the git directory):
//   api-diff.mjs <from> [<to>]   print the list; <to> is a tag, a commit or "working" (the default, this tree)
//   api-diff.mjs --write         rewrite the release notes, docs/API-CHANGES.md
//   api-diff.mjs --check         fail when those notes, or their copy on the Upgrade page, lack the list
// A version with no stored list (api/current.json) is read from its sources with gen-api.mjs.
// Deprecated = names that entered the DEPRECATED registry in src/bv.js (classes only: nothing else has a registry).
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { apiOf, workingSources } from "./gen-api.mjs";

const NOTES = "docs/API-CHANGES.md";
const PAGE = "site/upgrade.html";
const FIRST = "v1.0.0-alpha.2"; // the notes start at this release
const GROUPS = { classes: ["classes", "parts", "modifiers"], tokens: ["tokens"], attributes: ["attributes"], events: ["events"], functions: ["functions"] };

class Problem extends Error {}
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "pipe"] });
const tryGit = (...args) => { try { return git(...args); } catch { return null; } };

const deprecatedIn = (js, where) => {
  const body = js.match(/const DEPRECATED = \{([\s\S]*?)\};/);
  if (!body) throw new Problem(`${where}: no DEPRECATED registry in src/bv.js`);
  return [...body[1].matchAll(/["']?([\w-]+)["']?\s*:\s*["'`]/g)].map((m) => m[1]);
};

/** One version: its API list and its deprecated names. */
export function load(version) {
  if (version === "working") {
    const src = workingSources();
    return { name: "working", number: readFileSync("VERSION", "utf8").trim(), api: apiOf(src), deprecated: deprecatedIn(src.js, "working") };
  }
  const ref = [version, `v${version}`].find((r) => tryGit("rev-parse", "--verify", "--quiet", `${r}^{commit}`));
  if (!ref) throw new Problem(`unknown version "${version}": not a tag or commit here (see git tag)`);
  const show = (path) => tryGit("show", `${ref}:${path}`);
  const paths = (git("ls-tree", "--name-only", ref, "src/")).split("\n").sort();
  const join = (ext) => paths.filter((p) => p.endsWith(ext)).map(show).join("\n");
  const stored = show("api/current.json");
  if (!stored && !paths.includes("src/tokens.css")) throw new Problem(`${ref} is from before the API list existed and has no sources to read it from`);
  if (!stored) console.error(`note: ${ref} is from before the API list was stored in git; read from its sources with today's generator`);
  const api = stored ? JSON.parse(stored) : apiOf({ css: join(".css"), js: join(".js"), tok: show("src/tokens.css") });
  return { name: ref, number: (show("VERSION") ?? ref.replace(/^v/, "")).trim(), api, deprecated: paths.includes("src/bv.js") ? deprecatedIn(show("src/bv.js"), ref) : [] };
}

const names = (api, keys) => new Set(keys.flatMap((k) => (Array.isArray(api[k]) ? api[k] : Object.keys(api[k] ?? {}))));

/** Pure comparison of two loaded versions. */
export function diff(from, to) {
  const out = { Added: {}, Deprecated: {}, Removed: {} };
  for (const [group, keys] of Object.entries(GROUPS)) {
    const a = names(from.api, keys);
    const b = names(to.api, keys);
    out.Added[group] = [...b].filter((x) => !a.has(x)).sort();
    out.Removed[group] = [...a].filter((x) => !b.has(x)).sort();
    out.Deprecated[group] = group === "classes" ? to.deprecated.filter((x) => !from.deprecated.includes(x)).sort() : [];
  }
  return out;
}

/** The first number of the version is the Massive one, the only bump that may remove. */
export const badRemoval = (d, from, to) => Object.values(d.Removed).some((l) => l.length) && from.number.split(".")[0] === to.number.split(".")[0];

export function format(d) {
  const blocks = Object.entries(d).flatMap(([kind, groups]) => {
    const lines = Object.entries(groups).filter(([, l]) => l.length).map(([g, l]) => `- ${g} (${l.length}): ${l.map((x) => `\`${x}\``).join(", ")}`);
    return lines.length ? [`### ${kind}\n\n${lines.join("\n")}`] : [];
  });
  return blocks.join("\n\n") || "No API changes";
}

const compareVersions = (a, b) => {
  const from = load(a);
  const to = load(b);
  const d = diff(from, to);
  if (badRemoval(d, from, to)) throw new Problem(`${format({ Removed: d.Removed })}\n\nremoved between ${from.name} and ${to.name} without a Massive version`);
  return format(d);
};

function releases() {
  const tags = git("tag", "--list", "v*", "--sort=creatordate").split("\n").filter(Boolean);
  const start = tags.indexOf(FIRST);
  if (start < 0) throw new Problem(`tag ${FIRST} is not here: fetch the tags (git fetch --tags)`);
  return tags.slice(start);
}

/** The notes, newest first: what is not released yet, then one section per release since FIRST. */
function notes(released = releases(), compare = compareVersions) {
  const last = released.at(-1);
  const sections = [`## Changes since ${last}\n\n${compare(last, "working")}`];
  for (let i = released.length - 1; i > 0; i--) sections.push(`## ${released[i]}, since ${released[i - 1]}\n\n${compare(released[i - 1], released[i])}`);
  return `# API changes\n\nMade by \`scripts/api-diff.sh --write\`; do not edit by hand.\n\n${sections.join("\n\n")}\n`;
}

/**
 * The notes that are right now. A release turns "since the last one" into a section of its own, but nobody can rewrite the notes
 * in the moment of the tag: as long as the API is the released one, the notes as they were released stay right too.
 */
export function goodNotes(released, compare = compareVersions) {
  const good = [notes(released, compare)];
  if (released.length > 1 && compare(released.at(-1), "working") === format({})) good.push(notes(released.slice(0, -1), compare));
  return good;
}

const stale = (why) => new Problem(`${why}\nrun: scripts/api-diff.sh --write && scripts/build.sh, then commit ${NOTES} and ${PAGE}`);

function check() {
  const good = goodNotes(releases());
  let have = "";
  try { have = readFileSync(NOTES, "utf8"); } catch { /* reported below */ }
  const want = good.find((x) => x === have) ?? good[0];
  if (have !== want) {
    const got = new Set(have.match(/`[^`]+`/g));
    const missing = [...new Set(want.slice(want.indexOf("\n## ")).match(/`[^`]+`/g))].filter((x) => !got.has(x));
    throw stale(`${NOTES} lacks the list of API changes${missing.length ? `; missing: ${missing.slice(0, 10).join(", ")}` : " (out of date)"}`);
  }
  const page = readFileSync(PAGE, "utf8");
  const titles = [...want.matchAll(/^## (.*)$/gm)].map((m) => m[1]);
  const absent = [...titles, ...[...want.slice(want.indexOf("\n## ")).matchAll(/`([^`]+)`/g)].map((m) => m[1])].filter((x) => !page.includes(x));
  if (!titles.length || absent.length) throw stale(`${PAGE} does not show the list; missing: ${absent.slice(0, 10).join(", ")}`);
  console.log(`release notes and Upgrade page hold the list (${titles.join("; ")})`);
}

if (process.argv[1]?.endsWith("api-diff.mjs")) {
  const [a, b = "working"] = process.argv.slice(2);
  try {
    if (a === "--write") { writeFileSync(NOTES, notes()); console.log(`${NOTES} written`); }
    else if (a === "--check") check();
    else if (a) console.log(compareVersions(a, b));
    else throw new Problem("usage: scripts/api-diff.sh <from> [<to>] | --write | --check");
  } catch (e) {
    if (!(e instanceof Problem)) throw e;
    console.error(`api-diff: ${e.message}`);
    process.exit(1);
  }
}
