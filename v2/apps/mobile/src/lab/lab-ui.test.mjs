// Static guarantees for the lab UI (React files cannot run under plain Node):
// design tokens only, touch targets, accessibility labels, shelf ↔ component wiring.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { FREE_EXPLORE, labObjectsFor } from '../../../../packages/lab-engine/shelf.mjs';
import { CATALOG } from '../../../../packages/learning-engine/chapter-lock.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const dir = import.meta.dirname;
const files = readdirSync(dir).filter(f => f.endsWith('.js'));
const src = Object.fromEntries(files.map(f => [f, readFileSync(join(dir, f), 'utf8')]));
const EXPECTED = ['TangentExplorer', 'SignVariationTable', 'SequencePlot', 'IntegralArea', 'ProbabilityTree', 'ProjectileLab', 'VectorPlayground', 'TitrationCurve', 'OdeEuler'];
for (const c of EXPECTED) ok(files.includes(c + '.js'), c + ' exists');
for (const [f, s] of Object.entries(src)) {
  const code = s.replace(/\/\/.*$/gm, '');
  ok(!/#[0-9a-fA-F]{3,8}\b/.test(code), f + ': no hex colour');
  ok(!/rgba?\(/.test(code), f + ': no rgb colour');
  ok(!/(fill|stroke|color|backgroundColor)\s*[=:]\s*["'](?!none)[a-z]+["']/.test(code), f + ': no named colour');
  ok(!/from ['"](?!react|react-native|react-native-svg|\.|\.\.)/.test(code), f + ': no extra dependency');
}
for (const c of EXPECTED) {
  const s = src[c + '.js'];
  ok(/useTheme\(\)/.test(s), c + ' uses theme tokens');
  ok(/<Figure[^>]*label=/.test(s), c + ' has a textual description of the figure');
  ok(/readout=/.test(s), c + ' shows values as text');
  ok(/StepControl|Choice/.test(s), c + ' has button controls');
}
// Interactive objects that are dragged also have buttons; drag-capable ones listed
for (const c of ['TangentExplorer', 'SequencePlot', 'IntegralArea', 'ProjectileLab', 'VectorPlayground', 'TitrationCurve']) ok(/useDrag\(/.test(src[c + '.js']) && /StepControl/.test(src[c + '.js']), c + ' drag + buttons');
ok(/reduceMotion/.test(src['ProjectileLab.js']), 'projectile respects reduced motion');
ok(!/requestAnimationFrame|Animated/.test(Object.entries(src).filter(([f]) => f !== 'ProjectileLab.js').map(([, s]) => s).join('\n')), 'no other animation');
// Touch targets: StepControl and Button are ≥ TOUCH.min; halos ≥ 20 px radius on handles
ok(/minHeight: TOUCH\.min/.test(src['kit.js']) && /minWidth: TOUCH\.comfortable/.test(src['kit.js']));
for (const c of ['TangentExplorer', 'IntegralArea', 'ProjectileLab', 'VectorPlayground', 'TitrationCurve']) ok(/r=\{(20|22)\}/.test(src[c + '.js']), c + ' handle halo ≥ 40 pt');
// Shelf ↔ components
const shelf = src['LabShelf.js'];
const used = new Set([...FREE_EXPLORE.map(o => o.component), ...CATALOG.flatMap(t => labObjectsFor({ topic: t.id, subject: t.subject, chapter: t.chapter, point: t.point, session: 2027, confirmed: true, method: 'selection' }).map(o => o.component))]);
for (const c of used) ok(new RegExp(`import ${c} from './${c}'`).test(shelf) && new RegExp('COMPONENTS = \\{[^}]*\\b' + c + '\\b').test(shelf), c + ' wired in shelf');
ok(/FREE_LABEL/.test(shelf), 'free exploration labelled');
console.log(`lab-ui: ${n} assertions`);
