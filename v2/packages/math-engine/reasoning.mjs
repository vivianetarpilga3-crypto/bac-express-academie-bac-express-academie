// BAC EXPRESS — line-by-line reasoning check. Every line a student writes is read with the
// exact polynomial engine and compared either to the deterministically recomputed value
// of what it claims (f(x), f′(x), f(a), f′(a), y = …) or to the previous line of the same
// chain. The FIRST wrong line is located and classified. The final answer is never shown
// unless revealSolution is true: feedback points to the line and the rule concerned.
import { normalize, parsePoly, parseNumber, Poly, R, rat, tangent } from './poly.mjs';
import { MISCONCEPTIONS } from './generator.mjs';
import { readExpression, isReducedPoly, isReducedNumber, misconceptionCandidates, prettyAnswer } from './free-answer.mjs';

export const TASKS = ['derive', 'tangent', 'evaluate', 'simplify'];
export const ERROR_KINDS = ['sign', 'coefficient', 'exponent', 'lost-term', 'constant', 'arithmetic', 'substitution', 'other'];
export const MAX_STEPS = 30;

const KIND_LABEL = {
  sign: 'erreur de signe', coefficient: 'erreur de coefficient', exponent: 'erreur d’exposant',
  'lost-term': 'un terme a disparu', constant: 'constante mal traitée', arithmetic: 'erreur de calcul',
  substitution: 'erreur de substitution', other: 'cette ligne ne découle pas de la précédente',
};
const KIND_RULE = {
  sign: 'Vérifie les signes : un « − » devant une parenthèse change le signe de chaque terme, et (−a)² est positif.',
  coefficient: 'Règle : (a·xⁿ)′ = a·n·xⁿ⁻¹ — le coefficient est multiplié par l’exposant.',
  exponent: 'Règle : (xⁿ)′ = n·xⁿ⁻¹, et xᵃ·xᵇ = xᵃ⁺ᵇ. Vérifie chaque exposant.',
  'lost-term': 'Recopie chaque terme d’une ligne à l’autre : aucun ne doit disparaître sans raison.',
  constant: 'Règle : la dérivée d’une constante est nulle.',
  arithmetic: 'Refais le calcul numérique de cette ligne, terme par terme.',
  substitution: 'Remplace chaque x par la valeur demandée, entre parenthèses, signe compris.',
  other: 'Compare cette ligne à la précédente : elles doivent être égales.',
};
const MISCONCEPTION_KIND = {
  'exponent-kept': 'exponent', 'coefficient-dropped': 'coefficient', 'constant-kept': 'constant', 'linear-term-lost': 'lost-term',
  'sign-flip': 'sign', 'not-derived': 'other', 'tangent-sign': 'sign', 'tangent-slope-value': 'substitution',
  'tangent-intercept': 'lost-term', 'tangent-fa-lost': 'lost-term', 'negative-square': 'sign', 'substitution-sign': 'substitution',
};

