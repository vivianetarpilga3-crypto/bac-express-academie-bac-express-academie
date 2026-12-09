// BAC EXPRESS — Math Intelligence. Deterministic, dependency-free polynomial algebra.
// Exact rational arithmetic (BigInt fractions) so that answers are compared without
// floating-point tolerance. Scope: polynomials in one variable with rational
// coefficients, which covers the Terminale items currently in the catalogue.

const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₙ': 'n' };

/** Normalise French/Unicode maths notation to plain ASCII. */
export function normalize(text) {
  if (typeof text !== 'string') throw new TypeError('Expression attendue');
  let s = text
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/(\d),(?=\d)/g, '$1.') // French decimal comma "0,25"; "2, 5" stays a list
    .replace(/\s+/g, '');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => SUP[c]).join(''));
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉ₙ]+/g, m => '_' + [...m].map(c => SUB[c]).join(''));
  return s;
}

// ---------- exact rationals ----------
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export function rat(n, d = 1n) {
  n = BigInt(n); d = BigInt(d);
  if (d === 0n) throw new RangeError('Division par zéro');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
export const R = {
  add: (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d),
  sub: (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d),
  mul: (a, b) => rat(a.n * b.n, a.d * b.d),
  div: (a, b) => rat(a.n * b.d, a.d * b.n),
  eq: (a, b) => a.n === b.n && a.d === b.d,
  sign: a => (a.n > 0n ? 1 : a.n < 0n ? -1 : 0),
  pow: (a, k) => { let r = rat(1); for (let i = 0; i < k; i++) r = R.mul(r, a); return r; },
  str: a => (a.d === 1n ? String(a.n) : `${a.n}/${a.d}`),
};
export function parseNumber(text) {
  const s = normalize(String(text));
  const m = /^(-?)(\d+)(?:\.(\d+))?(?:\/(\d+))?$/.exec(s);
  if (!m) throw new SyntaxError('Nombre illisible : ' + text);
  const [, neg, int, frac = '', den] = m;
  let r = rat(BigInt(int + frac), 10n ** BigInt(frac.length));
  if (den) r = R.div(r, rat(BigInt(den)));
  return neg ? R.mul(r, rat(-1)) : r;
}

// ---------- polynomials: Map<degree, rational> ----------
const clean = p => { for (const [k, v] of p) if (v.n === 0n) p.delete(k); return p; };
export const Poly = {
  add(a, b) { const r = new Map(a); for (const [k, v] of b) r.set(k, r.has(k) ? R.add(r.get(k), v) : v); return clean(r); },
  scale(a, c) { const r = new Map(); for (const [k, v] of a) r.set(k, R.mul(v, c)); return clean(r); },
  mul(a, b) { let r = new Map(); for (const [i, u] of a) for (const [j, v] of b) r = Poly.add(r, new Map([[i + j, R.mul(u, v)]])); return r; },
  derive(a) { const r = new Map(); for (const [k, v] of a) if (k > 0) r.set(k - 1, R.mul(v, rat(k))); return clean(r); },
  evaluate(a, x) { let s = rat(0); for (const [k, v] of a) s = R.add(s, R.mul(v, R.pow(x, k))); return s; },
  degree(a) { return a.size ? Math.max(...a.keys()) : -Infinity; },
  equals(a, b) { const d = Poly.add(a, Poly.scale(b, rat(-1))); return d.size === 0; },
  str(a, v = 'x') {
    if (!a.size) return '0';
    return [...a.entries()].sort((p, q) => q[0] - p[0]).map(([k, c], i) => {
      const s = R.sign(c), abs = R.str(rat(s < 0 ? -c.n : c.n, c.d));
      const coef = k > 0 && abs === '1' ? '' : abs;
      const body = k === 0 ? abs : k === 1 ? coef + v : `${coef}${v}^${k}`;
      return (s < 0 ? '-' : i ? '+' : '') + body;
    }).join('');
  },
};

/**
 * Parse a polynomial in `v` (default x): sums/differences of terms, implicit products
 * (3x², 2(x+1)), parentheses, integer powers, rational constants. Throws on anything
 * outside that grammar instead of guessing.
 */
// Work bounds (review 2026-12-09, DoS): bac-level answers stay far below them.
export const MAX_EXPONENT = 12, MAX_INPUT = 200, MAX_DEGREE = 24, MAX_COEF_BITS = 256;
export function parsePoly(text, v = 'x') {
  if (typeof text === 'string' && text.length > MAX_INPUT) throw new SyntaxError('Expression trop longue');
  const s = normalize(text);
  let i = 0;
  const peek = () => s[i];
  const fail = () => { throw new SyntaxError(`Expression non reconnue : ${text}`); };
  const tooComplex = () => { throw new SyntaxError('Expression trop complexe pour être vérifiée : simplifie-la.'); };
  // Every product is checked: cumulative degree and coefficient size stay bounded.
  const bits = v => (v < 0n ? -v : v).toString(2).length;
  const mul = (a, b) => {
    if (Math.max(0, Poly.degree(a)) + Math.max(0, Poly.degree(b)) > MAX_DEGREE) tooComplex();
    const r = Poly.mul(a, b);
    for (const c of r.values()) if (bits(c.n) > MAX_COEF_BITS || bits(c.d) > MAX_COEF_BITS) tooComplex();
    return r;
  };
  function number() { const m = /^\d+(?:\.\d+)?/.exec(s.slice(i)); if (!m) fail(); i += m[0].length; return parseNumber(m[0]); }
  function power(base) {
    if (peek() !== '^') return base;
    i++;
    let k;
    if (peek() === '(') {
      // Parenthesised constant exponent, as students write it: x^(3-1).
      i++; const e = expr(); if (peek() !== ')') fail(); i++;
      const c = e.get(0) || rat(0);
      if (Poly.degree(e) > 0 || c.d !== 1n || c.n < 0n || c.n > BigInt(MAX_EXPONENT)) fail();
      k = Number(c.n);
    } else {
      const m = /^\d+/.exec(s.slice(i)); if (!m || Number(m[0]) > MAX_EXPONENT) fail(); i += m[0].length; k = Number(m[0]);
    }
    // Bound the work: nested powers such as ((x+1)^12)^12)^12 would explode.
    if (Math.max(0, Poly.degree(base)) * k > MAX_DEGREE) tooComplex();
    let r = new Map([[0, rat(1)]]); for (let j = 0; j < k; j++) r = mul(r, base); return r;
  }
  function atom() {
    const c = peek();
    if (c === '(') { i++; const e = expr(); if (peek() !== ')') fail(); i++; return power(e); }
    if (c === v) { i++; return power(new Map([[1, rat(1)]])); }
    if (/\d/.test(c || '')) return power(new Map([[0, number()]]));
    return fail();
  }
  function term() {
    let r = atom();
    for (;;) {
      const c = peek();
      if (c === '*') { i++; r = mul(r, atom()); }
      else if (c === '/') { i++; const d = atom(); if (Poly.degree(d) !== 0) fail(); r = Poly.scale(r, R.div(rat(1), d.get(0))); }
      // Implicit product: '3x', '2(x+1)', 'x(x+1)'. A digit right after x or ')' ('x2', '(x+1)3')
      // is ambiguous (exponent or factor?) and is refused rather than guessed.
      else if (c === '(' || c === v) r = mul(r, atom());
      else if (/\d/.test(c || '')) fail();
      else return r;
    }
  }
  function expr() {
    let sign = 1; if (peek() === '+' || peek() === '-') { sign = peek() === '-' ? -1 : 1; i++; }
    let r = Poly.scale(term(), rat(sign));
    while (peek() === '+' || peek() === '-') { const neg = s[i++] === '-'; r = Poly.add(r, Poly.scale(term(), rat(neg ? -1 : 1))); }
    return r;
  }
  if (!s.length) fail();
  const out = expr();
  if (i !== s.length) fail();
  return out;
}

/** Parse "y=ax+b" (line equation) into a polynomial in x. */
export function parseLine(text) {
  const m = /^y=(.+)$/.exec(normalize(text));
  if (!m) throw new SyntaxError('Équation de droite attendue : ' + text);
  return parsePoly(m[1]);
}

/** Tangent line at a: f(a) + f'(a)(x-a). */
export function tangent(f, a) {
  const fa = Poly.evaluate(f, a), slope = Poly.evaluate(Poly.derive(f), a);
  return Poly.add(new Map([[1, slope]]), new Map([[0, R.sub(fa, R.mul(slope, a))]]));
}

/** Unique zero of an affine function, or null. */
export function affineZero(f) {
  if (Poly.degree(f) !== 1) return null;
  return R.div(R.mul(f.get(0) || rat(0), rat(-1)), f.get(1));
}

/** Free-text equivalence check for a student answer (polynomials or numbers). */
export function equivalent(answer, expected, v = 'x') {
  try { return Poly.equals(parsePoly(answer, v), parsePoly(expected, v)); } catch { return false; }
}
