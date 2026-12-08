import assert from 'node:assert/strict';
import { parsePoly, Poly } from '../math-engine/poly.mjs';
import { signTable, polySignTable, variationTable, polyRoots, fmtSurd, evalSurd, sqrtRat, surd, S, describeVariation, describeSigns } from './tables.mjs';
import { rat, toFloat } from './num.mjs';
import { evalFloat } from './curve.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

// √ simplification
eq(sqrtRat(rat(12n)), { coef: rat(2n), s: 3n }); eq(sqrtRat(rat(1n, 3n)), { coef: rat(1n, 3n), s: 3n }); eq(sqrtRat(rat(9n, 4n)), { coef: rat(3n, 2n), s: 1n });
assert.throws(() => sqrtRat(rat(-1n))); n++;
eq(fmtSurd(surd(rat(1n, 2n), rat(-1n, 2n), 5n)), '(1 − √5)/2'); eq(fmtSurd(surd(rat(0n), rat(-2n, 9n), 3n)), '−2√3/9'); eq(fmtSurd(surd(rat(0n), rat(1n), 2n)), '√2');

// sign table of (x + 4)(−2x + 6): zeros −4 and 3; product − + −
const st = signTable([{ a: 1, b: 4 }, { a: -2, b: 6 }]);
eq(st.points.map(p => p.text), ['−4', '3']);
eq(st.rows.map(r => r.label), ['x + 4', '−2x + 6', 'Produit']);
eq(st.rows[0].intervals, ['−', '+', '+']); eq(st.rows[1].intervals, ['+', '+', '−']); eq(st.rows[2].intervals, ['−', '+', '−']);
eq(st.rows[0].at, ['0', '']); eq(st.rows[2].at, ['0', '0']);
ok(/négatif sur \]−∞ ; −4\[/.test(describeSigns(st)));
// catalogue item: x + 4, zero −4
eq(signTable([{ a: 1, b: 4 }]).points[0].text, '−4');
// constant factor and shared zero (x−1)², fraction zero
const st2 = signTable([{ a: 1, b: -1 }, { a: 2, b: -2 }], -3);
eq(st2.points.length, 1); eq(st2.rows.at(-1).intervals, ['−', '−']);
eq(signTable([{ a: 3, b: 1 }]).points[0].text, '−1/3');
assert.throws(() => signTable([{ a: 0, b: 1 }])); n++;
// property: product sign equals the sign of the evaluated product at sample points
for (const fs of [[{ a: 1, b: 4 }, { a: -2, b: 6 }], [{ a: 0.5, b: -1 }, { a: -1, b: -1 }, { a: 3, b: 0 }]]) {
  const tab = signTable(fs), cuts = [-Infinity, ...tab.points.map(p => p.value), Infinity];
  for (let i = 0; i < cuts.length - 1; i++) {
    const x = Number.isFinite(cuts[i]) ? (Number.isFinite(cuts[i + 1]) ? (cuts[i] + cuts[i + 1]) / 2 : cuts[i] + 1) : cuts[i + 1] - 1;
    const v = fs.reduce((p, f) => p * (f.a * x + f.b), 1);
    eq(tab.rows.at(-1).intervals[i], v > 0 ? '+' : '−');
  }
}

// exact roots
eq(polyRoots(parsePoly('x^2-5x+6')).map(r => fmtSurd(r.value)), ['2', '3']);
eq(polyRoots(parsePoly('x^2-x-1')).map(r => fmtSurd(r.value)), ['(1 − √5)/2', '(1 + √5)/2']);
eq(polyRoots(parsePoly('x^2+1')), []);
eq(polyRoots(parsePoly('(x-1)^2')).map(r => r.mult), [2]);
eq(polyRoots(parsePoly('x^3-6x^2+11x-6')).map(r => fmtSurd(r.value)), ['1', '2', '3']);
eq(polyRoots(parsePoly('2x^3-3x^2-2x')).map(r => fmtSurd(r.value)), ['−0,5', '0', '2']);
eq(polyRoots(parsePoly('x^3-2x')).map(r => fmtSurd(r.value)), ['−√2', '0', '√2']);
eq(polyRoots(parsePoly('(x-1)^2(x+2)')).map(r => [fmtSurd(r.value), r.mult]), [['−2', 1], ['1', 2]]);
eq(polyRoots(parsePoly('x^3/2-1/2')).map(r => fmtSurd(r.value)), ['1']);
assert.throws(() => polyRoots(parsePoly('x^3-2')), /sans racine rationnelle/); n++;
assert.throws(() => polyRoots(parsePoly('x^4-1')), /Degré supérieur à 3/); n++;
// property: every root is an exact zero (evaluated in Q(√s))
for (const p of ['x^2-x-1', 'x^3-2x', '3x^2-1', 'x^3-3x^2+x+1', '2x^2+3x-7']) for (const r of polyRoots(parsePoly(p))) ok(S.eq(evalSurd(parsePoly(p), r.value), surd(rat(0n))), p);
const ps = polySignTable(parsePoly('x^3-x'));
eq(ps.points.map(p => p.text), ['−1', '0', '1']); eq(ps.rows[0].intervals, ['−', '+', '−', '+']);
eq(polySignTable(parsePoly('(x-1)^2')).rows[0].intervals, ['+', '+']);

// variation tables
const v1 = variationTable(parsePoly('x^3-3x'));
eq(v1.points.map(p => [p.xText, p.yText, p.extremum]), [['−1', '2', 'max'], ['1', '−2', 'min']]);
eq(v1.arrows, ['up', 'down', 'up']); eq(v1.derivativeSigns, ['+', '−', '+']); eq(v1.limits, { left: '−∞', right: '+∞' });
const v2 = variationTable(parsePoly('x^3-x'));    // f′ = 3x² − 1, roots ±√3/3, f(√3/3) = −2√3/9
eq(v2.points.map(p => [p.xText, p.yText]), [['−√3/3', '2√3/9'], ['√3/3', '−2√3/9']]);
for (const p of v2.points) ok(Math.abs(p.yValue - evalFloat(parsePoly('x^3-x'), p.xValue)) < 1e-12);
const v3 = variationTable(parsePoly('-x^2+4x-1'));
eq(v3.points.map(p => [p.xText, p.yText, p.extremum]), [['2', '3', 'max']]); eq(v3.limits, { left: '−∞', right: '−∞' });
const v4 = variationTable(parsePoly('x^3'));        // stationary point without extremum
eq(v4.points.map(p => p.extremum), [null]); eq(v4.arrows, ['up', 'up']);
eq(variationTable(parsePoly('-2x+1')).arrows, ['down']); eq(variationTable(parsePoly('5')).arrows, ['const']); eq(variationTable(parsePoly('5')).limits, { left: '5', right: '5' });
eq(variationTable(parsePoly('x^3+x')).points, []);
assert.throws(() => variationTable(parsePoly('x^4'))); n++;
ok(/Maximum local 2 atteint en x = −1/.test(describeVariation(v1)));
// property: arrows agree with finite differences of f between nodes
for (const src of ['x^3-3x', '2x^3+3x^2-12x', '-x^3+3x^2', 'x^3-x']) {
  const p = parsePoly(src), tab = variationTable(p), cuts = [-10, ...tab.points.map(q => q.xValue), 10];
  tab.arrows.forEach((a, i) => { const d = evalFloat(p, cuts[i + 1] - 1e-6) - evalFloat(p, cuts[i] + 1e-6); eq(a, d > 0 ? 'up' : 'down', src); });
}
console.log(`tables: ${n} assertions`);
