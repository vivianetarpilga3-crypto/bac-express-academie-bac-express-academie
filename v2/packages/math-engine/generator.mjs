// Transfer-exercise generator with misconception-tagged distractors.
// Deterministic (seeded) so that a session can be resumed and audited; every generated
// item is re-checked by the independent auditor before it is returned.
import { Poly, R, rat, tangent } from './poly.mjs';
import { auditItem } from './audit.mjs';

/** Catalogue of typical errors, with the remediation shown after a wrong choice. */
export const MISCONCEPTIONS = {
  'exponent-kept': { label: 'Exposant non diminué', repair: 'L’exposant passe devant comme coefficient, puis diminue de 1.' },
  'coefficient-dropped': { label: 'Coefficient oublié', repair: 'Multiplie le coefficient existant par l’ancien exposant.' },
  'constant-kept': { label: 'Constante conservée', repair: 'La dérivée d’une constante est nulle : elle disparaît.' },
  'linear-term-lost': { label: 'Terme en x perdu', repair: 'La dérivée de bx est b : ce terme laisse une constante.' },
  'tangent-sign': { label: 'Signe de (x − a) inversé', repair: 'La tangente s’écrit y = f(a) + f′(a)(x − a) : on retranche a.' },
  'tangent-slope-value': { label: 'Pente confondue avec f(a)', repair: 'La pente est f′(a), pas f(a).' },
  'negative-square': { label: 'Carré d’un négatif', repair: 'Avec des parenthèses : (−a)² est positif.' },
  'substitution-sign': { label: 'Signe perdu à la substitution', repair: 'Remplace x par la valeur entre parenthèses, signe compris.' },
  'index-shift': { label: 'Décalage d’indice', repair: 'Depuis u₀, il faut exactement n étapes pour atteindre uₙ.' },
  'wrong-progression': { label: 'Suite arithmétique et géométrique confondues', repair: 'Arithmétique : on ajoute r. Géométrique : on multiplie par q.' },
  'initial-term-dropped': { label: 'Terme initial oublié', repair: 'uₙ = u₀ + nr : on part de u₀, on ne calcule pas seulement nr.' },
  'zero-sign': { label: 'Signe du zéro inversé', repair: 'ax + b = 0 donne x = −b / a.' },
  'zero-no-division': { label: 'Division par a oubliée', repair: 'Isole x : divise par le coefficient a.' },
  // Free-answer and step-by-step diagnoses (free-answer.mjs, reasoning.mjs).
  'sign-flip': { label: 'Erreur de signe', repair: 'Recopie le signe de chaque terme : la dérivée de −a·xⁿ est −a·n·xⁿ⁻¹.' },
  'not-derived': { label: 'Fonction recopiée sans être dérivée', repair: 'Applique la règle à chaque terme : (xⁿ)′ = n·xⁿ⁻¹.' },
  'tangent-intercept': { label: 'Produit f′(a)(x − a) mal développé', repair: 'Développe f′(a)(x − a) : le terme −a·f′(a) s’ajoute à f(a).' },
  'tangent-fa-lost': { label: 'f(a) oublié dans la tangente', repair: 'La tangente s’écrit y = f(a) + f′(a)(x − a) : n’oublie pas f(a).' },
  'arith-as-geo': { label: 'Suite arithmétique traitée comme géométrique', repair: 'Arithmétique : uₙ = u₀ + n·r, on ajoute r à chaque étape.' },
};

// ---------- seeded PRNG (mulberry32) ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const nonZero = (r, lo, hi) => { let v = 0; while (v === 0) v = pick(r, lo, hi); return v; };

// ---------- French typographic rendering ----------
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
export const pretty = s => s.replace(/\^(\d+)/g, (_, d) => [...d].map(c => SUPS[c]).join('')).replace(/-/g, '−');
const sub = n => [...String(n)].map(c => SUBS[c]).join('');
const P = (p, v = 'x') => pretty(Poly.str(p, v));
const N = r => pretty(R.str(r));
const poly = (...terms) => new Map(terms.filter(([, c]) => c !== 0).map(([k, c]) => [k, rat(c)]));

