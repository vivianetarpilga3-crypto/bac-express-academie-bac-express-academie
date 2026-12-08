// BAC EXPRESS — Laboratoire. Sign tables (product of affine factors, polynomial of degree ≤ 3)
// and variation tables (polynomial of degree ≤ 3), with exact values.
// Exactness: roots live in Q(√s) (a + b√s, rationals a, b, squarefree s). Degree 3 roots are
// found through the rational root theorem then the quadratic quotient; a cubic without a
// rational root is refused explicitly rather than approximated.
import { Poly } from '../math-engine/poly.mjs';
import { rat, R, toRat, toFloat, fmtRat, cmp } from './num.mjs';

// ---------- numbers a + b√s ----------
const ZERO = rat(0), ONE = rat(1);
const babs = x => (x < 0n ? -x : x);
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
const blcm = (a, b) => a / bgcd(a, b) * b;
export const MAX_RADICAND = 10n ** 14n;

/** Split a positive integer m into k²·s with s squarefree. */
function squarefree(m) {
  if (m > MAX_RADICAND) throw new RangeError('Radicande trop grand pour un calcul exact');
  let k = 1n, s = 1n, rest = m;
  for (let p = 2n; p * p <= rest; p++) {
    let e = 0n;
    while (rest % p === 0n) { rest /= p; e++; }
    k *= p ** (e / 2n); if (e % 2n) s *= p;
  }
  return { k, s: s * rest };
}
/** √r for a rational r ≥ 0, as coef·√s. */
export function sqrtRat(r) {
  if (R.sign(r) < 0) throw new RangeError('Racine carrée d’un nombre négatif');
  if (R.sign(r) === 0) return { coef: ZERO, s: 1n };
  const { k, s } = squarefree(r.n * r.d);
  return { coef: rat(k, r.d), s };
}
export const surd = (a, b = ZERO, s = 1n) => (R.sign(b) === 0 || s === 1n ? { a: s === 1n ? R.add(a, b) : a, b: ZERO, s: 1n } : { a, b, s });
const same = (x, y) => { if (x.s !== y.s && x.s !== 1n && y.s !== 1n) throw new RangeError('Corps quadratiques différents'); return x.s === 1n ? y.s : x.s; };
export const S = {
  add: (x, y) => surd(R.add(x.a, y.a), R.add(x.b, y.b), same(x, y)),
  mul: (x, y) => { const s = same(x, y); return surd(R.add(R.mul(x.a, y.a), R.mul(R.mul(x.b, y.b), rat(s))), R.add(R.mul(x.a, y.b), R.mul(x.b, y.a)), s); },
  eq: (x, y) => R.eq(x.a, y.a) && R.eq(x.b, y.b) && (R.sign(x.b) === 0 || x.s === y.s),
  float: x => toFloat(x.a) + toFloat(x.b) * Math.sqrt(Number(x.s)),
  fromRat: r => surd(r),
};
/** Exact display: 2, −3/2, √3, (1 − √5)/2, −2√3/9. */
export function fmtSurd(x) {
  if (R.sign(x.b) === 0) return fmtRat(x.a);
  const L = blcm(x.a.d, x.b.d), P = x.a.n * L / x.a.d, Q = x.b.n * L / x.b.d;
  const rad = (q, lead) => { const m = babs(q) === 1n ? '' : String(babs(q)); return (q < 0n ? (lead ? '−' : ' − ') : (lead ? '' : ' + ')) + m + '√' + x.s; };
  const num = P === 0n ? rad(Q, true) : (P < 0n ? '−' : '') + babs(P) + rad(Q, false);
  if (L === 1n) return num;
  return P === 0n ? `${num}/${L}` : `(${num})/${L}`;
}
/** Exact polynomial value at a + b√s (Horner in Q(√s)). */
export function evalSurd(poly, x) {
  let y = surd(ZERO);
  for (let k = Poly.degree(poly); k >= 0; k--) y = S.add(S.mul(y, x), surd(poly.get(k) || ZERO));
  return y;
}

