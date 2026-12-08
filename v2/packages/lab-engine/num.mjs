// BAC EXPRESS — Laboratoire. Shared number helpers: exact rationals (from math-engine/poly.mjs)
// and French display formatting (decimal comma, true minus sign).
import { rat, R, parseNumber } from '../math-engine/poly.mjs';

export { rat, R };

/** Exact rational from a rational object, an integer, a decimal number as written, or a string. */
export function toRat(x) {
  if (x && typeof x === 'object' && typeof x.n === 'bigint') return x;
  if (typeof x === 'bigint') return rat(x);
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) throw new RangeError('Nombre fini attendu');
    if (Number.isInteger(x)) return rat(BigInt(x));
    const s = String(x);
    if (!/^-?\d+\.\d+$/.test(s)) throw new RangeError('Nombre décimal non représentable exactement : ' + s);
    return parseNumber(s);
  }
  if (typeof x === 'string') return parseNumber(x);
  throw new TypeError('Nombre attendu');
}

/** Float approximation of a rational (display and drawing only, never for exact checks). */
export const toFloat = r => Number(r.n) / Number(r.d);

/** Compare two rationals: -1, 0, 1. */
export const cmp = (a, b) => R.sign(R.sub(a, b));

/** Decimal with French comma and typographic minus; trailing zeros trimmed. */
export function fmt(x, digits = 2) {
  if (!Number.isFinite(x)) return x > 0 ? '+∞' : x < 0 ? '−∞' : 'indéfini';
  let s = x.toFixed(digits);
  if (digits > 0) s = s.replace(/\.?0+$/, '');
  if (s === '-0') s = '0';
  return s.replace('-', '−').replace('.', ',');
}

/** Exact rational display: integer, finite decimal (comma) or irreducible fraction a/b. */
export function fmtRat(r) {
  const neg = r.n < 0n, n = neg ? -r.n : r.n;
  let body;
  if (r.d === 1n) body = String(n);
  else {
    // Finite decimal iff the denominator is 2^k·5^j; then p = max(k, j) digits suffice.
    let rest = r.d, k = 0, k5 = 0;
    while (rest % 2n === 0n) { rest /= 2n; k++; }
    while (rest % 5n === 0n) { rest /= 5n; k5++; }
    if (rest === 1n && Math.max(k, k5) <= 6) {
      const p = Math.max(k, k5), scaled = n * 10n ** BigInt(p) / r.d;
      const str = scaled.toString().padStart(p + 1, '0');
      body = (str.slice(0, -p) + ',' + str.slice(-p)).replace(/,?0+$/, '');
    } else body = `${n}/${r.d}`;
  }
  return (neg ? '−' : '') + body;
}

/** Snap a float to the nearest multiple of an exact rational step, returned exactly. */
export function snap(x, step = rat(1n, 10n)) {
  const s = toRat(step);
  const k = Math.round(x / toFloat(s));
  return R.mul(rat(BigInt(k)), s);
}

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
