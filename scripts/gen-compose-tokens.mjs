// src/tokens.css -> compose/src/com/bonavulpes/ui/BvTokens.kt (light + dark colours, shape, fonts). Run by scripts/build.sh.
// postcss parses the CSS, postcss-value-parser the values, culori does the colour maths (color-mix in oklab etc.).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';
import valueParser from 'postcss-value-parser';
import { parse, interpolate, formatHex8, converter } from 'culori';

const OUT = 'compose/src/com/bonavulpes/ui/BvTokens.kt';
const root = postcss.parse(readFileSync('src/tokens.css', 'utf8'));
const raw = {};
root.walkRules(':root', (r) => r.walkDecls(/^--bv-/, (d) => { raw[d.prop] = d.value.trim(); }));

const rgb = converter('rgb');
const mix = (a, pa, b) => { // color-mix(in oklab, a pa%, b): premultiplied only matters for transparent, handled here
  const t = pa / 100;
  if (b.alpha === 0 && b.__transparent) return { ...a, alpha: (a.alpha ?? 1) * t };
  return interpolate([a, b], b.mode === 'oklch' ? 'oklch' : 'oklab')(1 - t);
};

// value -> string with var()/light-dark()/color-mix() resolved for one mode (returns culori colour or plain string)
function ev(nodes, mode, seen = []) {
  const parts = [];
  for (const n of nodes) {
    if (n.type === 'function') parts.push(fn(n, mode, seen));
    else if (n.type === 'word') parts.push(n.value);
    else if (n.type === 'string') parts.push(valueParser.stringify(n));
    else if (n.type === 'space' || n.type === 'comment') parts.push(' ');
    else if (n.type === 'div') parts.push(n.value);
  }
  return parts;
}
function args(node) { // split function args by commas
  const out = [[]];
  for (const n of node.nodes) n.type === 'div' && n.value === ',' ? out.push([]) : out[out.length - 1].push(n);
  return out;
}
const asText = (p) => p.map((x) => (typeof x === 'string' ? x : '')).join('').trim();
const asColor = (p) => {
  const c = p.find((x) => typeof x === 'object');
  if (c) return c;
  const t = asText(p).replace(/[\d.]+%/, '').trim();
  if (t === 'transparent') return { mode: 'rgb', r: 0, g: 0, b: 0, alpha: 0, __transparent: true };
  return parse(t);
};
function fn(node, mode, seen) {
  const a = args(node);
  switch (node.value) {
    case 'var': {
      const name = a[0][0].value;
      if (seen.includes(name)) throw new Error(`cycle ${name}`);
      if (!(name in raw)) throw new Error(`unknown ${name}`);
      return resolve(name, mode, seen);
    }
    case 'light-dark': { const v = ev(a[mode === 'light' ? 0 : 1], mode, seen); return v.length === 1 ? v[0] : v.join(''); }
    case 'color-mix': {
      const [, c1, c2] = a.map((x) => ev(x, mode, seen));
      const pct = (p) => { const m = asText(p.filter((x) => typeof x === 'string')).match(/([\d.]+)%/); return m ? Number.parseFloat(m[1]) : null; };
      const p1 = pct(c1);
      const p2 = pct(c2);
      const pa = p1 ?? (p2 != null ? 100 - p2 : 50);
      return mix(asColor(c1), pa, asColor(c2));
    }
    case 'oklch': { // only `oklch(from <colour> clamp(0, calc(1.5 - 2 * l), 1) none none)` (--bv-away): a lightness pole, hue/chroma missing
      if (node.nodes[0]?.value !== 'from') return valueParser.stringify(node);
      const src = ev([node.nodes[2]], mode, seen).find((x) => typeof x === 'object');
      return { mode: 'oklch', l: Math.min(1, Math.max(0, 1.5 - 2 * converter('oklab')(src).l)) };
    }
    case 'calc': return `calc(${ev(node.nodes, mode, seen).join('')})`;
    default: return valueParser.stringify(node);
  }
}
const cache = {};
function resolve(name, mode, seen = []) {
  const k = mode + name;
  if (k in cache) return cache[k];
  const parts = ev(valueParser(raw[name]).nodes, mode, [...seen, name]);
  const obj = parts.find((x) => typeof x === 'object');
  if (obj && parts.length === 1) {
    cache[k] = obj;
    return obj;
  }
  const text = parts.join('').trim();
  cache[k] = parse(text) ?? text;
  return cache[k];
}

const camel = (s) => s.replace(/^--bv-/, '').replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const isColour = (name) => { try { return typeof resolve(name, 'light') === 'object'; } catch { return false; } };
// brand palette constants (orange...) are colours too, but apps use the roles; keep them for completeness.
const names = Object.keys(raw).filter(isColour);
const hex = (c) => { const h = formatHex8(rgb(c)).slice(1).toUpperCase(); return `0x${h.slice(6) || 'FF'}${h.slice(0, 6)}`; };

