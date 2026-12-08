// Deterministic recomputation of multiple-choice items. Each recogniser reads the prompt,
// recomputes the answer exactly and returns a predicate telling whether a choice is right.
// Unrecognised prompts return null: the auditor never guesses.
import { normalize, parsePoly, parseLine, parseNumber, Poly, R, rat, tangent, affineZero } from './poly.mjs';

const num = s => parseNumber(s);
const isNumber = (choice, value) => { try { return R.eq(num(choice), value); } catch { return false; } };
const isPoly = (choice, p, v = 'x') => { try { return Poly.equals(parsePoly(choice, v), p); } catch { return false; } };
const SIGN = { Positif: 1, Négatif: -1, Nul: 0, Positive: 1, Négative: -1 };

/** Physical value with unit, e.g. "10 m" or "3 m·s⁻²" -> {value, unit}. */
export function quantity(text) {
  const m = /^\s*([−\-]?\d+(?:[.,]\d+)?(?:\/\d+)?)\s*(.*)$/.exec(text);
  if (!m) return null;
  return { value: num(m[1]), unit: m[2].replace(/\s+/g, '').replace(/·/g, '.').replace(/⁻¹/g, '^-1').replace(/⁻²/g, '^-2') };
}
const isQuantity = (choice, value, unit) => { const q = quantity(choice); return !!q && R.eq(q.value, value) && q.unit === unit; };

/** Exact square root of a rational when it is a perfect square, else null. */
function exactSqrt(r) {
  const root = n => { if (n < 0n) return null; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x * x === n ? x : null; };
  const a = root(r.n), b = root(r.d); return a === null || b === null ? null : rat(a, b);
}

