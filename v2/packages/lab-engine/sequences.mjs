// BAC EXPRESS — Laboratoire. Arithmetic and geometric sequences with exact rationals:
// explicit terms, sums u₀ + … + uₙ, bounded threshold search.
import { rat, R, toRat, toFloat, fmtRat, cmp } from './num.mjs';

const KINDS = ['arith', 'geo'];
function check(kind) { if (!KINDS.includes(kind)) throw new RangeError('Suite arithmétique (arith) ou géométrique (geo) attendue'); }
function index(n) { if (!Number.isInteger(n) || n < 0) throw new RangeError('Rang entier naturel attendu'); return n; }

/** uₙ = u₀ + n·r (arith) or u₀·qⁿ (geo), exact. */
export function term(kind, u0, ratio, n) {
  check(kind); index(n);
  const u = toRat(u0), k = toRat(ratio);
  return kind === 'arith' ? R.add(u, R.mul(rat(BigInt(n)), k)) : R.mul(u, R.pow(k, n));
}

/** [u₀, …, u_{count−1}] computed by recurrence (uₙ₊₁ = uₙ + r or q·uₙ). */
export function terms(kind, u0, ratio, count) {
  check(kind); index(count);
  const k = toRat(ratio), out = [];
  let u = toRat(u0);
  for (let i = 0; i < count; i++) { out.push(u); u = kind === 'arith' ? R.add(u, k) : R.mul(u, k); }
  return out;
}

/** u₀ + u₁ + … + uₙ (n + 1 terms), closed formula. */
export function sum(kind, u0, ratio, n) {
  check(kind); index(n);
  const u = toRat(u0), k = toRat(ratio), count = rat(BigInt(n + 1));
  if (kind === 'arith') return R.div(R.mul(count, R.add(u, term(kind, u0, ratio, n))), rat(2));
  if (R.eq(k, rat(1))) return R.mul(count, u);
  return R.div(R.mul(u, R.sub(rat(1), R.pow(k, n + 1))), R.sub(rat(1), k));
}

/**
 * First n ≤ maxN with uₙ ≥ S (direction 'up') or uₙ ≤ S ('down').
 * Returns { n, value } or { n: null, reason } where reason distinguishes a proven
 * impossibility ('jamais') from the search bound ('borne').
 */
export function threshold(kind, u0, ratio, S, { direction = 'up', maxN = 1000 } = {}) {
  check(kind);
  if (!['up', 'down'].includes(direction)) throw new RangeError('Sens up ou down attendu');
  const target = toRat(S), k = toRat(ratio), sgn = direction === 'up' ? 1 : -1;
  const reached = v => sgn * cmp(v, target) >= 0;
  let u = toRat(u0);
  for (let n = 0; n <= maxN; n++) {
    if (reached(u)) return { n, value: u };
    // Proven impossibility: the sequence can no longer move towards the target.
    if (kind === 'arith' && sgn * R.sign(k) <= 0) return { n: null, reason: 'jamais', detail: 'La suite ne se rapproche jamais du seuil (raison de mauvais signe ou nulle).' };
    if (kind === 'geo') {
      const absq = R.sign(k) < 0 ? R.mul(k, rat(-1)) : k;
      if (R.sign(u) === 0) return { n: null, reason: 'jamais', detail: 'Tous les termes suivants sont nuls.' };
      if (cmp(absq, rat(1)) <= 0 && R.sign(k) >= 0) {
        // 0 ≤ q ≤ 1: constant sign, terms move monotonically towards 0 (or stay put if q = 1).
        if (R.eq(k, rat(1)) || sgn * R.sign(u) > 0) return { n: null, reason: 'jamais', detail: 'La suite reste constante ou s’éloigne du seuil.' };
        // Approaching 0 from the target's side: 0 itself is reached only when q = 0.
        const zeroOk = R.sign(k) === 0 ? sgn * cmp(rat(0), target) >= 0 : sgn * cmp(rat(0), target) > 0;
        if (!zeroOk) return { n: null, reason: 'jamais', detail: 'La suite tend vers 0 sans atteindre le seuil.' };
      }
      // q > 1 with the wrong sign: constant sign, |uₙ| grows, the terms run away from S.
      if (cmp(k, rat(1)) > 0 && sgn * R.sign(u) < 0) return { n: null, reason: 'jamais', detail: 'La suite s’éloigne du seuil.' };
      // −1 ≤ q < 0: alternating signs, magnitudes non-increasing, so the extreme term on the
      // target's side is u₀ or u₁; if neither reaches S, no later term will.
      if (R.sign(k) < 0 && cmp(absq, rat(1)) <= 0 && n >= 1) return { n: null, reason: 'jamais', detail: 'Suite alternée bornée : le seuil n’est jamais atteint.' };
    }
    u = kind === 'arith' ? R.add(u, k) : R.mul(u, k);
  }
  return { n: null, reason: 'borne', detail: `Seuil non atteint pour n ≤ ${maxN}.` };
}

/** Screen-reader description. */
export function describeSequence(kind, u0, ratio, shown, S) {
  const name = kind === 'arith' ? 'arithmétique de raison r = ' : 'géométrique de raison q = ';
  const list = terms(kind, u0, ratio, shown).map((v, i) => `u${i} = ${fmtRat(v)}`).join(', ');
  let txt = `Suite ${name}${fmtRat(toRat(ratio))}, premier terme u0 = ${fmtRat(toRat(u0))}. ${list}.`;
  if (S !== undefined) {
    const t = threshold(kind, u0, ratio, S);
    txt += t.n === null ? ` Seuil ${fmtRat(toRat(S))} : ${t.detail}` : ` Premier rang tel que un ≥ ${fmtRat(toRat(S))} : n = ${t.n}.`;
  }
  return txt;
}

export { toFloat };