const dp = (v) => { // any px/rem calc() the tokens use ("calc(2 * calc(1px * 1))", "calc(.75rem * 1)", "calc(calc(..) * .4)"), scale = 1; 1rem = 16dp
  const e = String(v).replace(/([\d.]+)rem/g, '($1*16)').replace(/([\d.]+)px/g, '($1)').replace(/calc/g, '');
  if (!/^[\d.+\-*/() ]+$/.test(e)) throw new Error(`cannot evaluate size ${v}`);
  return Function(`return ${e}`)();
};
const num = (x) => String(+x.toFixed(2)).replace(/\.0$/, '');
const shape = Object.fromEntries(['border-width', 'border-width-soft', 'shadow-offset', 'radius-base', 'radius-xs', 'radius-sm', 'radius-lg', 'radius-pill', 'control-sm', 'control', 'control-lg']
  .map((n) => [camel(`--bv-${n}`), dp(resolve(`--bv-${n}`, 'light'))]));
const fonts = ['font-display', 'font-body', 'mono'].map((n) => [camel(`--bv-${n}`), resolve(`--bv-${n}`, 'light')]);

const L = (mode) => names.map((n) => `    ${camel(n)} = Color(${hex(resolve(n, mode))}),`).join('\n');
const kt = `// GENERATED by scripts/gen-compose-tokens.mjs from src/tokens.css: do not edit. Run scripts/build.sh.
package com.bonavulpes.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** Every colour token of the kit, resolved for one theme (light-dark(), var(), color-mix() already evaluated). */
class BvColors(
${names.map((n) => `    val ${camel(n)}: Color,`).join('\n')}
)

val BvLightColors = BvColors(
${L('light')}
)

val BvDarkColors = BvColors(
${L('dark')}
)

/** Shape tokens (CSS px/rem to dp, 1rem = 16dp). Overridable per app: pass your own BvShape to BvTheme. */
data class BvShape(
${Object.entries(shape).map(([k]) => `    val ${k}: Dp = ${num(shape[k])}.dp,`).join('\n')}
)

/** Font roles as CSS declares them (first family is Fredoka for display); BvTheme maps them to bundled/system fonts. */
object BvFontStacks {
${fonts.map(([k, v]) => `    const val ${k} = ${JSON.stringify(v)}`).join('\n')}
}
`;
writeFileSync(OUT, kt);
console.log(`${OUT}: ${names.length} colours x2, ${Object.keys(shape).length} shape tokens`);

// Android XML theme (G16): Theme.Bv for plain Activities (window background, status/nav bars, splash), light in values/, dark in values-night/.
const xmlHex = (c) => `#${formatHex8(rgb(c)).slice(1).toUpperCase().replace(/^(\w{6})(\w{2})$/, '$2$1').replace(/^(\w{6})$/, 'FF$1')}`;
const xmlTheme = (mode) => {
  const col = (n) => xmlHex(resolve(`--bv-${n}`, mode));
  const light = mode === 'light';
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- GENERATED by scripts/gen-compose-tokens.mjs from src/tokens.css: do not edit. Run scripts/build.sh. -->
<resources>
    <color name="bv_bg">${col('bg')}</color>
    <color name="bv_panel">${col('panel')}</color>
    <color name="bv_ink">${col('ink')}</color>
    <color name="bv_muted">${col('muted')}</color>
    <color name="bv_accent">${col('accent')}</color>
    <color name="bv_on_accent">${col('on-accent')}</color>
    <bool name="bv_light_bars">${light}</bool>
    <!-- Native Activities: android:theme="@style/Theme.Bv"; no colours of their own. -->
    <style name="Theme.Bv" parent="android:Theme.Material${light ? '.Light' : ''}.NoActionBar">
        <item name="android:windowBackground">@color/bv_bg</item>
        <item name="android:colorBackground">@color/bv_bg</item>
        <item name="android:statusBarColor">@color/bv_bg</item>
        <item name="android:navigationBarColor">@color/bv_bg</item>
        <item name="android:windowLightStatusBar">@bool/bv_light_bars</item>
        <item name="android:windowLightNavigationBar">@bool/bv_light_bars</item>
        <item name="android:textColorPrimary">@color/bv_ink</item>
        <item name="android:textColorSecondary">@color/bv_muted</item>
        <item name="android:colorPrimary">@color/bv_accent</item>
        <item name="android:colorAccent">@color/bv_accent</item>
        <item name="android:windowSplashScreenBackground">@color/bv_bg</item>
    </style>
</resources>
`;
};
for (const [dir, mode] of [['values', 'light'], ['values-night', 'dark']]) {
  mkdirSync(`compose/res/${dir}`, { recursive: true });
  writeFileSync(`compose/res/${dir}/bv_theme.xml`, xmlTheme(mode));
}
console.log('compose/res: Theme.Bv (values + values-night)');