const BUILDERS = {
  power(r) {
    const a = pick(r, 2, 9), n = pick(r, 2, 6), f = poly([n, a]);
    return { prompt: `Dérive ${P(f)}.`, answer: P(Poly.derive(f)), explanation: `${a} × ${n}${P(poly([n - 1, 1]))} = ${P(Poly.derive(f))}.`,
      wrong: [[P(poly([n, a * n])), 'exponent-kept'], [P(poly([n - 1, a])), 'coefficient-dropped']] };
  },
  sum(r) {
    const a = nonZero(r, -5, 5), b = nonZero(r, -9, 9), c = nonZero(r, -9, 9), f = poly([2, a], [1, b], [0, c]), d = Poly.derive(f);
    return { prompt: `Dérive ${P(f)}.`, answer: P(d), explanation: `On dérive terme à terme : ${P(d)} ; la constante disparaît.`,
      wrong: [[P(Poly.add(d, poly([0, c]))), 'constant-kept'], [P(poly([1, 2 * a])), 'linear-term-lost']] };
  },
  tangent(r) {
    const a = nonZero(r, -4, 4), k = pick(r, 1, 3), c = pick(r, -3, 3), f = poly([2, k], [0, c]), t = tangent(f, rat(a));
    const fa = k * a * a + c, s = 2 * k * a;
    return { prompt: `f(x)=${P(f)}. Tangente en ${pretty(String(a))} ?`, answer: 'y=' + P(t),
      explanation: `f(${a}) = ${fa} et f′(${a}) = ${s}, donc y = ${fa} ${s < 0 ? '−' : '+'} ${Math.abs(s)}(x ${a < 0 ? '+' : '−'} ${Math.abs(a)}) = ${P(t)}.`.replace(/-/g, '−'),
      wrong: [['y=' + P(poly([1, s], [0, fa + s * a])), 'tangent-sign'], ['y=' + P(poly([1, fa], [0, fa - fa * a])), 'tangent-slope-value']] };
  },
  image(r) {
    const b = nonZero(r, -5, 5), x = -pick(r, 2, 5), f = poly([2, 1], [1, b]), v = x * x + b * x;
    return { prompt: `f(x)=${P(f)}. f(${pretty(String(x))}) ?`, answer: N(rat(v)), explanation: `(${x})² ${b < 0 ? '−' : '+'} ${Math.abs(b)}×(${x}) = ${v}.`.replace(/-/g, '−'),
      wrong: [[N(rat(-x * x + b * x)), 'negative-square'], [N(rat(x * x - b * x)), 'substitution-sign']] };
  },
  arith(r) {
    const u0 = pick(r, -5, 12), d = nonZero(r, -4, 6), n = pick(r, 3, 8), v = u0 + n * d;
    return { prompt: `u₀=${pretty(String(u0))}, r=${pretty(String(d))}. u${sub(n)} ?`, answer: N(rat(v)), explanation: `u${sub(n)} = ${u0} + ${n}×(${d}) = ${v}.`.replace(/-/g, '−'),
      wrong: [[N(rat(u0 + (n - 1) * d)), 'index-shift'], [N(rat(n * d)), 'initial-term-dropped']] };
  },
  geo(r) {
    const u0 = pick(r, 2, 6), q = [2, 3, -2][pick(r, 0, 2)], n = pick(r, 2, 4), v = u0 * q ** n;
    return { prompt: `u₀=${u0}, q=${pretty(String(q))}. u${sub(n)} ?`, answer: N(rat(v)), explanation: `u${sub(n)} = ${u0}×${q < 0 ? '(' + q + ')' : q}${pretty('^' + n)} = ${v}.`.replace(/-/g, '−'),
      wrong: [[N(rat(u0 * q ** (n - 1))), 'index-shift'], [N(rat(u0 + n * q)), 'wrong-progression']] };
  },
  sign(r) {
    const a = nonZero(r, -4, 4), z = nonZero(r, -6, 6), b = -a * z, f = poly([1, a], [0, b]);
    return { prompt: `f(x)=${P(f)}. Zéro ?`, answer: N(rat(z)), explanation: `${P(f)} = 0 donne x = −(${N(rat(b))}) / ${N(rat(a))} = ${N(rat(z))}.`,
      wrong: [[N(rat(-z)), 'zero-sign'], [N(rat(-b)), 'zero-no-division']] };
  },
};
export const GENERATABLE = Object.keys(BUILDERS);

/**
 * Generate a transfer item for `topic`, different from the excluded prompts.
 * Returns {id, topic, seed, prompt, choices, correct, explanation, misconceptions}.
 */
export function generate(topic, seed, { exclude = [] } = {}) {
  const build = BUILDERS[topic];
  if (!build) throw new Error('Aucun générateur vérifié pour ce point : ' + topic);
  for (let attempt = 0; attempt < 50; attempt++) {
    const s = (seed + attempt * 7919) >>> 0, r = rng(s), b = build(r);
    const options = [[b.answer, null], ...b.wrong];
    if (new Set(options.map(o => o[0])).size !== 3 || exclude.includes(b.prompt)) continue;
    // deterministic shuffle of positions
    const shuffled = [...options], sr = rng(s ^ 0x9e3779b9);
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(sr() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
    const item = {
      id: `gen-${topic}-${s}`, topic, seed: s, prompt: b.prompt, explanation: b.explanation,
      choices: shuffled.map(o => o[0]), correct: shuffled.findIndex(o => o[1] === null),
      misconceptions: Object.fromEntries(shuffled.map((o, i) => [i, o[1]]).filter(([, m]) => m)),
    };
    const audit = auditItem(item);
    if (!audit.recognised || !audit.ok) throw new Error(`Item généré refusé par l’auditeur (${item.id})`);
    return item;
  }
  throw new Error('Tu as fait tous les exercices disponibles pour ce point. Passe à ta vérification différée.');
}

/** Diagnose a selected choice: null when correct, else the misconception record. */
export function diagnose(item, selected) {
  if (!Number.isInteger(selected) || selected < 0 || selected >= item.choices.length) throw new RangeError('Choix invalide');
  if (selected === item.correct) return null;
  const id = item.misconceptions[selected];
  return id ? { id, ...MISCONCEPTIONS[id] } : { id: 'unknown', label: 'Erreur non répertoriée', repair: 'Reprends la règle étape par étape.' };
}

