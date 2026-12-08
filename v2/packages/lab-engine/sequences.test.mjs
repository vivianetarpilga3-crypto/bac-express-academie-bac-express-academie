import assert from 'node:assert/strict';
import { term, terms, sum, threshold, describeSequence } from './sequences.mjs';
import { rat, R, toRat, cmp } from './num.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };

// catalogue items: u₀=6, r=4 → u₃=18 ; u₀=3, q=3 → u₂=27
eq(term('arith', 6, 4, 3), rat(18n)); eq(term('geo', 3, 3, 2), rat(27n));
eq(terms('arith', 6, 4, 4), [6n, 10n, 14n, 18n].map(v => rat(v)));
eq(terms('geo', 100, 0.5, 4), [rat(100n), rat(50n), rat(25n), rat(25n, 2n)]);
eq(term('geo', 2, -1.5, 3), rat(-27n, 4n));
// sums: 1+2+…+100 = 5050 ; 1+2+4+…+2^10 = 2047 ; q = 1
eq(sum('arith', 1, 1, 99), rat(5050n)); eq(sum('geo', 1, 2, 10), rat(2047n)); eq(sum('geo', 5, 1, 3), rat(20n));
eq(sum('geo', 1, 0.5, 2), rat(7n, 4n));
// property: closed formula = term-by-term sum (exact)
for (const [k, u0, r] of [['arith', 3, -2], ['arith', 0.5, 0.25], ['geo', 3, -2], ['geo', 7, 0.3], ['geo', -1, 1.1]])
  for (const N of [0, 1, 5, 17]) eq(sum(k, u0, r, N), terms(k, u0, r, N + 1).reduce(R.add, rat(0n)), `${k} ${u0} ${r} ${N}`);
// property: recurrence = explicit formula
for (let i = 0; i < 12; i++) eq(terms('geo', 3, -0.5, 12)[i], term('geo', 3, -0.5, i));
// thresholds
eq(threshold('arith', 6, 4, 100), { n: 24, value: rat(102n) });
eq(threshold('geo', 1, 2, 1000).n, 10);              // 2^10 = 1024 ≥ 1000 > 512
eq(threshold('geo', 1000, 0.9, 1, { direction: 'down' }).n, 66); // 0.9^65 ≈ 1.06e-3 > 1e-3 ≥ 0.9^66 ≈ 9.55e-4
eq(threshold('arith', 6, 4, 2).n, 0);
eq(threshold('arith', 6, -1, 100).reason, 'jamais'); eq(threshold('arith', 6, 0, 100).reason, 'jamais');
eq(threshold('geo', 1, 0.5, 2).reason, 'jamais'); eq(threshold('geo', 0, 3, 1).reason, 'jamais');
eq(threshold('geo', -8, 0.5, -1).n, 3);               // −8, −4, −2, −1
eq(threshold('geo', -8, 0.5, 0).reason, 'jamais');    // tends to 0 without reaching it
eq(threshold('geo', -8, 0, 0).n, 1);                  // q = 0: u₁ = 0
eq(threshold('geo', 1, -0.5, 2).reason, 'jamais'); eq(threshold('geo', 1, -2, 10).n, 4); // 1, −2, 4, −8, 16
eq(threshold('arith', 0, 0.001, 10, { maxN: 50 }).reason, 'borne');
// property: brute force agreement, including proven impossibilities
const qs = [-2, -1, -0.5, 0, 0.5, 1, 1.5], us = [-4, -1, 0, 1, 3], Ss = [-5, -0.5, 0, 0.5, 2, 20];
for (const q of qs) for (const u0 of us) for (const S of Ss) for (const dir of ['up', 'down']) {
  const res = threshold('geo', u0, q, S, { direction: dir, maxN: 200 });
  const seq = terms('geo', u0, q, 301), hit = seq.findIndex(v => (dir === 'up' ? cmp(v, toRat(S)) >= 0 : cmp(v, toRat(S)) <= 0));
  if (res.n !== null) eq(res.n, hit, `geo ${u0} ${q} ${S} ${dir}`); else ok(res.reason === 'jamais' ? hit === -1 : hit > 200, `geo ${u0} ${q} ${S} ${dir} ${res.reason}`);
}
for (const r of [-2, 0, 1.5]) for (const u0 of us) for (const S of Ss) {
  const res = threshold('arith', u0, r, S, { maxN: 200 }), hit = terms('arith', u0, r, 301).findIndex(v => cmp(v, toRat(S)) >= 0);
  if (res.n !== null) eq(res.n, hit); else ok(hit === -1);
}
assert.throws(() => term('other', 1, 1, 1)); assert.throws(() => term('arith', 1, 1, -1)); n += 2;
ok(/u3 = 18/.test(describeSequence('arith', 6, 4, 5, 100)) && /n = 24/.test(describeSequence('arith', 6, 4, 5, 100)));
console.log(`sequences: ${n} assertions`);
