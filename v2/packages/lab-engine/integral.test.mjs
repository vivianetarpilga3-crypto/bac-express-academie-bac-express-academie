import assert from 'node:assert/strict';
import { parsePoly, Poly } from '../math-engine/poly.mjs';
import { primitive, integral, riemann, riemannRects, describeIntegral } from './integral.mjs';
import { rat, toFloat } from './num.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

// primitive: derivative of F is f (exact)
for (const s of ['3x^2-4x+1', 'x^3/2+x-7', '5', '(x-1)(x+2)']) ok(Poly.equals(Poly.derive(primitive(parsePoly(s))), parsePoly(s)), s);
eq(Poly.str(primitive(parsePoly('3x^2+2x+1'))), 'x^3+x^2+x');
// hand-computed integrals
eq(integral(parsePoly('x^2'), 0, 1), rat(1n, 3n));
eq(integral(parsePoly('x^2'), 0, 3), rat(9n));
eq(integral(parsePoly('3x^2-4x+1'), 0, 2), rat(2n));      // [x³−2x²+x]₀² = 8−8+2
eq(integral(parsePoly('x'), -1, 1), rat(0n));              // odd function
eq(integral(parsePoly('x^3'), 2, 0), rat(-4n));            // reversed bounds
eq(integral(parsePoly('x^2'), '0,5', '1,5'), rat(13n, 12n)); // (27/8 − 1/8)/3
// additivity (Chasles)
const f = parsePoly('x^3-2x+1');
eq(integral(f, -1, 2), (() => { const a = integral(f, -1, 0.5), b = integral(f, 0.5, 2); return rat(a.n * b.d + b.n * a.d, a.d * b.d); })());
// Riemann sums: exact on constants, midpoint exact on affine, convergence with decreasing error
ok(Math.abs(riemann(parsePoly('4'), 0, 3, 7, 'left') - 12) < 1e-12);
ok(Math.abs(riemann(parsePoly('2x+1'), 0, 2, 3, 'mid') - 6) < 1e-12);
eq(riemann(parsePoly('x^2'), 0, 1, 4, 'left'), (0 + 1 / 16 + 4 / 16 + 9 / 16) / 4);   // 14/64
eq(riemann(parsePoly('x^2'), 0, 1, 4, 'right'), (1 / 16 + 4 / 16 + 9 / 16 + 1) / 4);  // 30/64
for (const m of ['left', 'right', 'mid']) {
  const I = toFloat(integral(f, 0, 2)); let prev = Infinity;
  for (const N of [4, 8, 16, 32, 64, 128]) { const e = Math.abs(riemann(f, 0, 2, N, m) - I); ok(e < prev, `${m} ${N}`); prev = e; }
  ok(prev < (m === 'mid' ? 1e-3 : 5e-2), `${m} final error ${prev}`);
}
// order: doubling n halves the left error (≈ 1/n) and quarters the midpoint error (≈ 1/n²)
const I = toFloat(integral(f, 0, 2));
const rL = Math.abs(riemann(f, 0, 2, 200, 'left') - I) / Math.abs(riemann(f, 0, 2, 400, 'left') - I);
const rM = Math.abs(riemann(f, 0, 2, 200, 'mid') - I) / Math.abs(riemann(f, 0, 2, 400, 'mid') - I);
ok(Math.abs(rL - 2) < 0.05, 'left order 1: ' + rL); ok(Math.abs(rM - 4) < 0.05, 'mid order 2: ' + rM);
// increasing function: left ≤ ∫ ≤ right
ok(riemann(parsePoly('x^2'), 0, 1, 10, 'left') < 1 / 3 && riemann(parsePoly('x^2'), 0, 1, 10, 'right') > 1 / 3);
const rects = riemannRects(parsePoly('x^2'), 0, 1, 4, 'left');
eq(rects.length, 4); eq(rects.map(r => r.x), [0, 0.25, 0.5, 0.75]); eq(rects[1].height, 1 / 16);
ok(Math.abs(rects.reduce((s, r) => s + r.width * r.height, 0) - riemann(parsePoly('x^2'), 0, 1, 4, 'left')) < 1e-15);
assert.throws(() => riemann(f, 0, 1, 0)); assert.throws(() => riemann(f, 0, 1, 3, 'trapeze')); n += 2;
ok(/1\/3 exactement/.test(describeIntegral(parsePoly('x^2'), 0, 1, 10, 'mid')));
console.log(`integral: ${n} assertions`);
