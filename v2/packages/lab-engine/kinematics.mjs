// BAC EXPRESS — Laboratoire (local to the lab; the full physics engine lives elsewhere).
// Projectile without air resistance in a uniform field g, energies, 2D vectors. SI units.

export const G_EARTH = 9.81;
const deg = d => d * Math.PI / 180;
function pos(x, name) { if (typeof x !== 'number' || !Number.isFinite(x)) throw new RangeError(`${name} : nombre fini attendu`); return x; }

/**
 * Launch from (0, h0) with speed v0 (m/s) at angle (degrees, −90…90) above the horizontal.
 * Returns kinematic quantities and functions of time.
 */
export function projectile({ v0, angleDeg, h0 = 0, g = G_EARTH }) {
  pos(v0, 'v0'); pos(angleDeg, 'angle'); pos(h0, 'h0'); pos(g, 'g');
  if (v0 < 0) throw new RangeError('Vitesse initiale positive attendue');
  if (g <= 0) throw new RangeError('g strictement positif attendu');
  if (h0 < 0) throw new RangeError('Hauteur de lancement positive attendue');
  if (angleDeg < -90 || angleDeg > 90) throw new RangeError('Angle entre −90° et 90° attendu');
  const vx = v0 * Math.cos(deg(angleDeg)), vy = v0 * Math.sin(deg(angleDeg));
  // y(t) = h0 + vy t − g t²/2 = 0, positive root.
  const flightTime = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  const apexTime = Math.max(0, vy / g);
  const position = t => ({ x: vx * t, y: h0 + vy * t - g * t * t / 2 });
  const velocity = t => ({ x: vx, y: vy - g * t });
  return {
    vx, vy, g, h0, flightTime, apexTime,
    range: vx * flightTime,
    maxHeight: h0 + vy * apexTime - g * apexTime * apexTime / 2,
    position, velocity,
    trajectory: (n = 60) => Array.from({ length: n + 1 }, (_, i) => position(flightTime * i / n)),
  };
}

/** Kinetic ½mv², potential mgy (reference y = 0), mechanical sum. Joules. */
export function energies(m, speed, y, g = G_EARTH) {
  pos(m, 'm'); pos(speed, 'v'); pos(y, 'y');
  if (m <= 0) throw new RangeError('Masse strictement positive attendue');
  const kinetic = 0.5 * m * speed * speed, potential = m * g * y;
  return { kinetic, potential, mechanical: kinetic + potential };
}

export const vec = {
  add: (u, v) => ({ x: u.x + v.x, y: u.y + v.y }),
  sub: (u, v) => ({ x: u.x - v.x, y: u.y - v.y }),
  scale: (u, k) => ({ x: u.x * k, y: u.y * k }),
  dot: (u, v) => u.x * v.x + u.y * v.y,
  norm: u => Math.hypot(u.x, u.y),
  /** Oriented angle from u to v in degrees, in ]−180, 180]. */
  angle: (u, v) => { if (!vec.norm(u) || !vec.norm(v)) throw new RangeError('Angle non défini pour un vecteur nul'); return Math.atan2(u.x * v.y - u.y * v.x, vec.dot(u, v)) * 180 / Math.PI; },
};

const f = (v, d = 2) => v.toFixed(d).replace(/\.?0+$/, '').replace('.', ',').replace(/^-/, '−');
export function describeProjectile(p, t, m) {
  const P = p.position(t), V = p.velocity(t), sp = vec.norm(V);
  let txt = `Lancer à ${f(Math.hypot(p.vx, p.vy))} m/s. Portée ${f(p.range)} m, flèche ${f(p.maxHeight)} m, durée de vol ${f(p.flightTime)} s. ` +
    `À t = ${f(t)} s : x = ${f(P.x)} m, y = ${f(P.y)} m, vitesse ${f(sp)} m/s.`;
  if (m) { const e = energies(m, sp, P.y, p.g); txt += ` Énergie cinétique ${f(e.kinetic, 1)} J, potentielle ${f(e.potential, 1)} J, mécanique ${f(e.mechanical, 1)} J.`; }
  return txt;
}
export function describeVectors(u, v) {
  const s = vec.add(u, v);
  return `Vecteur u (${f(u.x)} ; ${f(u.y)}), norme ${f(vec.norm(u))}. Vecteur v (${f(v.x)} ; ${f(v.y)}), norme ${f(vec.norm(v))}. ` +
    `Somme u + v (${f(s.x)} ; ${f(s.y)}), norme ${f(vec.norm(s))}.`;
}
