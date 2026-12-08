// BAC EXPRESS — Laboratoire. Exact primitive and integral of a polynomial, Riemann sums
// (left / right / midpoint) and their rectangles for drawing.
import { Poly } from '../math-engine/poly.mjs';
import { rat, R, toRat, toFloat, fmtRat } from './num.mjs';
import { evalFloat, polyText } from './curve.mjs';

/** Primitive F with F(0) = 0: Σ cₖ xᵏ⁺¹ / (k+1). */
export function primitive(poly) {
  const out = new Map();
  for (const [k, c] of poly) out.set(k + 1, R.div(c, rat(BigInt(k + 1))));
  return out;
}

/** Exact ∫ₐᵇ f(x) dx = F(b) − F(a) (signed; a > b allowed). */
export function integral(poly, a, b) {
  const F = primitive(poly);
  return R.sub(Poly.evaluate(F, toRat(b)), Poly.evaluate(F, toRat(a)));
}

const METHODS = { left: 0, right: 1, mid: 0.5 };

/** Riemann sum with n equal sub-intervals; method 'left' | 'right' | 'mid'. Float. */
export function riemann(poly, a, b, n, method = 'left') {
  if (!(method in METHODS)) throw new RangeError('Méthode left, right ou mid attendue');
  if (!Number.isInteger(n) || n < 1) throw new RangeError('Nombre de rectangles entier ≥ 1 attendu');
  const A = typeof a === 'number' ? a : toFloat(toRat(a)), B = typeof b === 'number' ? b : toFloat(toRat(b));
  const h = (B - A) / n, off = METHODS[method];
  let s = 0;
  for (let i = 0; i < n; i++) s += evalFloat(poly, A + (i + off) * h);
  return s * h;
}

/** Rectangles {x, width, height} (height signed) used by a Riemann sum. */
export function riemannRects(poly, a, b, n, method = 'left') {
  const h = (b - a) / n, off = METHODS[method];
  if (off === undefined) throw new RangeError('Méthode left, right ou mid attendue');
  return Array.from({ length: n }, (_, i) => ({ x: a + i * h, width: h, height: evalFloat(poly, a + (i + off) * h) }));
}

export function describeIntegral(poly, a, b, n, method) {
  const I = integral(poly, a, b), S = riemann(poly, a, b, n, method);
  const name = { left: 'à gauche', right: 'à droite', mid: 'au milieu' }[method];
  return `f(x) = ${polyText(poly)}. Intégrale de ${fmtRat(toRat(a))} à ${fmtRat(toRat(b))} : ${fmtRat(I)} exactement. ` +
    `Somme de Riemann ${name} avec ${n} rectangles : ${S.toFixed(4).replace('.', ',')}, écart ${Math.abs(S - toFloat(I)).toFixed(4).replace('.', ',')}.`;
}
