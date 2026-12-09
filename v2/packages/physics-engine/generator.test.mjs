import assert from 'node:assert/strict';
import { generatePhysics, diagnosePhysics, PHYSICS_TOPICS, PHYS_MISCONCEPTIONS } from './generator.mjs';
import { auditPhysics } from './audit.mjs';
import { checkQuantity } from './quantity.mjs';
import { formatQuantity, convert, parseUnit, siUnit } from './units.mjs';
import { COURSE_ORDER, COURSE_EXTENSIONS } from '../learning-engine/course-extensions.mjs';
import { CATALOG } from '../learning-engine/chapter-lock.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const catalogue = [...CATALOG, ...COURSE_EXTENSIONS].filter(p => p.subject === 'physics').map(p => p.exercise.prompt);
ok(catalogue.length >= 6, 'physics catalogue read from the learning engine');
ok(PHYSICS_TOPICS.every(t => COURSE_ORDER.kinematics.includes(t)), 'every generator topic is a kinematics point of the course');
ok(PHYSICS_TOPICS.length === 5, 'five generated points (reference is conceptual, not computed)');

for (const topic of PHYSICS_TOPICS) {
  const served = [];
  for (let seed = 1; seed <= 200; seed++) {
    const item = generatePhysics(topic, seed * 104729, { exclude: [...catalogue, ...served] });
    const a = auditPhysics(item);
    ok(a.recognised && a.ok, `ré-audit ${item.id}: ${a.error}`);
    const shown = formatQuantity(item.expected.value, item.expected.unit);
    // the answer key, typed by a student, is read back as correct; and SI ↔ unit is coherent
    const d = diagnosePhysics(item, shown);
    ok(d.ok && d.status === 'correct', `answer key accepted: ${item.id} ${shown}`);
    ok(Math.abs(a.si - convert(item.expected.value, item.expected.unit, siUnitOf(item.expected.unit))) < 1e-9 * Math.max(1, Math.abs(a.si)), 'expected value = independent SI recomputation');
    ok(item.explanation.includes(shown) && !/-/.test(item.explanation) && !/(^|[^a-zé])-/i.test(item.prompt) && /[.]$/.test(item.explanation), `explanation quotes the result, uses “−”: ${item.explanation}`);
    ok(!/\bNaN\b|undefined|Infinity/.test(item.prompt + item.explanation + item.hint), 'no rendering artefact');
    ok(item.hint && !item.hint.includes(shown), 'hint does not give the answer');
    ok(!catalogue.includes(item.prompt) && !served.includes(item.prompt), 'no duplicate prompt, differs from the catalogue');
    const specific = item.misconceptions.filter(m => typeof m.value === 'number');
    ok(specific.length >= 1 && item.misconceptions.every(m => PHYS_MISCONCEPTIONS[m.id] && m.label && m.repair), 'tagged misconceptions');
    // each specific misconception, typed in the expected unit, is diagnosed as itself
    for (const m of specific) {
      const typed = formatQuantity(convert(m.value, siUnitOf(item.expected.unit), item.expected.unit), item.expected.unit, { sig: 10 });
      const dm = diagnosePhysics(item, typed);
      ok(!dm.ok, `misconception value is not accepted: ${item.id} ${m.id}`);
      ok(dm.id === m.id, `diagnosis ${item.id}: ${typed} -> ${dm.id}, expected ${m.id}`);
    }
    served.push(item.prompt);
  }
  ok(new Set(served).size === 200, `${topic}: 200 distinct prompts`);
}
function siUnitOf(unit) { return siUnit(parseUnit(unit).dim); }

// determinism (resumable sessions) and topic independence
assert.deepEqual(generatePhysics('velocity', 42), generatePhysics('velocity', 42)); n++;
ok(generatePhysics('velocity', 42).prompt.replace('x(t)', '') !== generatePhysics('acceleration', 42).prompt.replace('vₓ(t)', ''), 'same seed, unrelated items per point');

// ---- targeted diagnoses
const vel = generatePhysics('velocity', 7), v = vel.expected.value;
const diag = a => diagnosePhysics(vel, a);
ok(diag(`${v}`).id === 'missing-unit', 'unit forgotten');
ok(diag(`${v} m`).id === 'wrong-dimension' || diag(`${v} m`).id === 'not-derived', 'wrong dimension');
ok(diag(`${(v * 3.6).toFixed(4)} m/s`).id === 'kmh-ms' && diag(`${v} km/h`).id === 'kmh-ms', 'km/h – m/s confusion');
ok(diag('n’importe quoi').id === 'unreadable', 'unreadable');
const nd = vel.misconceptions.find(m => m.id === 'not-derived' || m.id === 'coefficient-dropped');
ok(diag(`${nd.value} m`).id === nd.id, 'specific error recognised even with a length unit');
ok(diag(`${v} m·s⁻¹`).ok && diag(`${v * 3.6} km/h`).ok, 'another unit is fine when none is imposed');

let uni; for (let s = 1; !uni; s++) { const it = generatePhysics('uniform', s); if (it.expected.unit === 'm·s⁻¹') uni = it; }
const kmh = uni.expected.value * 3.6;
const du = diagnosePhysics(uni, `${kmh} km/h`);
ok(!du.ok && du.id === 'asked-unit' && du.status === 'correct-other-unit' && /m·s⁻¹/.test(du.repair), 'imposed unit not respected');
ok(diagnosePhysics(uni, `${kmh} m/s`).id === 'kmh-ms', 'km/h value labelled m/s');
ok(diagnosePhysics(uni, `${uni.expected.value * 60} m/s`).id === 'time-not-converted', 'minutes left unconverted');

const acc = generatePhysics('uniform_accel', 3);
ok(diagnosePhysics(acc, `${acc.expected.value} m/s`).id === 'wrong-dimension', 'acceleration given in m·s⁻¹');
ok(diagnosePhysics(acc, `${-acc.expected.value} m/s²`).id === 'sign-reversed', 'Δv computed backwards');
const pos = generatePhysics('position', 11), sq = pos.misconceptions.find(m => m.id === 'sqrt-forgotten');
ok(diagnosePhysics(pos, `${sq.value} m²`).id === 'sqrt-forgotten', 'square root forgotten (m²)');

// ---- refusals
assert.throws(() => generatePhysics('reference', 1), /Aucun générateur/); n++;
assert.throws(() => generatePhysics('philosophy', 1)); n++;
// tampered item: the auditor catches a wrong key
const bad = { ...vel, expected: { ...vel.expected, value: v + 1 } };
ok(!auditPhysics(bad).ok, 'auditor rejects a wrong expected value');
ok(!auditPhysics({ ...vel, explanation: 'Pas de résultat.' }).ok, 'auditor rejects an explanation without the result');
ok(auditPhysics({ ...vel, prompt: 'Énoncé inconnu.' }).recognised === false, 'auditor never guesses');
ok(checkQuantity(formatQuantity(vel.expected.value, vel.expected.unit), vel.expected).ok, 'formatted key readable');
console.log(`${n} physics generator assertions passed · ${PHYSICS_TOPICS.length} points × 200 seeds re-audited`);
{ const { PHYSICS_TOPICS: light } = await import('./topics.mjs'); const { PHYSICS_TOPICS } = await import('./generator.mjs');
  if (JSON.stringify(light) !== JSON.stringify(PHYSICS_TOPICS)) throw new Error('topics.mjs out of sync with generator builders');
  console.log('physics topics list in sync with the generator'); }