const CONNECTORS = /^\s*(?:donc|soit|alors|ainsi|d['’]où|on\s+a|on\s+obtient|et|or)\b[\s,:]*/i;

/** Split a line into an optional left-hand side and the "="-separated expressions. */
function splitLine(text, v) {
  let s = String(text).replace(/[’'′ʹ`´]/g, "'").replace(CONNECTORS, '').replace(/[.;]\s*$/, '');
  if (/^[a-z]$/.test(v)) s = s.replace(new RegExp(v.toUpperCase(), 'g'), v);
  const parts = s.split('=');
  const head = normalize(parts[0]);
  let lhs = { type: 'none' };
  let m;
  if (parts.length > 1 && head === '') lhs = { type: 'cont' };
  else if (parts.length > 1 && head === 'y') lhs = { type: 'y' };
  else if (parts.length > 1 && (m = /^([a-z])('?)\(([^()]*)\)$/.exec(head)) && m[1] !== v) {
    const prime = m[2] === "'";
    if (m[3] === v) lhs = { type: prime ? 'fprime' : 'f' };
    else { try { lhs = { type: prime ? 'fprime-at' : 'f-at', at: parseNumber(m[3]) }; } catch { lhs = { type: 'bad', text: parts[0].trim() }; } }
  } else if (parts.length > 1 && /^[A-Z]$/.test(head)) lhs = { type: 'name' };
  else if (parts.length > 1) lhs = { type: 'bad', text: parts[0].trim() };
  const segments = lhs.type === 'none' ? parts : parts.slice(1);
  return { lhs, segments };
}

/** Classify the difference between a wrong value S and the reference Ref. */
function classify(S, Ref) {
  if (Poly.equals(S, Poly.scale(Ref, rat(-1))) && Ref.size) return 'sign';
  const D = Poly.add(S, Poly.scale(Ref, rat(-1)));
  if (D.size === 1) {
    const [k, d] = [...D][0];
    if (Ref.has(k) && !S.has(k)) return 'lost-term';
    if (Ref.has(k) && S.has(k)) return R.eq(S.get(k), R.mul(Ref.get(k), rat(-1))) ? 'sign' : 'arithmetic';
    return 'arithmetic';
  }
  const coefs = p => [...p.values()].map(R.str).sort().join('|');
  if (S.size === Ref.size && coefs(S) === coefs(Ref)) return 'exponent';
  // one term's sign flipped among several
  if (D.size === 1 || [...D].every(([k, c]) => Ref.has(k) && R.eq(c, R.mul(Ref.get(k), rat(-2))))) return 'sign';
  return Poly.degree(S) <= 0 && Poly.degree(Ref) <= 0 ? 'arithmetic' : 'other';
}

const asPoly = (x, v) => (x instanceof Map ? x : parsePoly(String(x), v));
const asRat = x => (x && typeof x === 'object' && typeof x.n === 'bigint' ? x : parseNumber(String(x)));
const num = r => new Map(r.n === 0n ? [] : [[0, r]]);

/**
 * Check a written reasoning.
 * task: 'derive' (given = f) · 'tangent' (given = {f, a}) · 'evaluate' (given = {f, a}) · 'simplify' (given = expression).
 * expected (optional) is checked against the recomputation, never trusted.
 * Returns {steps:[{index,text,status,kind?,message,inherited?}], firstError, final, summary, expectedMismatch, solution?}.
 */
export function checkSteps({ task, given, steps, expected = null, variable: v = 'x', revealSolution = false }) {
  if (!TASKS.includes(task)) throw new TypeError('Tâche inconnue : ' + task);
  if (!Array.isArray(steps)) throw new TypeError('Liste d’étapes attendue');
  const g = typeof given === 'object' && !(given instanceof Map) ? given : { f: given };
  const f = asPoly(g.f, v), df = Poly.derive(f);
  const a = task === 'tangent' || task === 'evaluate' ? asRat(g.a) : null;
  const T = task === 'tangent' ? tangent(f, a) : null;
  const answer = { derive: df, simplify: f, tangent: T, evaluate: a !== null ? num(Poly.evaluate(f, a)) : null }[task];
  const answerKind = task === 'tangent' ? 'line' : task === 'evaluate' ? 'number' : 'polynomial';

  let expectedMismatch = false;
  if (expected !== null && expected !== undefined) {
    try { expectedMismatch = !Poly.equals(asPoly(normalize(String(expected)).replace(/^y=/, ''), v), answer); } catch { expectedMismatch = true; }
  }

  // Target (correct value) of a chain, from its left-hand side.
  const targetOf = lhs => {
    switch (lhs.type) {
      case 'f': return { value: f, chain: 'f', numeric: false };
      case 'fprime': return { value: df, chain: 'df', numeric: false, context: { task: 'derive', f } };
      case 'f-at': return { value: num(Poly.evaluate(f, lhs.at)), chain: 'f@' + R.str(lhs.at), numeric: true, at: lhs.at, which: 'f' };
      case 'fprime-at': return { value: num(Poly.evaluate(df, lhs.at)), chain: 'df@' + R.str(lhs.at), numeric: true, at: lhs.at, which: 'df' };
      case 'y': return task === 'tangent' ? { value: T, chain: 'y', numeric: false, context: { task: 'tangent', f, a } } : null;
      case 'name': return task === 'simplify' ? { value: f, chain: 'expr', numeric: false } : null;
      default: return null;
    }
  };
  // Default target of a line without left-hand side when no chain is open yet.
  const defaultTarget = () => ({
    derive: { value: df, chain: 'df', numeric: false, context: { task: 'derive', f } },
    simplify: { value: f, chain: 'expr', numeric: false },
    evaluate: { value: answer, chain: 'f@' + (a && R.str(a)), numeric: true, at: a, which: 'f' },
    tangent: null,
  })[task];

  const out = [];
  let firstError = null, chain = null, last = null; // last = {target, value (student), wrong, src}
  const lines = steps.map((t, i) => [i, String(t ?? '')]).filter(([, t]) => t.trim());

  for (const [index, text] of lines) {
    const step = { index, text, status: 'ok', message: '' };
    out.push(step);
    const unreadable = msg => { step.status = 'unreadable'; step.message = `Ligne ${index + 1} : ${msg}`; };
    if (out.length > MAX_STEPS) { unreadable('trop d’étapes, regroupe ton raisonnement.'); continue; }
    if (text.length > 200) { unreadable('ligne trop longue.'); continue; }
    const { lhs, segments } = splitLine(text, v);
    if (lhs.type === 'bad') { unreadable(`je ne reconnais pas « ${lhs.text} = ». Écris par exemple f′(x) = …, f(2) = … ou y = …`); continue; }
    let target, fresh;
    if (lhs.type === 'cont' || lhs.type === 'none') {
      if (chain) { target = chain; fresh = false; }
      else {
        target = defaultTarget(); fresh = true;
        if (!target) { unreadable('précise ce que tu calcules : f(a) = …, f′(a) = … ou y = …'); continue; }
      }
    } else {
      target = targetOf(lhs); fresh = true;
      if (!target) { unreadable('cette égalité ne correspond pas à l’exercice demandé.'); continue; }
      // "y = …" right after "y = …": same chain, each line must equal the previous one.
      if (chain && chain.chain === target.chain) { target = chain; fresh = false; }
    }
    if (fresh) { chain = target; last = null; }
    const problems = [];
    for (const seg of segments) {
      const r = readExpression(seg, { variable: v });
      if (!r.ok) { problems.push({ status: 'unreadable', message: r.feedback }); break; }
      let S = r.poly;
      if (target.numeric && Poly.degree(S) > 0) {
        problems.push({ status: 'error', kind: 'substitution', message: `il reste un ${v} : remplace chaque ${v} par la valeur (pour multiplier, écris × ou *).` });
        last = { target, value: S, wrong: true, src: r.src }; break;
      }
      const prevRight = !last || !last.wrong;
      const ref = prevRight ? target.value : last.value;
      if (Poly.equals(S, ref)) { last = { target, value: S, wrong: !prevRight, src: r.src }; continue; }
      // wrong: classify
      let kind = null, id = null;
      if (prevRight) {
        let candidates = [];
        if (!last && target.context) candidates = misconceptionCandidates(target.context, v);
        else if (target.numeric && target.which === 'f' && target.at) candidates = misconceptionCandidates({ task: 'evaluate', f, a: target.at }, v);
        else if (target.numeric && target.which === 'df' && target.at) candidates = misconceptionCandidates({ task: 'derive', f }, v).map(([i, p]) => [i, num(Poly.evaluate(p, target.at))]);
        const ids = [...new Set(candidates.filter(([, p]) => Poly.equals(p, S) && !Poly.equals(p, ref)).map(([i]) => i))];
        if (ids.length === 1) { id = ids[0]; kind = MISCONCEPTION_KIND[id] || 'other'; }
      }
      if (!kind) kind = classify(S, ref);
      problems.push({ status: 'error', kind, id, message: id ? `${MISCONCEPTIONS[id].label.toLowerCase()}. ${MISCONCEPTIONS[id].repair}` : `${KIND_LABEL[kind]}. ${KIND_RULE[kind]}`, inherited: !prevRight });
      last = { target, value: S, wrong: true, src: r.src };
      break;
    }
    // A value computed at the wrong point is a substitution error (only once the line reads).
    if (!problems.length && (lhs.type === 'f-at' || lhs.type === 'fprime-at') && (task === 'tangent' || task === 'evaluate') && !R.eq(lhs.at, a)) {
      problems.push({ status: 'error', kind: 'substitution', message: 'ce calcul n’est pas fait au point demandé par l’énoncé. Relis la valeur de a.' });
      if (last) last.wrong = true;
    }
    if (problems.length) {
      const p = problems[0];
      step.status = p.status; step.message = `Ligne ${index + 1} : ${p.message}`;
      if (p.kind) step.kind = p.kind;
      if (p.status === 'error' && firstError === null) firstError = { index, kind: p.kind, message: step.message };
    } else if (last && last.wrong) {
      step.inherited = true;
      step.message = `Ligne ${index + 1} : cohérente avec la ligne précédente, mais elle reprend une erreur antérieure.`;
    } else {
      step.message = `Ligne ${index + 1} : juste.`;
    }
  }

  // Finished = the last readable value is the final answer, in reduced form, with no error.
  const lastStep = out[out.length - 1];
  const finalChain = { derive: 'df', simplify: 'expr', tangent: 'y', evaluate: 'f@' + (a && R.str(a)) }[task];
  const finished = !!last && !last.wrong && lastStep?.status === 'ok' && last.target.chain === finalChain
    && Poly.equals(last.value, answer) && (answerKind === 'number' ? isReducedNumber(last.src) : isReducedPoly(last.src, v));
  const final = firstError ? 'incorrect' : finished ? 'correct' : 'incomplete';
  const summary = final === 'correct' ? 'Raisonnement juste et terminé.'
    : final === 'incorrect' ? `Première erreur à la ligne ${firstError.index + 1} : reprends à partir de là.`
    : !out.length ? 'Écris ton raisonnement, une étape par ligne.'
    : out.some(s => s.status === 'unreadable') ? 'Certaines lignes sont illisibles : réécris-les clairement.'
    : 'Pas d’erreur jusqu’ici. Continue jusqu’au résultat sous forme réduite.';
  const result = { steps: out, firstError, final, summary, expectedMismatch };
  if (revealSolution) result.solution = prettyAnswer(answer, answerKind, v);
  return result;
}
