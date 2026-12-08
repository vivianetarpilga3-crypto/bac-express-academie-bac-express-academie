// BAC EXPRESS — Physics engine: closed-form kinematics for the future lab.
// SI units throughout (m, s, kg, m·s⁻¹, J). No friction: projectile motion in a uniform
// gravitational field, from analytic expressions (no numerical integration).

const finite = (v, name) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} : nombre fini attendu`); return v; };
const vec = (v, name = 'vecteur') => { if (!Array.isArray(v) || !v.length) throw new TypeError(`${name} : tableau de nombres attendu`); v.forEach((x, i) => finite(x, `${name}[${i}]`)); return v; };
const sameLength = (a, b) => { if (a.length !== b.length) throw new RangeError('Vecteurs de dimensions différentes'); };

// ---------- vectors (any dimension) ----------
export const norm = v => Math.hypot(...vec(v));
export function add(a, b) { vec(a); vec(b); sameLength(a, b); return a.map((x, i) => x + b[i]); }
export function sub(a, b) { vec(a); vec(b); sameLength(a, b); return a.map((x, i) => x - b[i]); }
export function scale(v, k) { finite(k, 'k'); return vec(v).map(x => x * k); }
export function dot(a, b) { vec(a); vec(b); sameLength(a, b); return a.reduce((s, x, i) => s + x * b[i], 0); }
/** Angle between two non-zero vectors, in degrees (0 to 180). */
export function angle(a, b) {
  const na = norm(a), nb = norm(b);
  if (!na || !nb) throw new RangeError('Angle non défini avec un vecteur nul');
  const c = Math.min(1, Math.max(-1, dot(a, b) / (na * nb)));
  return (Math.acos(c) * 180) / Math.PI;
}

/** Kinetic, gravitational potential (reference h = 0) and mechanical energy, in J. */
export function energies(m, v, h, g = 9.81) {
  finite(m, 'm'); finite(h, 'h'); finite(g, 'g');
  if (m <= 0) throw new RangeError('La masse doit être strictement positive');
  const speed = Array.isArray(v) ? norm(v) : Math.abs(finite(v, 'v'));
  const Ec = 0.5 * m * speed * speed, Epp = m * g * h;
  return { Ec, Epp, Em: Ec + Epp };
}

/**
 * Projectile launched from (0, h0) at speed v0 (m·s⁻¹) and angle angleDeg above the
 * horizontal, axis Oy upwards, landing on the ground y = 0. Returns range, apex, flight
 * time and the trajectory functions positionAt(t) -> {x, y}, velocityAt(t) -> {vx, vy}.
 */
export function projectile(v0, angleDeg, g = 9.81, h0 = 0) {
  finite(v0, 'v0'); finite(angleDeg, 'angle'); finite(g, 'g'); finite(h0, 'h0');
  if (v0 < 0) throw new RangeError('v0 doit être positive ou nulle');
  if (g <= 0) throw new RangeError('g doit être strictement positive');
  if (h0 < 0) throw new RangeError('h0 doit être positive ou nulle');
  if (angleDeg < -90 || angleDeg > 90) throw new RangeError('Angle attendu entre −90° et 90°');
  const a = (angleDeg * Math.PI) / 180;
  // exact trigonometric values for the usual angles (avoids cos 90° = 6e-17)
  const EXACT = { 0: [1, 0], 90: [0, 1], [-90]: [0, -1], 30: [Math.sqrt(3) / 2, 0.5], 60: [0.5, Math.sqrt(3) / 2], 45: [Math.SQRT1_2, Math.SQRT1_2] };
  const [cos, sin] = EXACT[angleDeg] ?? [Math.cos(a), Math.sin(a)];
  const vx = v0 * cos, vy0 = v0 * sin;
  if (vx === 0 && vy0 === 0 && h0 === 0) {
    return { range: 0, apexTime: 0, apexHeight: 0, flightTime: 0, positionAt: () => ({ x: 0, y: 0 }), velocityAt: () => ({ vx: 0, vy: 0 }) };
  }
  const apexTime = vy0 > 0 ? vy0 / g : 0;
  const apexHeight = h0 + (vy0 > 0 ? (vy0 * vy0) / (2 * g) : 0);
  const flightTime = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h0)) / g;
  const time = t => { finite(t, 't'); if (t < 0 || t > flightTime * (1 + 1e-12)) throw new RangeError(`t hors du vol [0 ; ${flightTime}] s`); return t; };
  return {
    range: vx * flightTime, apexTime, apexHeight, flightTime,
    positionAt: t => (time(t), { x: vx * t, y: h0 + vy0 * t - 0.5 * g * t * t }),
    velocityAt: t => (time(t), { vx, vy: vy0 - g * t }),
  };
}