// ---------- exact roots for degree ≤ 3 ----------
const coef = (p, k) => p.get(k) || ZERO;
function divisors(n) {
  n = babs(n);
  if (n > MAX_RADICAND) throw new RangeError('Coefficients trop grands pour la recherche de racines rationnelles');
  const out = [];
  for (let d = 1n; d * d <= n; d++) if (n % d === 0n) { out.push(d); if (d * d !== n) out.push(n / d); }
  return out;
}
function quadraticRoots(a, b, c) {
  const delta = R.sub(R.mul(b, b), R.mul(rat(4), R.mul(a, c)));
  const twoA = R.mul(rat(2), a), base = R.div(R.mul(b, rat(-1)), twoA);
  const sd = R.sign(delta);
  if (sd < 0) return { delta, roots: [] };
  if (sd === 0) return { delta, roots: [{ value: surd(base), mult: 2 }] };
  const { coef: k, s } = sqrtRat(delta);
  const off = R.div(k, twoA);
  const r1 = surd(base, R.mul(off, rat(-1)), s), r2 = surd(base, off, s);
  return { delta, roots: [{ value: r1, mult: 1 }, { value: r2, mult: 1 }] };
}
function mergeRoots(list) {
  const out = [];
  for (const r of list) { const hit = out.find(o => S.eq(o.value, r.value)); if (hit) hit.mult += r.mult; else out.push({ ...r }); }
  return out.sort((p, q) => S.float(p.value) - S.float(q.value));
}

/** Exact real roots with multiplicity of a non-zero polynomial of degree ≤ 3. */
export function polyRoots(poly) {
  const deg = Poly.degree(poly);
  if (deg === -Infinity) throw new RangeError('Polynôme nul : tout réel est racine');
  if (deg > 3) throw new RangeError('Degré supérieur à 3 : hors du périmètre exact du laboratoire');
  if (deg === 0) return [];
  if (deg === 1) return [{ value: surd(R.div(R.mul(coef(poly, 0), rat(-1)), coef(poly, 1))), mult: 1 }];
  if (deg === 2) return mergeRoots(quadraticRoots(coef(poly, 2), coef(poly, 1), coef(poly, 0)).roots);
  // Degree 3: clear denominators, look for a rational root p/q (p | a0, q | a3).
  let L = 1n; for (const [, c] of poly) L = blcm(L, c.d);
  const ints = [0, 1, 2, 3].map(k => coef(poly, k).n * L / coef(poly, k).d);
  let root = null;
  if (ints[0] === 0n) root = ZERO;
  else {
    search: for (const p of divisors(ints[0])) for (const q of divisors(ints[3])) for (const sg of [1n, -1n]) {
      const r = rat(sg * p, q);
      if (R.sign(Poly.evaluate(poly, r)) === 0) { root = r; break search; }
    }
  }
  if (!root) throw new RangeError('Polynôme de degré 3 sans racine rationnelle : racines non calculables exactement ici');
  // Synthetic division by (x − root): quotient a x² + b' x + c'.
  const a3 = coef(poly, 3), b2 = R.add(coef(poly, 2), R.mul(a3, root)), c1 = R.add(coef(poly, 1), R.mul(b2, root));
  return mergeRoots([{ value: surd(root), mult: 1 }, ...quadraticRoots(a3, b2, c1).roots]);
}

// ---------- sign tables ----------
const SIGN = s => (s > 0 ? '+' : s < 0 ? '−' : '0');

/**
 * Sign table of k·∏(aᵢx + bᵢ). factors: [{a, b, label?}] with aᵢ ≠ 0.
 * Returns { points: [{value, text}], rows: [{label, intervals:[sign], at:['0'|'']}] } where
 * intervals has points.length + 1 entries (from −∞ to +∞).
 */
export function signTable(factors, constant = 1) {
  if (!Array.isArray(factors) || !factors.length) throw new RangeError('Au moins un facteur affine attendu');
  const k = toRat(constant);
  if (R.sign(k) === 0) throw new RangeError('Constante nulle : produit identiquement nul');
  const fs = factors.map(f => {
    const a = toRat(f.a), b = toRat(f.b);
    if (R.sign(a) === 0) throw new RangeError('Facteur non affine (coefficient de x nul)');
    const zero = R.div(R.mul(b, rat(-1)), a);
    return { a, b, zero, label: f.label || affineLabel(a, b) };
  });
  const pts = [];
  for (const f of fs) if (!pts.some(p => R.eq(p, f.zero))) pts.push(f.zero);
  pts.sort(cmp);
  const rows = fs.map(f => ({
    label: f.label,
    intervals: Array.from({ length: pts.length + 1 }, (_, i) => SIGN(i > 0 && cmp(pts[i - 1], f.zero) >= 0 ? R.sign(f.a) : -R.sign(f.a))),
    at: pts.map(p => (R.eq(p, f.zero) ? '0' : '')),
  }));
  if (R.sign(k) < 0 || !R.eq(k, ONE)) rows.unshift({ label: fmtRat(k), intervals: pts.map(() => SIGN(R.sign(k))).concat(SIGN(R.sign(k))), at: pts.map(() => '') });
  const product = {
    label: 'Produit',
    intervals: Array.from({ length: pts.length + 1 }, (_, i) => SIGN(rows.reduce((s, r) => s * (r.intervals[i] === '+' ? 1 : -1), 1))),
    at: pts.map((_, j) => (rows.some(r => r.at[j] === '0') ? '0' : '')),
    total: true,
  };
  return { points: pts.map(p => ({ value: toFloat(p), exact: surd(p), text: fmtRat(p) })), rows: [...rows, product] };
}

