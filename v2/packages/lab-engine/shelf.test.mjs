import assert from 'node:assert/strict';
import { labObjectsFor, freeObjectsFor, FREE_EXPLORE, FREE_LABEL } from './shelf.mjs';
import { lookup, confirmContext, CATALOG } from '../learning-engine/chapter-lock.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const make = id => { const t = lookup(id); return { topic: id, subject: t.subject, chapter: t.chapter, point: t.point, session: 2027, confirmed: true, method: 'selection' }; };
const comps = id => labObjectsFor(make(id)).map(o => o.component);

eq(comps('tangent'), ['TangentExplorer']); eq(labObjectsFor(make('tangent'))[0].props.mode, 'tangent');
eq(comps('sign'), ['SignVariationTable']); eq(comps('variation'), ['SignVariationTable']);
eq(labObjectsFor(make('variation'))[0].props.mode, 'variation');
eq(comps('arith'), ['SequencePlot']); eq(labObjectsFor(make('geo'))[0].props.kind, 'geo');
eq(labObjectsFor(make('power'))[0].props, { mode: 'derivative', preset: 'power' });
eq(labObjectsFor(make('sum'))[0].props, { mode: 'derivative', preset: 'sum' });
eq(labObjectsFor(make('image'))[0].props.mode, 'image');
// Course lock in kinematics: visible prefix only, no duplicates, energy hidden
eq(comps('reference'), []);
eq(comps('position'), ['VectorPlayground']); eq(comps('velocity'), ['VectorPlayground']);
eq(comps('acceleration'), ['VectorPlayground']); eq(comps('uniform_accel'), ['VectorPlayground']); // projectile is beyond the chapter (review M3)
ok(labObjectsFor(make('uniform_accel')).every(o => o.chapter === 'kinematics' && o.counted && !o.free));
ok(CATALOG.every(t => !comps(t.id).includes('ProjectileLab')), 'projectile never offered as course work');
// zero mixing: a maths stop point never brings another maths chapter's object
for (const t of CATALOG) {
  const objs = labObjectsFor(make(t.id));
  ok(objs.every(o => lookup(o.topic).chapter === t.chapter), t.id);
}
eq(comps('freedom'), []); eq(comps('dream_virtue'), []);
// unconfirmed or inconsistent contexts are refused
assert.throws(() => labObjectsFor({ ...make('tangent'), confirmed: false })); n++;
assert.throws(() => labObjectsFor({ ...make('tangent'), chapter: 'suites' })); n++;
assert.throws(() => labObjectsFor({ ...make('tangent'), point: 'autre' })); n++;
// free exploration: flagged, uncounted, the energy projectile stays free
ok(FREE_EXPLORE.every(o => o.free && o.counted === false)); ok(/non comptée/.test(FREE_LABEL));
eq(freeObjectsFor(null), [], 'no exploration without a confirmed context');
eq(freeObjectsFor(make('uniform_accel')).map(o => o.id), ['titration', 'projectile-energy'], 'physics context: physics objects only');
eq(freeObjectsFor(make('power')).map(o => o.id), ['integral', 'probability', 'ode'], 'maths context: maths objects only');
eq(freeObjectsFor(make('freedom')), [], 'philosophy: nothing');
console.log(`shelf: ${n} assertions`);
