import assert from 'node:assert/strict';
import { validateTree, pathProbability, totalProbability, inverseConditional, simpleTree, stepProbability, describeTree } from './probability.mjs';
import { rat, R } from './num.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

// Classic screening example: P(M) = 0.01, P_M(T) = 0.99, P_M̄(T) = 0.05
const t = simpleTree(0.01, 0.99, 0.05);
eq(pathProbability(t, 'A', 'B'), rat(99n, 10000n));
eq(totalProbability(t, 'B'), rat(594n, 10000n));                   // 0.0099 + 0.0495
eq(inverseConditional(t, 'A', 'B'), rat(1n, 6n));                  // 0.0099 / 0.0594 = 1/6 exactly
// sums of probabilities: all paths = 1, P(B) + P(B̄) = 1, Bayes posteriors sum to 1
const paths = ['A', 'Ā'].flatMap(a => ['B', 'B̄'].map(b => pathProbability(t, a, b)));
eq(paths.reduce(R.add, rat(0n)), rat(1n));
eq(R.add(totalProbability(t, 'B'), totalProbability(t, 'B̄')), rat(1n));
eq(R.add(inverseConditional(t, 'A', 'B'), inverseConditional(t, 'Ā', 'B')), rat(1n));
// exact validation in rationals: 0.1 + 0.2 + 0.7 = 1 (fails in floating point naive check)
const three = { first: [{ name: 'U1', p: 0.1 }, { name: 'U2', p: 0.2 }, { name: 'U3', p: 0.7 }], second: { U1: [{ name: 'R', p: 0.3 }, { name: 'N', p: 0.7 }], U2: [{ name: 'R', p: 0.5 }, { name: 'N', p: 0.5 }], U3: [{ name: 'R', p: 0.25 }, { name: 'N', p: 0.75 }] } };
eq(totalProbability(three, 'R'), rat(61n, 200n));                   // 0.03 + 0.1 + 0.175 = 0.305
eq(inverseConditional(three, 'U3', 'R'), rat(35n, 61n));             // 0.175 / 0.305
// invalid trees are refused with an explicit reason
assert.throws(() => validateTree(simpleTree(1.2, 0.5, 0.5)), /hors de \[0 ; 1\]/); n++;
assert.throws(() => validateTree({ first: [{ name: 'A', p: 0.5 }, { name: 'Ā', p: 0.4 }], second: {} }), /somme 0,9 au lieu de 1/); n++;
assert.throws(() => validateTree({ ...three, second: { ...three.second, U2: [{ name: 'R', p: 0.5 }, { name: 'X', p: 0.5 }] } }), /mêmes événements/); n++;
assert.throws(() => inverseConditional(simpleTree(0.5, 0, 0), 'A', 'B'), /P\(B\) = 0/); n++;
assert.throws(() => pathProbability(t, 'A', 'Z'), /Chemin/); n++;
// independence: P_A(B) = P_Ā(B) ⇒ P_B(A) = P(A)
eq(inverseConditional(simpleTree(0.3, 0.6, 0.6), 'A', 'B'), rat(3n, 10n));
// stepping by 0.05 stays exact and inside [0, 1]
let p = rat(0n); for (let i = 0; i < 25; i++) p = stepProbability(p, 1); eq(p, rat(1n));
eq(stepProbability(0.35, 1), rat(2n, 5n)); eq(stepProbability(0, -1), rat(0n));
// exhaustive property over the 0.05 grid used by the UI
const grid = Array.from({ length: 21 }, (_, i) => rat(BigInt(i), 20n));
for (const a of grid.filter((_, i) => i % 4 === 1)) for (const b of grid.filter((_, i) => i % 5 === 0)) for (const c of grid.filter((_, i) => i % 5 === 2)) {
  const tr = simpleTree(a, b, c), pB = totalProbability(tr, 'B');
  eq(R.add(pB, totalProbability(tr, 'B̄')), rat(1n));
  if (R.sign(pB)) eq(R.mul(inverseConditional(tr, 'A', 'B'), pB), pathProbability(tr, 'A', 'B'));
}
ok(/P_B\(A\) = 1\/6/.test(describeTree(t)));
console.log(`probability: ${n} assertions`);
