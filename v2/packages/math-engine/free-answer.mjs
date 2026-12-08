// BAC EXPRESS — free-answer checking. A student's typed answer is read with the exact
// polynomial engine, compared to a deterministically recomputed expectation, and, when
// wrong, matched against computed misconception candidates. Nothing is guessed: an
// ambiguous writing ("x2", "3/4x", "2x+-3") is sent back with a request to clarify.
import { normalize, parsePoly, parseNumber, Poly, R, rat, tangent, affineZero, MAX_INPUT } from './poly.mjs';
import { MISCONCEPTIONS, pretty } from './generator.mjs';

export const STATUSES = ['correct', 'equivalent-unsimplified', 'incorrect', 'unreadable', 'ambiguous'];
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (status, feedback) => ({ ok: false, status, feedback });

/** Student-friendly typography of a normalised ASCII expression ("3x^2-4x" -> "3x² − 4x"). */
export function display(src) {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i], prev = src[i - 1];
    const binary = i > 0 && !'(=^*/'.includes(prev);
    if (c === '+' || c === '-') out += binary ? (c === '-' ? ' − ' : ' + ') : (c === '-' ? '−' : '+');
    else if (c === '=') out += ' = ';
    else if (c === '*') out += ' × ';
    else out += c;
  }
  return out.replace(/\^(\d+)/g, (_, d) => [...d].map(ch => SUPERSCRIPTS[ch]).join('')).replace(/(\d)\.(\d)/g, '$1,$2');
}

