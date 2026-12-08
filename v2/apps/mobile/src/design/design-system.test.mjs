import assert from 'node:assert/strict';
import { THEMES, TEXT_PAIRS, UI_PAIRS, BRAND, contrast, TYPE, TOUCH } from './tokens.mjs';
import { buttonAppearance, cardAppearance, noticeAppearance, STATES, VARIANTS } from './states.mjs';
import { readFileSync, readdirSync } from 'node:fs';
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
  for (const v of ['default', 'bento', 'brutal', 'accent']) { const a = cardAppearance(t, v); ok(contrast(a.fg, a.bg) >= 4.5, `${mode} card ${v}`); }
  for (const tone of ['info', 'success', 'error']) { const a = noticeAppearance(t, tone); ok(contrast(a.fg, a.bg) >= 4.5, `${mode} notice ${tone}`); }
}
// Brand palette is present verbatim.
ok(THEMES.dark.bg === BRAND.obsidian && THEMES.dark.card === BRAND.night && THEMES.dark.accent === BRAND.electric && THEMES.dark.violetFill === BRAND.intelligence && THEMES.dark.ink === BRAND.clarity, 'brand palette');
ok(TOUCH.min >= 44, 'touch target');
ok(TYPE.body.fontSize >= 15 && TYPE.small.fontSize >= 13, 'readable sizes');
assert.throws(() => buttonAppearance(THEMES.dark, 'neon')); n++;
assert.throws(() => buttonAppearance(THEMES.dark, 'primary', 'hover')); n++;
// Screens must not hard-code colours (tokens only).
const dir = new URL('../', import.meta.url);
for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
  const src = readFileSync(new URL(f, dir), 'utf8');
  ok(!/#[0-9a-fA-F]{6}\b/.test(src), `no hard-coded colour in src/${f}`);
}
const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
ok(!/#[0-9a-fA-F]{6}\b/.test(app), 'no hard-coded colour in App.js');
console.log(`${n} design-system assertions passed`);
