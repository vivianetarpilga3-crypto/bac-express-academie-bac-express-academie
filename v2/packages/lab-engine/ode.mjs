// BAC EXPRESS — Laboratoire. Linear ODE y′ = a·y + b: exact solution and Euler's method.
// For a ≠ 0: y(t) = (y₀ + b/a)·e^{a(t − t₀)} − b/a ; for a = 0: y(t) = y₀ + b(t − t₀).

function num(x, name) { if (typeof x !== 'number' || !Number.isFinite(x)) throw new RangeError(`${name} doit être un nombre fini`); return x; }

/** Exact solution with y(t₀) = y₀. */
export function exactSolution(a, b, y0, t0 = 0) {
  num(a, 'a'); num(b, 'b'); num(y0, 'y0'); num(t0, 't0');
  if (a === 0) return t => y0 + b * (t - t0);
  const c = y0 + b / a;
  return t => c * Math.exp(a * (t - t0)) - b / a;
}

/** Constant (equilibrium) solution −b/a, or null when a = 0. */
export const equilibrium = (a, b) => (a === 0 ? null : -b / a);

/** Euler's method on [t₀, T] with step h: list of {t, y}; the last step lands exactly on T. */
export function euler(a, b, y0, T, h, t0 = 0) {
  num(T, 'T'); num(h, 'h');
  if (!(h > 0)) throw new RangeError('Pas strictement positif attendu');
  if (!(T > t0)) throw new RangeError('T doit être supérieur à t0');
  const n = Math.round((T - t0) / h);
  if (n < 1 || n > 100000 || Math.abs(n * h - (T - t0)) > 1e-9 * Math.max(1, T - t0)) throw new RangeError('Le pas doit diviser l’intervalle (au plus 100 000 pas)');
  const out = [{ t: t0, y: y0 }];
  let y = y0;
  for (let i = 1; i <= n; i++) { y = y + h * (a * y + b); out.push({ t: t0 + i * h, y }); }
  return out;
}

/** |Euler(T) − y(T)| for a given step. */
export function eulerError(a, b, y0, T, h, t0 = 0) {
  const pts = euler(a, b, y0, T, h, t0);
  return Math.abs(pts[pts.length - 1].y - exactSolution(a, b, y0, t0)(T));
}

export function describeOde(a, b, y0, T, h) {
  const f = v => v.toFixed(3).replace('.', ',').replace('-', '−');
  const pts = euler(a, b, y0, T, h), last = pts[pts.length - 1];
  const eq = equilibrium(a, b);
  return `y′ = ${f(a)}·y + ${f(b)}, y(0) = ${f(y0)}. Solution exacte en t = ${f(T)} : ${f(exactSolution(a, b, y0)(T))}. ` +
    `Euler avec un pas de ${f(h)} : ${f(last.y)}, erreur ${f(Math.abs(last.y - exactSolution(a, b, y0)(T)))}.` +
    (eq === null ? '' : ` Solution constante : y = ${f(eq)}.`);
}