const RECOGNISERS = [
  { kind: 'tangent-slope', re: /^f\(x\)=(.+?)\.Pentedelatangenteen(-?[\d/]+)\?$/,
    solve: ([, f, a]) => { const v = Poly.evaluate(Poly.derive(parsePoly(f)), num(a)); return c => isNumber(c, v); } },
  { kind: 'tangent-line', re: /^f\(x\)=(.+?)\.Tangenteen(-?[\d/]+)\?$/,
    solve: ([, f, a]) => { const t = tangent(parsePoly(f), num(a)); return c => { try { return Poly.equals(parseLine(c), t); } catch { return false; } }; } },
  { kind: 'affine-zero', re: /^f\(x\)=(.+?)\.(?:Zéro|Quelestsonzéro)\?$/,
    solve: ([, f]) => { const z = affineZero(parsePoly(f)); if (!z) throw Error('non affine'); return c => isNumber(c, z); } },
  { kind: 'image', re: /^f\(x\)=(.+?)\.(?:Calculer)?f\((-?[\d/]+)\)(?:\?|\.)$/,
    solve: ([, f, a]) => { const v = Poly.evaluate(parsePoly(f), num(a)); return c => isNumber(c, v); } },
  { kind: 'affine-sign', re: /^f\(x\)=(.+?)\.Signesix([<>])(-?\d+)\?$/,
    solve: ([, f, op, b]) => {
      const p = parsePoly(f); if (Poly.degree(p) !== 1) throw Error('non affine');
      // An affine function keeps a constant sign on an open half-line that does not
      // contain its zero; check that hypothesis, then evaluate one point.
      const z = affineZero(p), bound = num(b), dir = op === '>' ? 1 : -1;
      if (R.sign(R.sub(z, bound)) === dir) throw Error('zéro dans l’intervalle');
      const s = R.sign(Poly.evaluate(p, R.add(bound, rat(dir))));
      return c => SIGN[c] === s;
    } },
  { kind: 'derivative', re: /^Dériver?(.+?)\.$/,
    solve: ([, f]) => { const d = Poly.derive(parsePoly(f)); return c => isPoly(c, d); } },
  { kind: 'variation-formula', re: /^f\(x\)=(.+?)surℝ\.fest…$/,
    solve: ([, f]) => {
      const d = Poly.derive(parsePoly(f)); if (Poly.degree(d) > 0) throw Error('dérivée non constante');
      const s = R.sign(d.get(0) || rat(0));
      return c => ({ Croissante: 1, Décroissante: -1, Constante: 0 })[c] === s;
    } },
  { kind: 'variation-sign', re: /^f′(?:\(x\))?([<>=])0(?:partout)?sur\[(-?\d+);(-?\d+)\]\.(?:fest…|Queconclure\?)$/,
    solve: ([, op]) => { const s = { '>': 1, '<': -1, '=': 0 }[op];
      const words = { 1: ['croissante', 'fcroît'], [-1]: ['décroissante', 'fdécroît'], 0: ['constante'] }[s];
      return c => words.includes(normalize(c).toLowerCase()); } },
  { kind: 'arithmetic', re: /^u_0=(-?\d+),r=(-?\d+)\.u_(\d+)\?$/,
    solve: ([, u0, r, n]) => { const v = R.add(num(u0), R.mul(num(r), rat(BigInt(n)))); return c => isNumber(c, v); } },
  { kind: 'geometric', re: /^u_0=(-?\d+),q=(-?[\d/]+)\.u_(\d+)\?$/,
    solve: ([, u0, q, n]) => { const v = R.mul(num(u0), R.pow(num(q), Number(n))); return c => isNumber(c, v); } },
  { kind: 'kinematics-derivative', re: /^(?:Dansunrepèrefixe,)?(x|v_?ₓ?|vₓ)\(t\)=(.+?)\(SI\)\.Quelleest(?:vₓ|aₓ)\(t\)\?$/,
    solve: ([, , f]) => { const d = Poly.derive(parsePoly(f, 't')); return c => isPoly(c, d, 't'); } },
  { kind: 'vector-norm', re: /^Mapourcoordonnées\((-?\d+)m;(-?\d+)m\)\.QuelleestlanormedeOM⃗\?$/,
    solve: ([, x, y]) => { const n2 = R.add(R.pow(num(x), 2), R.pow(num(y), 2)), n = exactSqrt(n2); if (!n) throw Error('racine non exacte'); return c => isQuantity(c, n, 'm'); } },
  { kind: 'constant-acceleration', re: /^Surunedroiteorientée,vₓvaut(-?\d+),(-?\d+)et(-?\d+)m\.s\^-1auxdates(\d+),(\d+),(\d+)s,avecaₓconstant\.Quevautaₓ\?$/,
    solve: ([, v0, v1, v2, t0, t1, t2]) => {
      const a1 = R.div(R.sub(num(v1), num(v0)), R.sub(num(t1), num(t0))), a2 = R.div(R.sub(num(v2), num(v1)), R.sub(num(t2), num(t1)));
      if (!R.eq(a1, a2)) throw Error('données incohérentes : accélération non constante');
      return c => isQuantity(c, a1, 'm.s^-2');
    } },
];

/** Audit one item: {recognised, kind, matches:[indices], ok, error}. */
export function auditItem({ prompt, choices, correct }) {
  const key = normalize(prompt.replace(/·/g, '.').replace(/⁻¹/g, '^-1').replace(/⁻²/g, '^-2'));
  for (const r of RECOGNISERS) {
    const m = r.re.exec(key);
    if (!m) continue;
    try {
      const pred = r.solve(m);
      const matches = choices.map((c, i) => (pred(c) ? i : -1)).filter(i => i >= 0);
      return { recognised: true, kind: r.kind, matches, ok: matches.length === 1 && matches[0] === correct };
    } catch (e) {
      return { recognised: true, kind: r.kind, matches: [], ok: false, error: e.message };
    }
  }
  return { recognised: false, kind: null, matches: [], ok: null };
}

/** Audit a list of items and summarise coverage. */
export function auditAll(items) {
  const rows = items.map(it => ({ id: it.id, prompt: it.prompt, ...auditItem(it) }));
  const recognised = rows.filter(r => r.recognised);
  return {
    rows,
    total: rows.length,
    recognised: recognised.length,
    failures: recognised.filter(r => !r.ok),
    coverage: rows.length ? recognised.length / rows.length : 0,
  };
}
