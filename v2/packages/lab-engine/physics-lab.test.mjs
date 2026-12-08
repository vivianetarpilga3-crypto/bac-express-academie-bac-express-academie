// ODE, projectile/energies/vectors and titration (lab-local models).
import assert from 'node:assert/strict';
import { exactSolution, equilibrium, euler, eulerError, describeOde } from './ode.mjs';
import { projectile, energies, vec, G_EARTH, describeProjectile, describeVectors } from './kinematics.mjs';
import { titration, hydronium, KE_25, describeTitration } from './chemistry.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const close = (a, b, e = 1e-9, m) => ok(Math.abs(a - b) <= e, m || `${a} ≈ ${b} (±${e})`);

// ---------- ODE y' = a y + b ----------
// y' = −2y + 4, y(0) = 0 → y = 2 − 2e^{−2t}
const y = exactSolution(-2, 4, 0);
close(y(0), 0); close(y(1), 2 - 2 * Math.exp(-2)); eq(equilibrium(-2, 4), 2); eq(equilibrium(0, 3), null);
// the formula satisfies the equation (central difference) and the initial condition
for (const [a, b, y0] of [[-2, 4, 0], [0.5, -1, 3], [1, 0, 1], [-0.3, 0, 5]]) {
  const s = exactSolution(a, b, y0); close(s(0), y0);
  for (const t of [0.3, 1, 2.5]) { const h = 1e-5, d = (s(t + h) - s(t - h)) / (2 * h); close(d, a * s(t) + b, 1e-5 * Math.max(1, Math.abs(d))); }
}
close(exactSolution(0, 3, 1)(2), 7);  // a = 0: y = 1 + 3t
// Euler: one step by hand, exact on a = 0, error decreasing with the step (order 1)
eq(euler(-2, 4, 0, 0.5, 0.5).map(p => p.y), [0, 2]);       // y1 = 0 + 0.5(−2·0 + 4)
eq(euler(1, 0, 1, 1, 0.25).at(-1).y, 1.25 ** 4);
close(euler(0, 3, 1, 2, 0.1).at(-1).y, 7, 1e-12);
let prev = Infinity; const errs = [];
for (const h of [0.2, 0.1, 0.05, 0.025, 0.0125]) { const e = eulerError(-2, 4, 0, 2, h); ok(e < prev, 'Euler error decreases ' + h); prev = e; errs.push(e); }
ok(Math.abs(errs[3] / errs[4] - 2) < 0.1, 'order 1');
close(euler(1, 0, 1, 1, 1e-4).at(-1).y, Math.E, 2e-4);
assert.throws(() => euler(1, 0, 1, 1, 0.3)); assert.throws(() => euler(1, 0, 1, 1, -0.1)); n += 2;
ok(/Solution constante : y = 2,000/.test(describeOde(-2, 4, 0, 2, 0.1)));

