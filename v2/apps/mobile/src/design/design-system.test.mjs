import assert from 'node:assert/strict';
import { THEMES, TEXT_PAIRS, UI_PAIRS, BRAND, contrast, TYPE, TOUCH, FONTS, typeStyle, fontFamilyFor, MOTION } from './tokens.mjs';
import { buttonAppearance, cardAppearance, noticeAppearance, segmentAppearance, surfaceAppearance, SURFACE_STATES, toastAppearance, tabAppearance, skeletonAppearance, STATES, VARIANTS } from './states.mjs';
import { proofPattern, GLYPHS, ringGeometry } from './motif.mjs';
import { transition, TRANSITIONS } from './motion-spec.mjs';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const fmt = x => x.toFixed(2);

ok(Math.abs(contrast('#000000', '#FFFFFF') - 21) < 1e-9, 'contrast formula');
for (const [mode, t] of Object.entries(THEMES)) {
  for (const [fg, bg] of TEXT_PAIRS) { const r = contrast(t[fg], t[bg]); ok(r >= 4.5, `${mode} ${fg}/${bg} = ${fmt(r)} ≥ 4.5`); }
  for (const [fg, bg] of UI_PAIRS) { const r = contrast(t[fg], t[bg]); ok(r >= 3, `${mode} ${fg}/${bg} = ${fmt(r)} ≥ 3`); }
  for (const v of VARIANTS) for (const s of STATES) for (const p of [false, true]) {
    const a = buttonAppearance(t, v, s, p);
    const r = contrast(a.fg, a.bg);
    // Disabled controls are exempt from WCAG 1.4.3 but must stay legible.
    ok(r >= (s === 'disabled' ? 3 : 4.5), `${mode} button ${v}/${s} contrast ${fmt(r)}`);
    ok(a.interactive === !['disabled', 'loading'].includes(s), 'interactivity per state');
  }
  for (const v of ['default', 'bento', 'brutal', 'accent', 'hero']) { const a = cardAppearance(t, v); ok(contrast(a.fg, a.bg) >= 4.5, `${mode} card ${v}`); }
  for (const tone of ['info', 'success', 'error']) { const a = noticeAppearance(t, tone); ok(contrast(a.fg, a.bg) >= 4.5, `${mode} notice ${tone}`); }
}
// Brand palette is present verbatim.
ok(THEMES.dark.bg === BRAND.obsidian && THEMES.dark.card === BRAND.night && THEMES.dark.accent === BRAND.electric && THEMES.dark.violetFill === BRAND.intelligence && THEMES.dark.ink === BRAND.clarity, 'brand palette');
ok(TOUCH.min >= 44, 'touch target');
ok(TYPE.body.fontSize >= 15 && TYPE.small.fontSize >= 13, 'readable sizes');
assert.throws(() => buttonAppearance(THEMES.dark, 'neon')); n++;
assert.throws(() => buttonAppearance(THEMES.dark, 'primary', 'hover')); n++;
// Screens must not hard-code colours (tokens only): hex (3/4/6/8 digits), rgb[a](), hsl[a]().
const HARD_COLOUR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/;
const dir = new URL('../', import.meta.url);
for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
  const src = readFileSync(new URL(f, dir), 'utf8');
  ok(!HARD_COLOUR.test(src), `no hard-coded colour in src/${f}`);
}
for (const f of ['../../App.js', ...readdirSync(new URL('./', import.meta.url)).filter(f => f.endsWith('.js'))]) {
  const src = readFileSync(new URL(f, import.meta.url), 'utf8');
  ok(!HARD_COLOUR.test(src), `no hard-coded colour in ${f}`);
}

// ---------- P2: new component states ----------
for (const [mode, t] of Object.entries(THEMES)) {
  for (const sel of [false, true]) for (const dis of [false, true]) {
    const a = segmentAppearance(t, sel, dis);
    ok(contrast(a.fg, a.bg) >= (dis ? 3 : 4.5), `${mode} segment sel=${sel} dis=${dis} ${fmt(contrast(a.fg, a.bg))}`);
    ok(a.interactive === !dis, 'segment interactivity');
  }
  for (const tone of ['default', 'accent']) for (const st of SURFACE_STATES) {
    const a = surfaceAppearance(t, st, tone);
    ok(contrast(a.fg, a.bg) >= 4.5, `${mode} surface ${tone}/${st} ${fmt(contrast(a.fg, a.bg))}`);
    ok(a.interactive === (st !== 'disabled') && a.elevation >= 0 && a.elevation <= 2, `surface ${st} state`);
  }
  ok(surfaceAppearance(t, 'pressed').scale < 1 && surfaceAppearance(t, 'rest').scale === 1, 'surface press feedback');
  ok(surfaceAppearance(t, 'selected').border === t.violet && contrast(t.violet, t.card) >= 3, `${mode} surface selection visible`);
  for (const tone of ['info', 'success', 'error']) { const a = toastAppearance(t, tone); ok(contrast(a.fg, a.bg) >= 4.5 && contrast(a.mark, a.bg) >= 3 && GLYPHS[a.glyph], `${mode} toast ${tone} ${fmt(contrast(a.fg, a.bg))}`); }
  const on = tabAppearance(t, true), off = tabAppearance(t, false);
  ok(contrast(on.icon, on.pill) >= 4.5 && contrast(on.label, t.card) >= 4.5, `${mode} active tab`);
  ok(contrast(off.icon, t.card) >= 4.5 && contrast(off.label, t.card) >= 4.5, `${mode} inactive tab`);
  const sk = skeletonAppearance(t); ok(sk.base !== t.bg && sk.base !== t.card, `${mode} skeleton visible on surfaces`);
  ok(contrast(t.indicator, t.sub) >= 3 && contrast(t.indicator, t.grid) >= 3, `${mode} ring/proof marks visible`);
}
assert.throws(() => surfaceAppearance(THEMES.dark, 'hover')); n++;
assert.throws(() => toastAppearance(THEMES.dark, 'warning')); n++;

