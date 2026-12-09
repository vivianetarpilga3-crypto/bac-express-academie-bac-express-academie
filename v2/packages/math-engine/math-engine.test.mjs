import assert from 'node:assert/strict';
import { normalize, parsePoly, parseLine, Poly, R, rat, tangent, affineZero, equivalent, parseNumber } from './poly.mjs';
import { auditItem, auditAll, quantity } from './audit.mjs';
import { TOPICS } from '../learning-engine/guided-rescue.mjs';
import { CATALOG } from '../learning-engine/chapter-lock.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

// --- algebra ---
eq(normalize('3x² − 4x'), '3x^2-4x');
eq(Poly.str(parsePoly('x²−4x+3')), 'x^2-4x+3');
eq(Poly.str(Poly.derive(parsePoly('4x²−x+8'))), '8x-1');
eq(Poly.str(Poly.derive(parsePoly('2(x+1)²'))), '4x+4');
eq(Poly.str(parsePoly('(x−1)(x+1)')), 'x^2-1');
eq(R.str(Poly.evaluate(parsePoly('x²+2x'), parseNumber('−3'))), '3');
eq(Poly.str(tangent(parsePoly('x²'), rat(3))), '6x-9');
eq(R.str(affineZero(parsePoly('3x+9'))), '-3');
eq(R.str(parseNumber('1/2')), '1/2');
eq(R.str(parseNumber('0,25')), '1/4');
ok(Poly.equals(parseLine('y=2x−1'), parsePoly('−1+2x')), 'line parsing');
ok(equivalent('2(x-2)', '2x−4'), 'equivalent forms accepted');
ok(!equivalent('2x+4', '2x−4'), 'wrong answer rejected');
ok(!equivalent('sin(x)', 'x'), 'out-of-grammar input rejected, never guessed');
ok(equivalent('6t', '6t', 't'), 'other variable');
assert.throws(() => parsePoly('x^'), SyntaxError); n++;
assert.throws(() => parsePoly('x/(x+1)'), SyntaxError); n++;
assert.throws(() => rat(1, 0), RangeError); n++;
eq(quantity('3 m·s⁻²').unit, 'm.s^-2');

// --- auditor detects wrong keys and ambiguous items ---
const bad = auditItem({ prompt: 'Dérive x³.', choices: ['x²', '3x²', '3x³'], correct: 0 });
ok(bad.recognised && !bad.ok && bad.matches[0] === 1, 'wrong answer key detected');
const amb = auditItem({ prompt: 'Dérive 2x.', choices: ['2', '2', '0'], correct: 0 });
ok(!amb.ok && amb.matches.length === 2, 'ambiguous item detected');
const none = auditItem({ prompt: 'Que vaut l’intégrale ?', choices: ['1', '2', '3'], correct: 0 });
ok(!none.recognised && none.ok === null, 'unknown prompt is not guessed');
const incoherent = auditItem({ prompt: 'Sur une droite orientée, vₓ vaut 2, 5 et 9 m·s⁻¹ aux dates 0, 1, 2 s, avec aₓ constant. Que vaut aₓ ?', choices: ['3 m·s⁻²', '4 m·s⁻²', '7 m·s⁻²'], correct: 0 });
ok(!incoherent.ok && /incohérentes/.test(incoherent.error), 'inconsistent physical data flagged');
const wrongUnit = auditItem({ prompt: 'M a pour coordonnées (6 m ; 8 m). Quelle est la norme de OM⃗ ?', choices: ['10 m·s⁻¹', '10 m', '14 m'], correct: 0 });
ok(!wrongUnit.ok && wrongUnit.matches[0] === 1, 'unit checked, not only value');

// --- full catalogue audit (guided rescue items + chapter exercises) ---
const items = [
  ...TOPICS.flatMap(t => t.items),
  ...CATALOG.filter(t => t.exercise?.choices).map(t => ({ id: t.id + ':exercise', ...t.exercise })),
];
const report = auditAll(items);
for (const f of report.failures) console.error('MATH AUDIT FAILURE', f.id, f.prompt, f.matches, f.error || '');
eq(report.failures.length, 0, 'every recognised item has exactly one correct key');
const maths = TOPICS.flatMap(t => t.items);
eq(auditAll(maths).recognised, maths.length, 'all guided maths items are recomputed');
ok(report.coverage >= 0.9, 'catalogue coverage ≥ 90 % (got ' + (report.coverage * 100).toFixed(1) + ' %)');
console.log(`${n} math-engine assertions passed · catalogue audit ${report.recognised}/${report.total} items recomputed, 0 erreur`);
// review findings: ambiguous digit after x or ')' is refused; bounded exponent
assert.equal(equivalent('x2', '2x'), false); assert.equal(equivalent('3x2', '6x'), false);
assert.throws(() => parsePoly('2(x+1)3'), SyntaxError); assert.throws(() => parsePoly('(x+1)^600'), SyntaxError);
assert.equal(Poly.str(parsePoly('x(x+1)')), 'x^2+x');
console.log('ambiguous implicit products refused, exponent bounded');
{ // review 2026-12-09 (security M1): pathological inputs fail fast, never freeze the UI
  const { parsePoly } = await import('./poly.mjs');
  const { readAnswer } = await import('./free-answer.mjs');
  const evil = ['((x+3)^12)^12*((x+3)^12)^12*((x+3)^12)^12', '((7x+5/3)^12)^12*((7x+5/3)^12)^12', '(x+1)^12*(x+1)^12*(x+1)^12', '(99999999999x+77777777777)^12*(99999999999x+77777777777)^12*(99999999999x+77777777777)^12'];
  for (const e of evil) {
    const t = performance.now();
    let threw = false; try { parsePoly(e, 'x'); } catch (err) { threw = true; }
    try { readAnswer(e, { kind: 'polynomial' }); } catch {}
    const ms = performance.now() - t;
    if (!threw || ms > 50) throw new Error(`DoS guard failed for ${e} (${ms.toFixed(1)} ms, threw=${threw})`);
  }
  if (parsePoly('(x+1)^12', 'x').get(12) === undefined) throw new Error('legitimate power refused');
  console.log('DoS guard: pathological expressions refused in < 50 ms');
}
