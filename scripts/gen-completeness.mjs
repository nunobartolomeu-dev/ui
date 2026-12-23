// Proposes the `complete` record of docs/components.mjs by grepping the tests for each component's classes.
// Usage: node scripts/gen-completeness.mjs [id ...]  -> per component, the check lines that mention its classes (or its page), grouped by dimension,
// each as a pointer `file::needle` (needle = the static start of the check message). Copy the right ones into docs/components.mjs by hand: a grep proves a mention, not a proof.
import { readFileSync } from "node:fs";
import entries from "../docs/components.mjs";

const FILES = ["tests/gate.mjs", "tests/behaviour.mjs", "scripts/states.mjs", "scripts/responsive-extra.mjs"];
const DIMS = {
  forced: /forced/i, keyboard: /keyboard|Arrow|Escape|Enter\b|Space\b/, motion: /motion/i, phone: /phone|390|320|mobile|sideways/i,
  dark: /dark/, name: /aria-label|accessible name|axe/i, hover: /hover/i, focus: /focus/i, pressed: /pressed|selected|checked/i,
  disabled: /disabled/i, invalid: /invalid|error|validation/i, loading: /loading|busy|spinner|skeleton/i,
};
const needleOf = (line) => {
  const m = line.match(/check\([\s\S]*?,\s*[`"']([^`"']*?)(?:\$\{|[`"'])/);
  return m?.[1]?.trim() || null;
};
// Tests mostly address demo ids and say the component in the message, so each id also matches these words in the check message.
const WORDS = { button: /\bbutton|copy|confirm/i, card: /\bcard\b/i, badge: /badge|\btag\b/i, alert: /toast|banner|alert/i, form: /\bform|stepper|switch|radio|checkbox|toggle/i, combo: /combobox/i, seg: /segmented|\btabs?\b|tab list/i, dialog: /dialog|sheet|modal/i, menu: /\bmenu|popup|tooltip/i, fab: /floating button/i, disclosure: /disclosure|carousel|accordion/i, list: /\blist\b|table|pager|dense/i, stat: /\bstat|spark/i, state: /data-bv-state|four states|empty/i, chart: /chart/i, avatar: /avatar|profile|rank|podium/i, swatch: /swatch|identity dot/i, chat: /\bchat/i, settings: /language|lang\b|settings/i, shell: /shell|nav groups|more\b|page head/i, layout: /layout|stack|cluster|grid/i, text: /bv-code|prose/i, utilities: /hide-|only-/i };
const only = process.argv.slice(2);
const lines = FILES.flatMap((f) => readFileSync(f, "utf8").split("\n").map((l, i) => ({ f, i: i + 1, l })));
for (const e of entries) {
  if (only.length && !only.includes(e.id)) continue;
  const re = new RegExp(`(?:\\b(?:${e.classes.join("|")})\\b|components/${e.id}\\.html)`);
  const hits = lines.filter(({ l }) => (re.test(l) || WORDS[e.id]?.test(needleOf(l) ?? "")) && needleOf(l));
  console.log(`\n## ${e.id}`);
  for (const [dim, rx] of Object.entries(DIMS)) {
    const h = hits.filter(({ l }) => rx.test(l)).slice(0, 4);
    if (h.length) console.log(`  ${dim}: ${h.map(({ f, l }) => `${f}::${needleOf(l)}`).join("  |  ").slice(0, 400)}`);
  }
}
