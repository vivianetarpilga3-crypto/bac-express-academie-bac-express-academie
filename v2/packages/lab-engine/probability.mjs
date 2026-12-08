// BAC EXPRESS — Laboratoire. Two-level weighted probability tree with exact rationals:
// validation (each set of sibling branches sums to 1), path probability, total
// probability formula and inverse conditional probability (Bayes).
import { rat, R, toRat, fmtRat, cmp } from './num.mjs';

const ONE = rat(1), ZERO = rat(0);

/**
 * tree = { first: [{ name, p }], second: { [firstName]: [{ name, p }] } }
 * Every first-level event carries the same list of second-level event names.
 * Returns a normalised tree with exact probabilities; throws with a French message otherwise.
 */
export function validateTree(tree) {
  if (!tree || !Array.isArray(tree.first) || tree.first.length < 2) throw new RangeError('Au moins deux branches au premier niveau');
  const level = (list, where) => {
    const out = list.map(b => {
      const p = toRat(b.p);
      if (cmp(p, ZERO) < 0 || cmp(p, ONE) > 0) throw new RangeError(`Probabilité hors de [0 ; 1] (${where}, ${b.name})`);
      return { name: String(b.name), p };
    });
    const total = out.reduce((s, b) => R.add(s, b.p), ZERO);
    if (!R.eq(total, ONE)) throw new RangeError(`Les branches ${where} ont pour somme ${fmtRat(total)} au lieu de 1`);
    if (new Set(out.map(b => b.name)).size !== out.length) throw new RangeError('Noms de branches en double');
    return out;
  };
  const first = level(tree.first, 'du premier niveau');
  let names = null;
  const second = {};
  for (const f of first) {
    const list = tree.second?.[f.name];
    if (!Array.isArray(list) || list.length < 2) throw new RangeError(`Branches manquantes après ${f.name}`);
    second[f.name] = level(list, `issues de ${f.name}`);
    const ns = second[f.name].map(b => b.name).sort().join('|');
    if (names !== null && ns !== names) throw new RangeError('Les mêmes événements doivent suivre chaque branche');
    names = ns;
  }
  return { first, second };
}

/** P(first ∩ second) = P(first) × P_first(second). */
export function pathProbability(tree, firstName, secondName) {
  const t = validateTree(tree);
  const f = t.first.find(b => b.name === firstName);
  const s = f && t.second[firstName].find(b => b.name === secondName);
  if (!s) throw new RangeError('Chemin inexistant');
  return R.mul(f.p, s.p);
}

/** Total probability: P(second) = Σ P(firstᵢ) × P_firstᵢ(second). */
export function totalProbability(tree, secondName) {
  const t = validateTree(tree);
  return t.first.reduce((s, f) => R.add(s, pathProbability(t, f.name, secondName)), ZERO);
}

/** Inverse conditional probability P_second(first) = P(first ∩ second) / P(second). */
export function inverseConditional(tree, firstName, secondName) {
  const pB = totalProbability(tree, secondName);
  if (R.sign(pB) === 0) throw new RangeError(`P(${secondName}) = 0 : probabilité conditionnelle non définie`);
  return R.div(pathProbability(tree, firstName, secondName), pB);
}

/** Classic tree A / Ā then B / B̄ from P(A), P_A(B), P_Ā(B). */
export function simpleTree(pA, pBA, pBnotA) {
  const c = x => R.sub(ONE, toRat(x));
  return {
    first: [{ name: 'A', p: toRat(pA) }, { name: 'Ā', p: c(pA) }],
    second: {
      A: [{ name: 'B', p: toRat(pBA) }, { name: 'B̄', p: c(pBA) }],
      'Ā': [{ name: 'B', p: toRat(pBnotA) }, { name: 'B̄', p: c(pBnotA) }],
    },
  };
}

/** Step a probability by ±0.05 inside [0, 1], exactly. */
export function stepProbability(p, dir, step = rat(1n, 20n)) {
  const next = R.add(toRat(p), R.mul(rat(BigInt(Math.sign(dir))), step));
  return cmp(next, ZERO) < 0 ? ZERO : cmp(next, ONE) > 0 ? ONE : next;
}

export function describeTree(tree) {
  const t = validateTree(tree);
  const pB = totalProbability(t, 'B');
  const parts = [`P(A) = ${fmtRat(t.first[0].p)}`, `P_A(B) = ${fmtRat(t.second.A[0].p)}`, `P_Ā(B) = ${fmtRat(t.second['Ā'][0].p)}`, `P(B) = ${fmtRat(pB)}`];
  parts.push(R.sign(pB) === 0 ? 'P_B(A) non définie car P(B) = 0' : `P_B(A) = ${fmtRat(inverseConditional(t, 'A', 'B'))}`);
  return 'Arbre pondéré. ' + parts.join(', ') + '.';
}
