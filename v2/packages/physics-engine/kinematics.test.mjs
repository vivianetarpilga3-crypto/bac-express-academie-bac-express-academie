import assert from 'node:assert/strict';
import { projectile, energies, norm, add, sub, scale, dot, angle } from './kinematics.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a} ≈ ${b}`);

// ---- hand-computed references
// v0 = 20 m/s, 45°, g = 9.81: R = v0² sin(2α)/g = 400/9.81 = 40.7747… m ; tS = v0 sin α / g = 14.1421/9.81 = 1.4416 s
// hS = v0² sin²α /(2g) = 200/19.62 = 10.1937 m ; T = 2 tS = 2.8832 s
const p = projectile(20, 45);
near(p.range, 40.77, 0.005, 'portée 40,77 m'); near(p.range, 400 / 9.81, 1e-12, 'portée exacte');
near(p.apexTime, 1.4416, 1e-4, 'date du sommet'); near(p.apexHeight, 10.1937, 1e-4, 'hauteur du sommet');
near(p.flightTime, 2.8832, 1e-4, 'durée du vol'); near(p.flightTime, 2 * p.apexTime, 1e-12, 'vol symétrique');
near(p.positionAt(p.flightTime).y, 0, 1e-12, 'retour au sol'); near(p.positionAt(p.apexTime).y, p.apexHeight, 1e-12, 'sommet sur la trajectoire');
near(p.velocityAt(p.apexTime).vy, 0, 1e-12, 'vitesse verticale nulle au sommet');
// v0 = 10, 30°, g = 10: vy0 = 5, T = 1 s, R = 10 cos 30° = 8.6603 m, hS = 1.25 m
const q = projectile(10, 30, 10);
near(q.flightTime, 1, 1e-12, 'T = 1 s'); near(q.range, 8.660254, 1e-6, 'R = 5√3 m'); near(q.apexHeight, 1.25, 1e-12, 'hS = 1,25 m');
// horizontal launch from h0 = 5 m, g = 10: T = √(2h/g) = 1 s, R = 10 m
const h = projectile(10, 0, 10, 5);
near(h.flightTime, 1, 1e-12, 'tir horizontal T'); near(h.range, 10, 1e-12, 'tir horizontal R'); ok(h.apexTime === 0 && h.apexHeight === 5, 'pas de montée');
// complementary angles give the same range
near(projectile(15, 30).range, projectile(15, 60).range, 1e-9, 'angles complémentaires');
// 45° maximises the range from the ground
ok([10, 20, 30, 40, 50, 60, 70, 80].every(a => projectile(20, a).range <= p.range + 1e-12), 'portée maximale à 45°');
near(projectile(20, 90).range, 0, 1e-12, 'tir vertical : portée nulle');
ok(projectile(0, 30).range === 0 && projectile(0, 30).flightTime === 0, 'v0 = 0 au sol');

// ---- mechanical energy is conserved along every trajectory (no friction), to 1e-9
for (const [v0, a, g, h0] of [[20, 45, 9.81, 0], [12, 70, 9.81, 3], [8, -20, 9.81, 15], [30, 10, 1.62, 0], [5, 90, 9.81, 2]]) {
  const m = 0.45, traj = projectile(v0, a, g, h0), E0 = energies(m, v0, h0, g).Em;
  for (let i = 0; i <= 200; i++) {
    const t = (traj.flightTime * i) / 200, pos = traj.positionAt(t), vel = traj.velocityAt(t);
    const E = energies(m, [vel.vx, vel.vy], pos.y, g);
    ok(Math.abs(E.Em - E0) <= 1e-9 * Math.max(1, E0), `Em conservée (${v0}, ${a}°, h0=${h0}) t=${t}`);
  }
}
const e = energies(2, 3, 10, 10);
ok(e.Ec === 9 && e.Epp === 200 && e.Em === 209, 'Ec = ½mv², Epp = mgh');
ok(energies(1, [3, 4], 0).Ec === 12.5, 'speed from a velocity vector');

// ---- vectors
ok(norm([3, 4]) === 5 && norm([2, 3, 6]) === 7, 'norm'); assert.deepEqual(add([1, 2], [3, -4]), [4, -2]); assert.deepEqual(sub([1, 2], [3, -4]), [-2, 6]);
assert.deepEqual(scale([1, -2, 3], 2), [2, -4, 6]); ok(dot([1, 2], [3, 4]) === 11, 'dot'); n += 3;
near(angle([1, 0], [0, 1]), 90, 1e-12, 'angle droit'); near(angle([1, 1], [1, 0]), 45, 1e-12, 'angle 45°'); near(angle([1, 0], [-1, 0]), 180, 1e-12, 'angle plat');

// ---- refusals
for (const f of [() => projectile(-1, 30), () => projectile(10, 120), () => projectile(10, 30, 0), () => projectile(10, 30, 9.81, -1), () => projectile(NaN, 30),
  () => p.positionAt(-1), () => p.positionAt(p.flightTime + 1), () => energies(0, 1, 1), () => add([1], [1, 2]), () => angle([0, 0], [1, 0]), () => norm([]), () => norm(['a'])])
  { assert.throws(f); n++; }
console.log(`${n} kinematics assertions passed`);
