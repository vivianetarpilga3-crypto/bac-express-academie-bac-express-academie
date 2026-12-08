// BAC EXPRESS signature: « l'éclair de preuve ». A grid of measurement points crossed by a
// zigzag bolt that links some of them — reasoning connects the points of proof.
// Pure geometry (no React) so it is shared by the SVG components and tested under Node.

/** Normalised bolt: top-right → centre-left → centre-right → bottom-left. */
export const BOLT = [[0.75, 0], [0.25, 0.5], [0.75, 0.5], [0.25, 1]];

/**
 * Dot grid with the bolt snapped onto its nodes.
 * @param {number} cols @param {number} rows @param {number} width @param {number} height @param {number} pad
 * @returns {{dots:{x:number,y:number,on:boolean}[], bolt:[number,number][], length:number}}
 */
export function proofPattern(cols = 5, rows = 5, width = 24, height = 24, pad = 3) {
  if (cols < 3 || rows < 3) throw new Error('Grille de preuve : au moins 3 × 3 points');
  const sx = (width - 2 * pad) / (cols - 1), sy = (height - 2 * pad) / (rows - 1);
  const node = ([u, v]) => [Math.round(u * (cols - 1)), Math.round(v * (rows - 1))];
  const nodes = BOLT.map(node);
  const on = new Set();
  // Every grid node crossed by a bolt segment is "measured" (lit).
  for (let i = 1; i < nodes.length; i++) {
    const [a, b] = [nodes[i - 1], nodes[i]], steps = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let k = 0; k <= steps; k++) {
      const c = a[0] + (b[0] - a[0]) * k / steps, r = a[1] + (b[1] - a[1]) * k / steps;
      if (Number.isInteger(c) && Number.isInteger(r)) on.add(c + ',' + r);
    }
  }
  const dots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) dots.push({ x: pad + c * sx, y: pad + r * sy, on: on.has(c + ',' + r) });
  const bolt = nodes.map(([c, r]) => [pad + c * sx, pad + r * sy]);
  let length = 0; for (let i = 1; i < bolt.length; i++) length += Math.hypot(bolt[i][0] - bolt[i - 1][0], bolt[i][1] - bolt[i - 1][1]);
  return { dots, bolt, length };
}

export const points = pts => pts.map(p => p.map(n => +n.toFixed(2)).join(',')).join(' ');

/** Stroke glyphs drawn on a 24-unit grid (tab bar, notices). Each part is [element, attrs]. */
export const GLYPHS = {
  today: [['circle', { cx: 12, cy: 12, r: 8 }], ['circle', { cx: 12, cy: 12, r: 2.6, fill: true }], ['line', { x1: 12, y1: 1.5, x2: 12, y2: 4 }]],
  rescue: [['rect', { x: 3.5, y: 3.5, width: 17, height: 17, rx: 5 }], ['line', { x1: 12, y1: 8, x2: 12, y2: 16 }], ['line', { x1: 8, y1: 12, x2: 16, y2: 12 }]],
  agent: [['path', { d: 'M12 3 L13.9 10.1 L21 12 L13.9 13.9 L12 21 L10.1 13.9 L3 12 L10.1 10.1 Z' }]],
  progress: [['line', { x1: 5, y1: 20, x2: 5, y2: 14 }], ['line', { x1: 12, y1: 20, x2: 12, y2: 9 }], ['line', { x1: 19, y1: 20, x2: 19, y2: 4 }]],
  check: [['polyline', { points: '5,12.5 10,17.5 19,7' }]],
  alert: [['line', { x1: 12, y1: 5, x2: 12, y2: 14 }], ['circle', { cx: 12, cy: 19, r: 1.4, fill: true }]],
  info: [['circle', { cx: 12, cy: 5.5, r: 1.4, fill: true }], ['line', { x1: 12, y1: 10, x2: 12, y2: 19 }]],
  bolt: [['polyline', { points: points(proofPattern(5, 5).bolt) }]],
};

/**
 * Mastery ring geometry: arc dash for a real ratio, plus measurement ticks.
 * value/max are real counts; max = 0 yields an empty ring (never an invented ratio).
 */
export function ringGeometry(size, stroke, value, max, ticks = 24) {
  const r = (size - stroke) / 2 - 3, c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const cx = size / 2, tickR1 = size / 2 - 1.5, tickR2 = size / 2 - 0.2;
  const marks = Array.from({ length: ticks }, (_, i) => {
    const a = (i / ticks) * 2 * Math.PI - Math.PI / 2;
    return { x1: cx + tickR1 * Math.cos(a), y1: cx + tickR1 * Math.sin(a), x2: cx + tickR2 * Math.cos(a), y2: cx + tickR2 * Math.sin(a), lit: i / ticks < ratio };
  });
  return { r, c, cx, ratio, dash: [c * ratio, c], offset: 0, marks };
}
