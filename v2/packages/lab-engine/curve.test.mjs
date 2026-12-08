import assert from 'node:assert/strict';
import { parsePoly, Poly } from '../math-engine/poly.mjs';
import { evalFloat, makeViewport, toScreen, toWorld, sampleCurve, curvePath, tangentAt, tangentSegment, polyText, describeTangent, gridTicks, fitY } from './curve.mjs';
import { fmtRat, fmt, toRat, snap, R, rat } from './num.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const close = (a, b, e = 1e-9, m) => ok(Math.abs(a - b) <= e, m || `${a} ≈ ${b}`);

// number formatting
eq(fmtRat(rat(-3n, 2n)), '−1,5'); eq(fmtRat(rat(1n, 3n)), '1/3'); eq(fmtRat(rat(7n)), '7'); eq(fmtRat(rat(1n, 8n)), '0,125');
eq(fmtRat(rat(-2n, 7n)), '−2/7'); eq(fmt(-0.0001), '0'); eq(fmt(2.5), '2,5'); eq(fmt(-3), '−3');
eq(toRat(0.35), rat(7n, 20n)); eq(toRat('−1,5'), rat(-3n, 2n)); assert.throws(() => toRat(1e-30)); n++;
eq(snap(1.234), rat(6n, 5n)); eq(snap(-0.06), rat(-1n, 10n));

// Horner equals exact evaluation
const f = parsePoly('x^3 - 3x + 1');
for (const x of [-2, -0.5, 0, 1.25, 3]) close(evalFloat(f, x), Number(Poly.evaluate(f, toRat(x)).n) / Number(Poly.evaluate(f, toRat(x)).d));
eq(evalFloat(new Map(), 3), 0);

// viewport round trip and orientation
const vp = makeViewport({ xMin: -2, xMax: 2, yMin: -1, yMax: 3, width: 400, height: 200, padding: 10 });
eq(toScreen(vp, -2, 3), { px: 10, py: 10 }); eq(toScreen(vp, 2, -1), { px: 390, py: 190 });
for (const [x, y] of [[0, 0], [1.3, -0.7], [-1.9, 2.2]]) { const s = toScreen(vp, x, y), w = toWorld(vp, s.px, s.py); close(w.x, x); close(w.y, y); }
assert.throws(() => makeViewport({ xMin: 1, xMax: 1, yMin: 0, yMax: 1, width: 10, height: 10 })); n++;

// sampling and path
const s = sampleCurve(parsePoly('x^2'), -1, 1, 4);
eq(s.map(p => p.x), [-1, -0.5, 0, 0.5, 1]); eq(s.map(p => p.y), [1, 0.25, 0, 0.25, 1]);
const path = curvePath(parsePoly('x^2'), vp, 10);
ok(path.startsWith('M') && path.split('L').length === 11, 'path has n+1 points');
const big = curvePath(parsePoly('x^12'), makeViewport({ xMin: -5, xMax: 5, yMin: -1, yMax: 1, width: 100, height: 100 }), 50);
ok(big.split(/[ML ]+/).filter(Boolean).every(v => Math.abs(+v) < 1000), 'clamped path stays bounded');
const fy = fitY(parsePoly('x^2'), -2, 2); ok(fy.yMin < 0 && fy.yMax > 4);
eq(gridTicks(-2, 2, 4), [-2, -1, 0, 1, 2]); eq(gridTicks(0, 100, 5), [0, 20, 40, 60, 80, 100]);

// exact tangent: f(x)=x² at 2 → y = 4x − 4 (catalogue item), slope 4
const t = tangentAt(parsePoly('x^2'), 2);
eq(t.slopeText, '4'); eq(t.equation, 'y = 4x − 4'); eq(t.readout, 'f′(2) = 4');
// x³ − 3x + 1 at a = 1/2: f′ = 3x² − 3 → −9/4 ; f(1/2) = 1/8 − 3/2 + 1 = −3/8
const t2 = tangentAt(f, '0,5');
eq(t2.slope, rat(-9n, 4n)); eq(t2.fa, rat(-3n, 8n)); eq(t2.readout, 'f′(0,5) = −2,25');
// tangent line passes through A and has the derivative as slope, exactly
ok(R.eq(Poly.evaluate(t2.line, t2.a), t2.fa)); ok(R.eq(t2.line.get(1), t2.slope));
// at a critical point the tangent is horizontal
const t3 = tangentAt(f, 1); eq(t3.slopeText, '0'); ok(/horizontale/.test(describeTangent(f, t3)));
// tangent segment endpoints lie on the line
const seg = tangentSegment(vp, t);
const w1 = toWorld(vp, seg.x1, seg.y1), w2 = toWorld(vp, seg.x2, seg.y2);
close(w1.y, 4 * w1.x - 4, 1e-9); close(w2.y, 4 * w2.x - 4, 1e-9);
// secant slopes converge to the exact derivative
let prev = Infinity;
for (const h of [0.1, 0.01, 0.001]) { const sec = (evalFloat(f, 0.5 + h) - evalFloat(f, 0.5)) / h, e = Math.abs(sec + 2.25); ok(e < prev); prev = e; }
eq(polyText(parsePoly('3x^2-4x+1')), '3x² − 4x + 1'); eq(polyText(parsePoly('x^3/3')), '(1/3)x³'); eq(polyText(parsePoly('x/2-1')), '0,5x − 1');
console.log(`curve: ${n} assertions`);
