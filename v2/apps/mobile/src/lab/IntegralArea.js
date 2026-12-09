// BAC EXPRESS — Laboratoire: signed area under a polynomial curve between two draggable
// bounds, with Riemann rectangles (left / right / midpoint). The exact integral comes from
// the primitive (lab-engine/integral.mjs); the sums are shown with their error.
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Path, Rect, Circle } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { parsePoly } from '../../../../packages/math-engine/poly.mjs';
import { makeViewport, toScreen, toWorld, curvePath, sampleCurve, fitY, polyText } from '../../../../packages/lab-engine/curve.mjs';
import { integral, riemann, riemannRects, primitive } from '../../../../packages/lab-engine/integral.mjs';
import { rat, R, snap, toFloat, fmtRat, fmt, cmp, clamp } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, Choice, useDrag, useWidth } from './kit';

const FUNCS = [['x^2', [-1, 3]], ['3x^2-4x+1', [-1, 2.5]], ['-x^2+4x', [-1, 5]], ['x^3-3x', [-2.5, 2.5]]];
const HALF = rat(1n, 2n), TENTH = rat(1n, 10n);
const METHODS = [['left', 'Gauche'], ['mid', 'Milieu'], ['right', 'Droite']];

export default function IntegralArea({ free = false }) {
  const { t } = useTheme();
  const [fi, setFi] = useState(0);
  const [src, [xMin, xMax]] = FUNCS[fi];
  const f = useMemo(() => parsePoly(src), [src]);
  const [a, setA] = useState(rat(0n)), [b, setB] = useState(rat(2n));
  const [n, setN] = useState(4), [method, setMethod] = useState('left');
  const [width, onLayout] = useWidth();
  const height = Math.round(width * 0.7);
  const vp = useMemo(() => { const y = fitY(f, xMin, xMax); return makeViewport({ xMin, xMax, yMin: Math.min(y.yMin, -0.5), yMax: Math.max(y.yMax, 0.5), width, height, padding: 4 }); }, [f, xMin, xMax, width, height]);
  const lo = snap(xMin, TENTH), hi = snap(xMax, TENTH);
  const fit = r => (cmp(r, lo) < 0 ? lo : cmp(r, hi) > 0 ? hi : r);
  // Bounds stay ordered (a ≤ b): a reversed integral is negative, which contradicts the
  // "aire sous la courbe" reading of this object (QA review, Phase II).
  const setLo = v => setA(cmp(v, b) > 0 ? b : v), setHi = v => setB(cmp(v, a) < 0 ? a : v);
  const which = React.useRef('b');
  const drag = useDrag({
    onStart: p => { const x = toWorld(vp, p.x, p.y).x; which.current = Math.abs(x - toFloat(a)) <= Math.abs(x - toFloat(b)) ? 'a' : 'b'; },
    onMove: p => { const v = fit(snap(clamp(toWorld(vp, p.x, p.y).x, xMin, xMax), TENTH)); (which.current === 'a' ? setLo : setHi)(v); },
  });

  const I = integral(f, a, b), A = toFloat(a), B = toFloat(b);
  const S = riemann(f, A, B, n, method), err = Math.abs(S - toFloat(I));
  const rects = A === B ? [] : riemannRects(f, A, B, n, method);
  const O = toScreen(vp, 0, 0);
  const area = (() => {
    if (A === B) return '';
    const pts = sampleCurve(f, Math.min(A, B), Math.max(A, B), 80).map(p => toScreen(vp, p.x, p.y));
    const s = toScreen(vp, Math.min(A, B), 0), e = toScreen(vp, Math.max(A, B), 0);
    return `M${s.px} ${s.py} ` + pts.map(p => `L${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ') + ` L${e.px} ${e.py} Z`;
  })();
  const mName = { left: 'à gauche', mid: 'au milieu', right: 'à droite' }[method];
  const lines = [
    `∫ de ${fmtRat(a)} à ${fmtRat(b)} de f(x) dx = ${fmtRat(I)} (≈ ${fmt(toFloat(I), 4)})`,
    `Primitive : F(x) = ${polyText(primitive(f))} ; intégrale = F(${fmtRat(b)}) − F(${fmtRat(a)}).`,
    `Somme de Riemann ${mName}, ${n} rectangle${n > 1 ? 's' : ''} : ${fmt(S, 4)} ; écart ${fmt(err, 4)}.`,
  ];
  return <LabFrame free={free} eyebrow="Intégration" title="Aire sous la courbe"
    hint="Fais glisser les bornes a et b (la plus proche du doigt bouge). Double les rectangles : l’écart diminue." readout={lines}>
    <Choice label="Fonction" value={fi} onChange={i => { setFi(i); setA(rat(0n)); setB(rat(2n)); }} options={FUNCS.map(([s], i) => [i, polyText(parsePoly(s))])} />
    <View onLayout={onLayout}>
      <Figure label={`f(x) = ${polyText(f)}. ${lines.join(' ')} Une aire sous l’axe des abscisses compte négativement.`} width={width} height={height} drag={drag}>
        <Svg width={width} height={height}>
          <Line x1={0} x2={width} y1={O.py} y2={O.py} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={O.px} x2={O.px} y1={0} y2={height} stroke={t.muted} strokeWidth={1.5} />
          {area ? <Path d={area} fill={t.violetFill} fillOpacity={0.28} /> : null}
          {rects.map((r, i) => { const p = toScreen(vp, r.x, r.height), q = toScreen(vp, r.x + r.width, 0);
            const x = Math.min(p.px, q.px), w = Math.abs(q.px - p.px), y = Math.min(p.py, O.py), h = Math.abs(O.py - p.py);
            return <Rect key={i} x={x} y={y} width={w} height={h} fill="none" stroke={t.indicator} strokeWidth={1.5} />; })}
          <Path d={curvePath(f, vp)} stroke={t.ink} strokeWidth={3} fill="none" />
          {[['a', A], ['b', B]].map(([nm, x]) => { const p = toScreen(vp, x, 0); return <React.Fragment key={nm}>
            <Line x1={p.px} x2={p.px} y1={0} y2={height} stroke={t.violet} strokeWidth={2} />
            <Circle cx={p.px} cy={O.py} r={20} fill={t.violet} fillOpacity={0.18} />
            <Circle cx={p.px} cy={O.py} r={8} fill={t.violet} />
            <SvgText x={p.px + 6} y={14} fill={t.violet} fontSize={13} fontWeight="bold">{nm}</SvgText>
          </React.Fragment>; })}
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      <StepControl label="Borne a" valueText={fmtRat(a)} onDec={() => setLo(fit(R.sub(a, HALF)))} onInc={() => setLo(fit(R.add(a, HALF)))} decDisabled={cmp(a, lo) <= 0} incDisabled={cmp(a, b) >= 0} />
      <StepControl label="Borne b" valueText={fmtRat(b)} onDec={() => setHi(fit(R.sub(b, HALF)))} onInc={() => setHi(fit(R.add(b, HALF)))} decDisabled={cmp(b, a) <= 0} incDisabled={cmp(b, hi) >= 0} />
      <StepControl label="Rectangles" valueText={String(n)} onDec={() => setN(Math.max(1, n / 2))} onInc={() => setN(Math.min(128, n * 2))} decDisabled={n <= 1} incDisabled={n >= 128} />
      <Choice label="Méthode des rectangles" value={method} onChange={setMethod} options={METHODS} />
    </View>
  </LabFrame>;
}