// ---------- projectile ----------
// v0 = 10 m/s, 45°, g = 10: range v0² sin2α / g = 10 m, height v0² sin²α / 2g = 2.5 m, time 2 v0 sinα / g = √2 s
const p = projectile({ v0: 10, angleDeg: 45, g: 10 });
close(p.range, 10, 1e-12); close(p.maxHeight, 2.5, 1e-12); close(p.flightTime, Math.SQRT2, 1e-12); close(p.apexTime, Math.SQRT2 / 2, 1e-12);
close(p.position(p.flightTime).y, 0, 1e-12); eq(p.position(0), { x: 0, y: 0 });
// symmetric angles give the same range; 45° maximises it
const r = a => projectile({ v0: 20, angleDeg: a }).range;
close(r(30), r(60), 1e-9); ok(r(45) > r(40) && r(45) > r(50));
// launch from a height: root of h0 + vy t − g t²/2 = 0
const ph = projectile({ v0: 5, angleDeg: 0, h0: 20, g: 10 });
close(ph.flightTime, 2, 1e-12); close(ph.range, 10, 1e-12); close(ph.maxHeight, 20, 1e-12);
// the trajectory is the parabola y = x tanα − g x² / (2 v0² cos²α)
for (const q of p.trajectory(20)) close(q.y, q.x - 10 * q.x * q.x / 100, 1e-9);
// conservation of mechanical energy along the flight
const m = 0.5, E0 = energies(m, 10, 0, 10).mechanical;
for (let i = 0; i <= 20; i++) { const t = p.flightTime * i / 20, P = p.position(t), e = energies(m, vec.norm(p.velocity(t)), P.y, 10); close(e.mechanical, E0, 1e-9); }
const e1 = energies(2, 3, 4); close(e1.kinetic, 9); close(e1.potential, 2 * G_EARTH * 4); close(e1.mechanical, 9 + 78.48, 1e-9);
assert.throws(() => projectile({ v0: -1, angleDeg: 10 })); assert.throws(() => projectile({ v0: 1, angleDeg: 100 })); assert.throws(() => energies(0, 1, 1)); n += 3;
ok(/Portée 10 m/.test(describeProjectile(p, 0, m)) && /mécanique 25 J/.test(describeProjectile(p, 0.5, m)));
// vectors
eq(vec.add({ x: 3, y: 1 }, { x: -1, y: 2 }), { x: 2, y: 3 }); eq(vec.sub({ x: 3, y: 1 }, { x: -1, y: 2 }), { x: 4, y: -1 });
eq(vec.norm({ x: -6, y: 8 }), 10); eq(vec.dot({ x: 1, y: 2 }, { x: 3, y: -4 }), -5); eq(vec.scale({ x: 1, y: -2 }, 3), { x: 3, y: -6 });
close(vec.angle({ x: 1, y: 0 }, { x: 0, y: 1 }), 90); close(vec.angle({ x: 1, y: 0 }, { x: 0, y: -1 }), -90);
ok(vec.norm(vec.add({ x: 3, y: 4 }, { x: 1, y: -7 })) <= vec.norm({ x: 3, y: 4 }) + vec.norm({ x: 1, y: -7 }), 'triangle inequality');
ok(/norme 5/.test(describeVectors({ x: 3, y: 4 }, { x: 0, y: 0 })));

// ---------- titration ----------
// HCl 0.10 mol/L, 20.0 mL titrated by NaOH 0.10 mol/L
const T = titration({ Ca: 0.1, Va: 20, Cb: 0.1 });
eq(T.veq, 20); close(T.pH(0), 1, 1e-9); close(T.pH(20), 7, 1e-9);
close(T.pH(10), -Math.log10(0.1 * 10 / 30), 1e-9);            // 1.477
close(T.pH(30), 14 + Math.log10(0.1 * 10 / 50), 1e-9);        // 12.30
ok(T.pH(1000) < 13 && T.pH(1e6) > 12.99, 'limit: pH → 14 + log Cb = 13');
// monotonic increase and steepest slope at the equivalence
const c = T.curve(40, 400);
for (let i = 1; i < c.length; i++) ok(c[i].pH > c[i - 1].pH);
const slopes = c.slice(1).map((q, i) => q.pH - c[i].pH), k = slopes.indexOf(Math.max(...slopes));
ok(Math.abs((c[k].v + c[k + 1].v) / 2 - 20) <= 0.1, 'jump at Veq');
// charge balance holds: [H3O+] − Ke/[H3O+] = D, also for tiny excesses (numerical stability)
for (const D of [0.1, 1e-3, 1e-7, 0, -1e-7, -1e-3, -0.1]) { const h = hydronium(D); close((h - KE_25 / h) / Math.max(Math.abs(D), 1e-7), D / Math.max(Math.abs(D), 1e-7), 1e-6, 'balance ' + D); }
// base titrated by acid mirrors the curve: pH_base(v) = 14 − pH_acid(v)
const B = titration({ analyte: 'base', Ca: 0.05, Va: 10, Cb: 0.1 });
eq(B.veq, 5); close(B.pH(5), 7, 1e-9); close(B.pH(0), 14 + Math.log10(0.05), 1e-9);
const A2 = titration({ Ca: 0.05, Va: 10, Cb: 0.1 }); for (const v of [0, 2, 5, 8]) close(B.pH(v) + A2.pH(v), 14, 1e-9);
assert.throws(() => titration({ Ca: 0, Va: 10, Cb: 0.1 })); assert.throws(() => T.pH(-1)); n += 2;
ok(/à l’équivalence\. pH = 7,00/.test(describeTitration(T, 20)));
console.log(`physics-lab: ${n} assertions`);
