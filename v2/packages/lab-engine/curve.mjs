// BAC EXPRESS — Laboratoire. Polynomial curves on screen: sampling, viewport ↔ pixel mapping,
// exact tangent at a rational abscissa (math-engine/poly.mjs), slope display.
import { Poly, tangent as exactTangent, parsePoly } from '../math-engine/poly.mjs';
import { toRat, toFloat, fmtRat, fmt, R } from './num.mjs';

/** Float evaluation (Horner) for drawing only. */
export function evalFloat(poly, x) {
  const deg = Poly.degree(poly);
  if (deg < 0) return 0;
  let y = 0;
  for (let k = deg; k >= 0; k--) y = y * x + (poly.has(k) ? toFloat(poly.get(k)) : 0);
  return y;
}

/**
 * Viewport: world rectangle [xMin,xMax]×[yMin,yMax] drawn in a width×height pixel box with
 * an inner padding. Screen y grows downwards.
 */
export function makeViewport({ xMin, xMax, yMin, yMax, width, height, padding = 0 }) {
  if (!(xMax > xMin) || !(yMax > yMin)) throw new RangeError('Fenêtre vide');
  if (!(width > 2 * padding) || !(height > 2 * padding)) throw new RangeError('Zone de dessin trop petite');
  return { xMin, xMax, yMin, yMax, width, height, padding };
}
export function toScreen(vp, x, y) {
  const w = vp.width - 2 * vp.padding, h = vp.height - 2 * vp.padding;
  return { px: vp.padding + (x - vp.xMin) / (vp.xMax - vp.xMin) * w, py: vp.padding + (vp.yMax - y) / (vp.yMax - vp.yMin) * h };
}
export function toWorld(vp, px, py) {
  const w = vp.width - 2 * vp.padding, h = vp.height - 2 * vp.padding;
  return { x: vp.xMin + (px - vp.padding) / w * (vp.xMax - vp.xMin), y: vp.yMax - (py - vp.padding) / h * (vp.yMax - vp.yMin) };
}

/** n+1 evenly spaced samples {x, y} of the polynomial on [a, b]. */
export function sampleCurve(poly, a, b, n = 120) {
  if (!(b > a) || !(n >= 1)) throw new RangeError('Intervalle ou nombre de points invalide');
  return Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return { x, y: evalFloat(poly, x) }; });
}

/** y-range covering the samples (with margin), so the whole arc on [a,b] is visible. */
export function fitY(poly, a, b, margin = 0.1) {
  const ys = sampleCurve(poly, a, b, 200).map(p => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const m = (hi - lo) * margin;
  return { yMin: lo - m, yMax: hi + m };
}

/**
 * SVG path of the curve inside the viewport. Points far outside the vertical range are
 * clamped to a band just beyond the frame so that the drawing stays bounded (the SVG
 * clips the overflow).
 */
export function curvePath(poly, vp, n = 160) {
  const span = vp.yMax - vp.yMin, lo = vp.yMin - span, hi = vp.yMax + span;
  return sampleCurve(poly, vp.xMin, vp.xMax, n).map((p, i) => {
    const { px, py } = toScreen(vp, p.x, Math.min(hi, Math.max(lo, p.y)));
    return (i ? 'L' : 'M') + px.toFixed(2) + ' ' + py.toFixed(2);
  }).join(' ');
}

/** Pretty polynomial with unicode exponents and minus signs: 3x² − 4x + 1. */
export function polyText(poly, v = 'x') {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const s = Poly.str(poly, v)
    .replace(/\^(\d+)/g, (_, d) => [...d].map(c => SUP[+c]).join(''))
    .replace(/(\d+)\/(\d+)/g, (m, _n, _d, at, all) => {
      const f = fmtRat(toRat(m));
      return f.includes('/') && all[at + m.length] === v ? `(${f})` : f;
    });
  return s.replace(/(?!^)([+-])/g, ' $1 ').replace(/-/g, '−');
}

/**
 * Exact tangent at abscissa a (rational, or a decimal number as written).
 * Returns exact values and their display strings.
 */
export function tangentAt(poly, a) {
  const ar = toRat(a);
  const fa = Poly.evaluate(poly, ar), slope = Poly.evaluate(Poly.derive(poly), ar);
  const line = exactTangent(poly, ar);
  return {
    a: ar, fa, slope, line,
    equation: 'y = ' + polyText(line),
    slopeText: fmtRat(slope),
    readout: `f′(${fmtRat(ar)}) = ${fmtRat(slope)}`,
    point: { x: toFloat(ar), y: toFloat(fa) },
  };
}

/** Segment of the tangent line clipped to the viewport's x-range, in pixels. */
export function tangentSegment(vp, t) {
  const m = toFloat(t.slope), x0 = t.point.x, y0 = t.point.y;
  const p1 = toScreen(vp, vp.xMin, y0 + m * (vp.xMin - x0));
  const p2 = toScreen(vp, vp.xMax, y0 + m * (vp.xMax - x0));
  return { x1: p1.px, y1: p1.py, x2: p2.px, y2: p2.py };
}

/** Grid positions (integers) inside [lo, hi], at most ~maxLines lines. */
export function gridTicks(lo, hi, maxLines = 10) {
  const raw = (hi - lo) / maxLines, pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map(k => k * pow).find(s => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-12; v += step) out.push(Math.abs(v) < 1e-12 ? 0 : +v.toFixed(10));
  return out;
}

/** Screen-reader description of the tangent state. */
export function describeTangent(poly, t) {
  const m = R.sign(t.slope);
  const trend = m > 0 ? 'la courbe monte' : m < 0 ? 'la courbe descend' : 'tangente horizontale';
  return `Courbe de f(x) = ${polyText(poly)}. Point A d’abscisse ${fmtRat(t.a)}, f(${fmtRat(t.a)}) = ${fmtRat(t.fa)}. Pente de la tangente ${t.readout}, ${trend}. Tangente : ${t.equation}.`;
}

export { parsePoly, fmt };
