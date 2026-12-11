// src/tokens.css -> the public token contract table in README.md (between the tokens:start/end markers). Run by scripts/build.sh; commit the output.
// Tiers come from `/* @tier base|semantic|component: title */` comments; a token's note is its trailing comment, else the comment block above it.
import { readFileSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';

const css = postcss.parse(readFileSync('src/tokens.css', 'utf8'));
const tiers = [];
let cur = null;
let note = '';
const clean = (s) => s.replace(/\s+/g, ' ').trim();
css.first.each((n) => { // the first :root rule: declarations and comments in order
  if (n.type === 'comment') {
    const m = n.text.match(/^@tier (\w+):\s*(.*)$/s);
    if (m) { cur = { id: m[1], title: clean(m[2]), rows: [] }; tiers.push(cur); note = ''; return; }
    const prev = n.prev();
    if (prev?.type === 'decl' && prev.source.end.line === n.source.start.line) return; // trailing comment: belongs to prev
    const t = clean(n.text.replace(/^=+\s*|\s*=+$/g, ''));
    note = /^(TOKEN TIERS|THEME CONTRACT|derived)/.test(t) ? '' : (t.match(/^.*?\.(?:\s|$)/)?.[0] ?? t).trim().slice(0, 200);
    return;
  }
  if (n.type !== 'decl' || !n.prop.startsWith('--bv-') || !cur) return;
  const next = n.next();
  const trailing = next?.type === 'comment' && next.source.start.line === n.source.end.line && !next.text.startsWith('@tier') ? clean(next.text) : '';
  cur.rows.push([n.prop, clean(n.value), trailing || note]);
});
const esc = (s) => s.replace(/\|/g, '\\|');
const out = ['<!-- tokens:start (generated from src/tokens.css by scripts/gen-token-docs.mjs: do not edit) -->'];
for (const t of tiers) {
  out.push('', `**${t.id[0].toUpperCase() + t.id.slice(1)} tier: ${t.title}**`, '', '| Token | Default | Note |', '|---|---|---|');
  for (const [p, v, c] of t.rows) out.push(`| \`${p}\` | \`${esc(v)}\` | ${esc(c)} |`);
}
out.push('', '<!-- tokens:end -->');
const md = readFileSync('README.md', 'utf8');
const re = /<!-- tokens:start[\s\S]*?<!-- tokens:end -->/;
if (!re.test(md)) throw new Error('README.md has no tokens:start/end markers');
const updated = md.replace(re, () => out.join('\n'));
if (updated !== md) writeFileSync('README.md', updated);
console.log(`README token table: ${tiers.map((t) => `${t.id} ${t.rows.length}`).join(', ')}`);