/** Normalise primes/apostrophes and the variable's capital letter (mobile auto-capitalisation). */
function prepare(text, v) {
  let s = text.replace(/[’'′ʹ`´]/g, "'");
  if (/^[a-z]$/.test(v)) s = s.replace(new RegExp(v.toUpperCase(), 'g'), v);
  return s;
}

/**
 * Read one expression (no "=") as a polynomial in `variable`, refusing ambiguous or
 * out-of-grammar writings. Returns {ok:true, poly, src, display} or {ok:false, status, feedback}.
 */
export function readExpression(text, { variable: v = 'x' } = {}) {
  if (typeof text !== 'string') return fail('unreadable', 'Aucune réponse saisie.');
  if (!text.trim()) return fail('unreadable', 'Aucune réponse saisie : écris ton résultat.');
  if (text.length > MAX_INPUT) return fail('unreadable', `Réponse trop longue (plus de ${MAX_INPUT} caractères) : écris seulement le résultat.`);
  const raw = prepare(text, v);
  if (/\d\s+\d/.test(raw)) return fail('ambiguous', 'Deux nombres sont séparés par un espace (« 2 3 ») : écris 23, 2 × 3 ou 2,3 selon ce que tu veux dire.');
  if (/[⁰¹²³⁴⁵⁶⁷⁸⁹]\s*\d/.test(raw)) return fail('ambiguous', 'Un chiffre suit directement un exposant (« x²2 ») : écris 2x² ou x² × 2.');
  if (/\d\s*,\s+\d|\d\s+,\s*\d/.test(raw)) return fail('ambiguous', 'Virgule isolée : écris un nombre décimal sans espace, par exemple 0,5.');
  const s = normalize(raw);
  const V = esc(v);
  if (new RegExp(V + '\\d').test(s)) return fail('ambiguous', `« ${v}2 » est ambigu : écris ${v}² (ou ${v}^2) pour un carré, ou 2${v} pour un produit.`);
  if (/\)\d/.test(s)) return fail('ambiguous', 'Un nombre suit directement une parenthèse fermante : écris l’exposant avec ^ (ex. (x+1)^2) ou le produit avec × devant.');
  if (new RegExp('\\/\\d+(?:\\.\\d+)?(?:' + V + '|\\()').test(s)) return fail('ambiguous', `« 3/4${v} » est ambigu : écris (3/4)${v} ou 3${v}/4 pour « trois quarts de ${v} ».`);
  if (/[+-]{2,}/.test(s)) return fail('ambiguous', 'Deux signes se suivent (« +− ») : écris 2x − 3, ou mets le nombre négatif entre parenthèses : 2x + (−3).');
  if (/[*/][+-]/.test(s)) return fail('ambiguous', 'Signe juste après × ou / : mets le nombre négatif entre parenthèses, par exemple 3 × (−2).');
  if (/\^[+-]/.test(s)) return fail('unreadable', 'Exposant négatif : hors du champ de cette réponse (polynômes uniquement).');
  if (s.includes('=')) return fail('unreadable', 'Une seule égalité est attendue : écris seulement le résultat.');
  const foreign = [...s].find(c => !/[\d.+\-*/^()]/.test(c) && c !== v);
  if (foreign) {
    return fail('unreadable', /[a-zA-Z]/.test(foreign)
      ? `Je ne reconnais pas « ${foreign} » : la seule lettre attendue est ${v}. Pour multiplier, utilise × ou *.`
      : `Le symbole « ${foreign} » n’est pas pris en charge ici (polynômes : + − × / ^ et parenthèses).`);
  }
  let depth = 0;
  for (const c of s) { depth += c === '(' ? 1 : c === ')' ? -1 : 0; if (depth < 0) break; }
  if (depth !== 0) return fail('unreadable', 'Parenthèses non équilibrées : vérifie chaque ( et ).');
  try {
    return { ok: true, poly: parsePoly(s, v), src: s, display: display(s) };
  } catch {
    return fail('unreadable', new RegExp(`\\/\\(?[^)]*${V}`).test(s)
      ? `Division par une expression en ${v} : hors du champ de cette réponse.`
      : 'Je n’arrive pas à lire cette écriture : vérifie les signes, les parenthèses et les exposants (au plus 12).');
  }
}

/** Is `src` a reduced sum of monomials (distinct degrees, no zero, no 1x, no x^1)? */
export function isReducedPoly(src, v = 'x') {
  if (src === '0') return true;
  let i = 0; const degrees = new Set(); const at = re => { const m = re.exec(src.slice(i)); if (m) i += m[0].length; return m; };
  while (i < src.length) {
    const sign = at(/^[+-]/); if (!sign && i > 0) return false;
    let coef = null;
    const fr = at(/^\((\d+)\/(\d+)\)/);
    if (fr) coef = { n: BigInt(fr[1]), d: BigInt(fr[2]), frac: true };
    else {
      const num = at(/^\d+(?:\.\d+)?/);
      if (num) {
        coef = { text: num[0], n: parseNumber(num[0]).n, d: 1n };
        const den = at(/^\/(\d+)(?![\d(x])/);
        if (den) coef = { ...coef, d: BigInt(den[1]), frac: true };
      }
    }
    const star = at(/^\*/);
    const variable = src.startsWith(v, i) ? (i += v.length, true) : false;
    if (star && !(coef && variable)) return false;
    if (fr && !variable) return false;
    let deg = 0;
    if (variable) { deg = 1; const e = at(/^\^(\d+)/); if (e) { deg = Number(e[1]); if (deg < 2) return false; } }
    if (variable && !coef?.frac) { const den = at(/^\/(\d+)/); if (den) coef = { n: coef ? coef.n : 1n, d: BigInt(den[1]), frac: true }; }
    if (!coef && !variable) return false;
    if (coef) {
      if (coef.n === 0n) return false;
      if (coef.frac) { const g = rat(coef.n, coef.d); if (coef.d <= 1n || g.d !== coef.d) return false; }
      if (variable && !coef.frac && coef.text === '1') return false;
    }
    if (degrees.has(deg)) return false;
    degrees.add(deg);
  }
  return true;
}

/** Is `src` a reduced number: integer, decimal or irreducible fraction? */
export function isReducedNumber(src) {
  if (/^-?\d+(?:\.\d+)?$/.test(src)) return src !== '-0';
  const m = /^-?(\d+)\/(\d+)$/.exec(src);
  if (!m) return false;
  const d = BigInt(m[2]); return d > 1n && rat(BigInt(m[1]), d).d === d && m[1] !== '0';
}

const toPoly = (value, v) => {
  if (value instanceof Map) return value;
  if (value && typeof value === 'object' && typeof value.n === 'bigint') return new Map(value.n === 0n ? [] : [[0, value]]);
  if (typeof value === 'number') return toPoly(parseNumber(String(value)), v);
  const s = normalize(String(value));
  return parsePoly(s.replace(/^y=/, ''), v);
};
const toRat = value => (value && typeof value === 'object' && typeof value.n === 'bigint' ? value : parseNumber(String(value)));
const constant = p => p.get(0) || rat(0);

/**
 * Computed misconception candidates for a task context:
 * {task:'derive', f} · {task:'tangent', f, a} · {task:'evaluate', f, a} · {task:'zero', f}
 * {task:'arith', u0, r, n} · {task:'geo', u0, q, n}. Returns [[misconceptionId, Poly]].
 */
export function misconceptionCandidates(context, v = 'x') {
  if (!context) return [];
  const out = [];
  const add = (id, p) => out.push([id, p]);
  const mono = (k, c) => new Map(c.n === 0n ? [] : [[k, c]]);
  switch (context.task) {
    case 'derive': {
      const f = toPoly(context.f, v), d = Poly.derive(f), terms = [...f].filter(([k]) => k > 0);
      // whole-function variants
      add('exponent-kept', terms.reduce((s, [k, c]) => Poly.add(s, mono(k, R.mul(c, rat(k)))), new Map()));
      add('coefficient-dropped', terms.reduce((s, [k, c]) => Poly.add(s, mono(k - 1, c)), new Map()));
      add('not-derived', f);
      if (f.has(0)) add('constant-kept', Poly.add(d, mono(0, f.get(0))));
      if (f.has(1)) add('linear-term-lost', Poly.add(d, mono(0, R.mul(f.get(1), rat(-1)))));
      add('sign-flip', Poly.scale(d, rat(-1)));
      // single-term variants: one rule misapplied, the rest right
      for (const [k, c] of terms) {
        const right = mono(k - 1, R.mul(c, rat(k))), minus = Poly.scale(right, rat(-1));
        add('exponent-kept', Poly.add(Poly.add(d, minus), mono(k, R.mul(c, rat(k)))));
        add('coefficient-dropped', Poly.add(Poly.add(d, minus), mono(k - 1, c)));
        add('sign-flip', Poly.add(d, Poly.scale(right, rat(-2))));
      }
      break;
    }
    case 'tangent': {
      const f = toPoly(context.f, v), a = toRat(context.a), fa = Poly.evaluate(f, a), s = Poly.evaluate(Poly.derive(f), a);
      const line = (m, p) => Poly.add(mono(1, m), mono(0, p));
      add('tangent-sign', line(s, R.add(fa, R.mul(s, a))));
      add('tangent-slope-value', line(fa, R.sub(fa, R.mul(fa, a))));
      add('tangent-intercept', line(s, fa));
      add('tangent-fa-lost', line(s, R.mul(R.mul(s, a), rat(-1))));
      break;
    }
    case 'evaluate': {
      const f = toPoly(context.f, v), a = toRat(context.a);
      if (R.sign(a) < 0) {
        // (−a)^k read as −(a^k): wrong only for even powers
        let s = rat(0); for (const [k, c] of f) s = R.add(s, R.mul(c, k === 0 ? rat(1) : R.mul(rat(-1), R.pow(R.mul(a, rat(-1)), k))));
        add('negative-square', mono(0, s));
      }
      add('substitution-sign', mono(0, Poly.evaluate(f, R.mul(a, rat(-1)))));
      break;
    }
    case 'zero': {
      const f = toPoly(context.f, v); if (Poly.degree(f) !== 1) break;
      const a = f.get(1), b = constant(f);
      add('zero-sign', mono(0, R.div(b, a)));
      add('zero-no-division', mono(0, R.mul(b, rat(-1))));
      break;
    }
    case 'arith': {
      const u0 = toRat(context.u0), r = toRat(context.r), n = Number(context.n);
      add('index-shift', mono(0, R.add(u0, R.mul(r, rat(n - 1)))));
      add('index-shift', mono(0, R.add(u0, R.mul(r, rat(n + 1)))));
      add('initial-term-dropped', mono(0, R.mul(r, rat(n))));
      add('arith-as-geo', mono(0, R.mul(u0, R.pow(r, n))));
      break;
    }
    case 'geo': {
      const u0 = toRat(context.u0), q = toRat(context.q), n = Number(context.n);
      add('index-shift', mono(0, R.mul(u0, R.pow(q, n - 1))));
      add('index-shift', mono(0, R.mul(u0, R.pow(q, n + 1))));
      add('wrong-progression', mono(0, R.add(u0, R.mul(q, rat(n)))));
      break;
    }
    default: break;
  }
  return out;
}

/**
 * Which typical errors explain `answer` (a Poly) for `context`, given the correct `expected`.
 * {diagnosis: {id,label,repair}|null, possibleErrors:[ids]}: diagnosis only when a single
 * misconception explains the answer — several candidates means "not determinable".
 */
export function diagnoseAnswer(context, answer, expected, v = 'x') {
  const ids = [...new Set(misconceptionCandidates(context, v)
    .filter(([, p]) => Poly.equals(p, answer) && !(expected && Poly.equals(p, expected)))
    .map(([id]) => id))];
  return { diagnosis: ids.length === 1 ? { id: ids[0], ...MISCONCEPTIONS[ids[0]] } : null, possibleErrors: ids };
}

const LHS = {
  line: (lhs, v) => lhs === 'y',
  polynomial: (lhs, v) => lhs === 'y' || new RegExp(`^[a-z]'*\\(${esc(v)}\\)$`).test(lhs),
  number: (lhs, v) => lhs === v || /^[a-z]_?\d+$/.test(lhs) || /^[a-z]'*\([^()]+\)$/.test(lhs),
};

/**
 * Read an answer of a given kind without grading it (used for the « Je lis : … » preview).
 * {status:'readable'|'unreadable'|'ambiguous', poly?, src?, display, normalized, feedback, missingLhs?}
 */
export function readAnswer(input, { kind = 'polynomial', variable: v = 'x' } = {}) {
  if (!['polynomial', 'line', 'number'].includes(kind)) throw new TypeError('Type de réponse inconnu : ' + kind);
  if (typeof input !== 'string' || !input.trim()) return { status: 'unreadable', display: '', normalized: '', feedback: 'Aucune réponse saisie : écris ton résultat.' };
  if (input.length > MAX_INPUT) return { status: 'unreadable', display: '', normalized: '', feedback: `Réponse trop longue (plus de ${MAX_INPUT} caractères) : écris seulement le résultat.` };
  const parts = prepare(input, v).split('=');
  if (parts.length > 2) return { status: 'unreadable', display: '', normalized: '', feedback: 'Une seule égalité : écris seulement le résultat (par exemple y = 2x + 1).' };
  let lhs = null, body = parts[0];
  if (parts.length === 2) {
    lhs = normalize(parts[0]).replace(/^Y$/, 'y'); body = parts[1];
    if (!LHS[kind](lhs, v)) {
      return { status: 'unreadable', display: '', normalized: '', feedback: kind === 'line'
        ? 'Une équation de droite (non verticale) s’écrit y = m·x + p.'
        : `Je ne reconnais pas « ${parts[0].trim()} = » : écris seulement le résultat.` };
    }
  }
  const r = readExpression(body, { variable: v });
  if (!r.ok) return { status: r.status, display: '', normalized: '', feedback: r.feedback };
  const prefix = kind === 'line' ? 'y=' : '';
  const shown = (lhs ? display(lhs) + ' = ' : kind === 'line' ? '' : '') + r.display;
  return { status: 'readable', poly: r.poly, src: r.src, display: shown, normalized: prefix + Poly.str(r.poly, v),
    missingLhs: kind === 'line' && lhs === null, feedback: '' };
}

/**
 * Grade a free answer. kind: 'polynomial' | 'line' | 'number'. `expected` is a string
 * ("6x-9", "y=6x−9", "1/2"), a Poly or a rational. `context` (optional) enables the
 * misconception diagnosis of a wrong answer (see misconceptionCandidates).
 * Returns {status, feedback, normalized, display, diagnosis?, possibleErrors?}.
 */
export function checkFreeAnswer(input, expected, { kind = 'polynomial', variable: v = 'x', context = null } = {}) {
  const exp = toPoly(expected, v);
  const read = readAnswer(input, { kind, variable: v });
  if (read.status !== 'readable') return { status: read.status, feedback: read.feedback, normalized: '', display: '' };
  const base = { normalized: read.normalized, display: read.display };
  const ans = read.poly;
  if (kind === 'number' && Poly.degree(ans) > 0) {
    return { ...base, status: 'incorrect', feedback: `Le résultat attendu est un nombre, sans ${v}. Remplace ${v} par sa valeur et calcule.`, diagnosis: null, possibleErrors: [] };
  }
  if (Poly.equals(ans, exp)) {
    const reduced = kind === 'number' ? isReducedNumber(read.src) : isReducedPoly(read.src, v);
    if (!reduced) return { ...base, status: 'equivalent-unsimplified', feedback: kind === 'number'
      ? 'Valeur juste, mais pas sous forme simplifiée : termine le calcul (fraction irréductible ou nombre décimal).'
      : 'Juste, mais pas sous forme réduite : développe, regroupe les termes de même degré et supprime les termes nuls.' };
    if (read.missingLhs) return { ...base, status: 'equivalent-unsimplified', feedback: 'Bonne droite, mais une équation de droite s’écrit « y = … » : ajoute « y = ».' };
    return { ...base, status: 'correct', feedback: 'Juste.' };
  }
  if (kind === 'line' && Poly.degree(ans) > 1) {
    return { ...base, status: 'incorrect', feedback: 'Une tangente est une droite : son équation n’a pas de terme en x² ou de degré plus grand.', diagnosis: null, possibleErrors: [] };
  }
  const { diagnosis, possibleErrors } = diagnoseAnswer(context, ans, exp, v);
  return { ...base, status: 'incorrect', diagnosis, possibleErrors,
    feedback: diagnosis ? `${diagnosis.label}. ${diagnosis.repair}`
      : possibleErrors.length ? 'Ce n’est pas le bon résultat. Reprends la règle étape par étape.'
      : 'Ce n’est pas le bon résultat. Reprends le calcul étape par étape.' };
}

/**
 * Recompute, from the prompt alone, what a free answer to a catalogue/generated item must
 * be: {kind, expected (ASCII), context} — or null when the prompt is not recognised.
 */
export function specFromPrompt(prompt) {
  const key = normalize(String(prompt));
  let m;
  if ((m = /^Dériver?(.+?)\.$/.exec(key))) { const f = parsePoly(m[1]); return { kind: 'polynomial', expected: Poly.str(Poly.derive(f)), context: { task: 'derive', f } }; }
  if ((m = /^f\(x\)=(.+?)\.Tangenteen(-?[\d/]+)\?$/.exec(key))) { const f = parsePoly(m[1]), a = parseNumber(m[2]); return { kind: 'line', expected: 'y=' + Poly.str(tangent(f, a)), context: { task: 'tangent', f, a } }; }
  if ((m = /^f\(x\)=(.+?)\.(?:Zéro|Quelestsonzéro)\?$/.exec(key))) { const f = parsePoly(m[1]), z = affineZero(f); return z ? { kind: 'number', expected: R.str(z), context: { task: 'zero', f } } : null; }
  if ((m = /^f\(x\)=(.+?)\.(?:Calculer)?f\((-?[\d/]+)\)(?:\?|\.)$/.exec(key))) { const f = parsePoly(m[1]), a = parseNumber(m[2]); return { kind: 'number', expected: R.str(Poly.evaluate(f, a)), context: { task: 'evaluate', f, a } }; }
  if ((m = /^u_0=(-?\d+),r=(-?\d+)\.u_(\d+)\?$/.exec(key))) { const [u0, r, n] = [parseNumber(m[1]), parseNumber(m[2]), Number(m[3])]; return { kind: 'number', expected: R.str(R.add(u0, R.mul(r, rat(n)))), context: { task: 'arith', u0, r, n } }; }
  if ((m = /^u_0=(-?\d+),q=(-?[\d/]+)\.u_(\d+)\?$/.exec(key))) { const [u0, q, n] = [parseNumber(m[1]), parseNumber(m[2]), Number(m[3])]; return { kind: 'number', expected: R.str(R.mul(u0, R.pow(q, n))), context: { task: 'geo', u0, q, n } }; }
  return null;
}

/** Pretty form of an expected answer, for display once the student has finished. */
export const prettyAnswer = (p, kind = 'polynomial', v = 'x') => pretty((kind === 'line' ? 'y = ' : '') + Poly.str(toPoly(p, v), v));