// ---------- signature motif ----------
const p5 = proofPattern(5, 5);
ok(p5.dots.length === 25 && p5.bolt.length === 4, 'proof grid 5×5 with a 4-node bolt');
ok(p5.bolt.every(([x, y]) => p5.dots.some(d => d.on && d.x === x && d.y === y)), 'bolt nodes are lit grid points');
ok(p5.dots.filter(d => d.on).length === 7 && p5.length > 0, 'bolt crosses 7 measurement points');
const p9 = proofPattern(9, 4, 176, 72, 6); ok(p9.dots.length === 36 && p9.bolt.every(([x, y]) => x >= 6 && x <= 170 && y >= 6 && y <= 66), 'wide motif stays inside its frame');
assert.throws(() => proofPattern(2, 5)); n++;
for (const g of ['today', 'rescue', 'agent', 'progress', 'check', 'alert', 'info', 'bolt']) ok(Array.isArray(GLYPHS[g]) && GLYPHS[g].length > 0, `glyph ${g}`);
const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
for (const id of ['today', 'rescue', 'agent', 'progress']) ok(app.includes(`'${id}'`) && GLYPHS[id], `tab ${id} drawn in SVG`);
ok(ringGeometry(96, 8, 0, 0).ratio === 0 && ringGeometry(96, 8, 3, 2).ratio === 1 && ringGeometry(96, 8, 1, 4).ratio === 0.25, 'ring ratio from real counts, clamped, empty when max = 0');
ok(ringGeometry(96, 8, 1, 2).marks.filter(m => m.lit).length === 12, 'ring ticks follow the ratio');

// ---------- motion ----------
for (const k of ['screen', 'step']) { const tr = transition(k); ok(tr.duration >= 180 && tr.duration <= 240 && tr.distance > 0 && tr.animated, `${k} transition 180–240 ms`); }
for (const k of Object.keys(TRANSITIONS)) { const tr = transition(k, true); ok(tr.duration === 0 && tr.distance === 0 && tr.scaleFrom === 1 && !tr.animated, `${k} disabled with reduced motion`); }
assert.throws(() => transition('bounce')); n++;
ok(MOTION.toast >= 2500, 'toast stays long enough to be read');

// ---------- typography ----------
const req = createRequire(new URL('../../package.json', import.meta.url));
const fontsSrc = readFileSync(new URL('./fonts.js', import.meta.url), 'utf8');
for (const [role, f] of Object.entries(FONTS)) for (const [w, family] of Object.entries(f.weights)) {
  const dir = w + family.split('_')[1].replace(/^\d+/, '');
  const pkgDir = req.resolve(f.package + '/package.json').replace(/package\.json$/, '');
  ok(existsSync(pkgDir + dir + '/' + family + '.ttf'), `font file ${family}.ttf present`);
  ok(fontsSrc.includes(`import { ${family} } from '${f.package}/${dir}'`), `fonts.js loads ${family}`);
}
ok(FONTS.display.family === 'Unbounded' && FONTS.text.family === 'Inter' && FONTS.mono.family === 'JetBrains Mono', 'three brand families');
ok(fontFamilyFor('text', 800) === 'Inter_700Bold' && fontFamilyFor('text', 500) === 'Inter_600SemiBold' && fontFamilyFor('text', 300) === 'Inter_400Regular', 'nearest loaded weight');
for (const name of Object.keys(TYPE)) {
  const b = typeStyle(name, true), s = typeStyle(name, false);
  ok(b.fontFamily && b.fontWeight === undefined, `${name}: brand family carries the weight`);
  ok(s.fontWeight && s.fontSize === b.fontSize, `${name}: system fallback keeps size and weight`);
  ok(TYPE[name].maxScale === undefined || TYPE[name].maxScale >= 1.3, `${name}: Dynamic Type not capped below ×1.3`);
  ok(TYPE[name].lineHeight >= TYPE[name].fontSize * 1.1, `${name}: line height`);
}
ok(typeStyle('display').fontFamily.startsWith('Unbounded') && typeStyle('body').fontFamily.startsWith('Inter') && typeStyle('mono').fontFamily.startsWith('JetBrainsMono'), 'roles map to families');
ok(TYPE.body.fontSize >= 16, 'iPhone body size ≥ 16');

// ---------- bundle hygiene: Animated and react-native-svg stay out of the web bundle ----------
const shared = [['../../App.js', app], ...readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.js') && !f.includes('.native.')).map(f => ['src/' + f, readFileSync(new URL('../' + f, import.meta.url), 'utf8')]),
  ...readdirSync(new URL('./', import.meta.url)).filter(f => f.endsWith('.js') && !f.includes('.native.')).map(f => ['design/' + f, readFileSync(new URL(f, import.meta.url), 'utf8')])];
for (const [f, src] of shared) {
  ok(!/import\s*\{[^}]*\bAnimated\b[^}]*\}\s*from\s*'react-native'/.test(src), `${f} does not import Animated (web budget)`);
  ok(!src.includes("from 'react-native-svg'"), `${f} does not import react-native-svg (web budget)`);
}
for (const m of ['motion', 'svg']) ok(existsSync(new URL(`./${m}.web.js`, import.meta.url)) && existsSync(new URL(`./${m}.native.js`, import.meta.url)), `${m} has web and native implementations`);
ok(!existsSync(new URL('./motion.mjs', import.meta.url)) && !existsSync(new URL('./svg.mjs', import.meta.url)), 'no .mjs shadowing a platform module (Metro resolves it first)');
console.log(`${n} design-system assertions passed`);