export function affineLabel(a, b) {
  const ax = R.eq(a, ONE) ? 'x' : R.eq(a, rat(-1)) ? '−x' : fmtRat(a) + 'x';
  const sb = R.sign(b);
  return sb === 0 ? ax : `${ax} ${sb > 0 ? '+' : '−'} ${fmtRat(sb > 0 ? b : R.mul(b, rat(-1)))}`;
}

/** Signs of a polynomial on the intervals cut by its roots (multiplicity rule, exact). */
function signsAround(poly, roots) {
  const lead = R.sign(coef(poly, Poly.degree(poly)));
  const out = new Array(roots.length + 1);
  out[roots.length] = lead;
  for (let i = roots.length - 1; i >= 0; i--) out[i] = roots[i].mult % 2 ? -out[i + 1] : out[i + 1];
  return out;
}

/** Sign table of a polynomial of degree ≤ 3 (exact roots, explicit refusal otherwise). */
export function polySignTable(poly, label = 'f(x)') {
  const roots = polyRoots(poly), signs = signsAround(poly, roots);
  return {
    points: roots.map(r => ({ value: S.float(r.value), exact: r.value, text: fmtSurd(r.value), mult: r.mult })),
    rows: [{ label, intervals: signs.map(SIGN), at: roots.map(() => '0'), total: true }],
  };
}

/**
 * Variation table of a polynomial of degree ≤ 3. Critical points are the exact roots of f′
 * (degree ≤ 2, discriminant); extremum values are exact in Q(√s).
 */
export function variationTable(poly) {
  const deg = Poly.degree(poly);
  if (deg === -Infinity || deg > 3) throw new RangeError('Tableau de variations limité aux polynômes de degré 0 à 3');
  const d = Poly.derive(poly);
  const crit = Poly.degree(d) >= 1 ? polyRoots(d) : [];
  const dsigns = Poly.degree(d) >= 0 ? signsAround(d, crit) : [0];
  const lead = R.sign(coef(poly, deg));
  const limit = side => (deg === 0 ? fmtRat(coef(poly, 0)) : (side > 0 ? lead : lead * (deg % 2 ? -1 : 1)) > 0 ? '+∞' : '−∞');
  const nodes = crit.map((c, i) => {
    const v = evalSurd(poly, c.value), before = dsigns[i], after = dsigns[i + 1];
    return {
      x: c.value, xText: fmtSurd(c.value), xValue: S.float(c.value),
      y: v, yText: fmtSurd(v), yValue: S.float(v),
      extremum: before > 0 && after < 0 ? 'max' : before < 0 && after > 0 ? 'min' : null,
    };
  });
  return {
    derivative: d,
    points: nodes,
    derivativeSigns: dsigns.map(SIGN),
    arrows: dsigns.map(s => (s > 0 ? 'up' : s < 0 ? 'down' : 'const')),
    limits: { left: limit(-1), right: limit(1) },
  };
}

/** Screen-reader description of a variation table. */
export function describeVariation(tab, name = 'f') {
  const word = { up: 'croissante', down: 'décroissante', const: 'constante' };
  const bounds = ['−∞', ...tab.points.map(p => p.xText), '+∞'];
  const parts = tab.arrows.map((a, i) => `${name} est ${word[a]} sur ]${bounds[i]} ; ${bounds[i + 1]}[`);
  const ext = tab.points.filter(p => p.extremum).map((p, i) => `${p.extremum === 'max' ? (i ? 'maximum' : 'Maximum') : (i ? 'minimum' : 'Minimum')} local ${p.yText} atteint en x = ${p.xText}`);
  return parts.join(', ') + '.' + (ext.length ? ' ' + ext.join(' ; ') + '.' : '');
}

/** Screen-reader description of a sign table's last row. */
export function describeSigns(tab) {
  const row = tab.rows[tab.rows.length - 1];
  const bounds = ['−∞', ...tab.points.map(p => p.text), '+∞'];
  const word = { '+': 'positif', '−': 'négatif', '0': 'nul' };
  return row.intervals.map((s, i) => `${row.label} ${word[s]} sur ]${bounds[i]} ; ${bounds[i + 1]}[`).join(', ') +
    (tab.points.length ? `, nul en ${tab.points.filter((_, j) => row.at[j] === '0').map(p => p.text).join(' et ')}.` : '.');
}
