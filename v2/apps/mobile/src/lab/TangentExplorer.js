// BAC EXPRESS — Laboratoire: curve of a polynomial with a draggable point A.
// Modes: 'tangent' (tangent and slope f′(a)), 'derivative' (f and f′ side by side, the
// slope of f at a equals the ordinate of f′ at a), 'image' (reading f(a)).
// Every value comes from lab-engine (exact rationals), never from the drawing.
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { parsePoly, Poly } from '../../../../packages/math-engine/poly.mjs';
import { makeViewport, toScreen, toWorld, curvePath, tangentAt, tangentSegment, polyText, describeTangent, gridTicks, fitY } from '../../../../packages/lab-engine/curve.mjs';
import { snap, toFloat, fmtRat, R, rat, clamp } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, Choice, useDrag, useWidth } from './kit';

export const PRESETS = {
  tangent: [['x^2', 'x²', [-3, 3]], ['x^3-3x', 'x³ − 3x', [-2.5, 2.5]], ['-x^2+4x-1', '−x² + 4x − 1', [-1, 5]]],
  power: [['x^3', 'x³', [-2, 2]], ['7x^2', '7x²', [-2, 2]], ['x^4/4', 'x⁴/4', [-2, 2]]],
  sum: [['x^2+8x-6', 'x² + 8x − 6', [-9, 1]], ['x^3-3x+1', 'x³ − 3x + 1', [-2.5, 2.5]]],
  image: [['x^2-2x', 'x² − 2x', [-2, 4]], ['x^3-x', 'x³ − x', [-2, 2]]],
};
const STEP = rat(1n, 10n), BUTTON_STEP = rat(1n, 2n);

export default function TangentExplorer({ mode = 'tangent', preset, free = false }) {
  const { t } = useTheme();
  const list = PRESETS[preset || (mode === 'derivative' ? 'power' : mode)] || PRESETS.tangent;
  const [idx, setIdx] = useState(0);
  const [src, , range] = list[idx];
  const f = useMemo(() => parsePoly(src), [src]);
  const df = useMemo(() => Poly.derive(f), [f]);
  const start = ([lo, hi]) => rat(BigInt(Math.round(lo + 0.65 * (hi - lo))));
  const [a, setA] = useState(() => start(list[0][2]));
  const [width, onLayout] = useWidth();
  const height = Math.round(width * 0.72);

  const [xMin, xMax] = range;
  const vp = useMemo(() => {
    const yf = fitY(f, xMin, xMax), yd = mode === 'derivative' ? fitY(df, xMin, xMax) : yf;
    return makeViewport({ xMin, xMax, yMin: Math.min(yf.yMin, yd.yMin, -0.5), yMax: Math.max(yf.yMax, yd.yMax, 0.5), width, height, padding: 6 });
  }, [f, df, xMin, xMax, width, height, mode]);

  const aMin = snap(xMin, STEP), aMax = snap(xMax, STEP);
  const setClamped = r => setA(R.sign(R.sub(r, aMin)) < 0 ? aMin : R.sign(R.sub(r, aMax)) > 0 ? aMax : r);
  const drag = useDrag({ onMove: p => setClamped(snap(clamp(toWorld(vp, p.x, p.y).x, xMin, xMax), STEP)) });

  const tg = tangentAt(f, a);
  const A = toScreen(vp, tg.point.x, tg.point.y);
  const seg = tangentSegment(vp, tg);
  const O = toScreen(vp, 0, 0);
  const fname = mode === 'derivative' ? 'f′' : 'f';
  const dA = toScreen(vp, tg.point.x, toFloat(tg.slope));

  const readout = mode === 'image'
    ? [`f(${fmtRat(a)}) = ${fmtRat(tg.fa)}`, `f(x) = ${polyText(f)} : on remplace x par ${fmtRat(a)} (entre parenthèses si négatif).`]
    : mode === 'derivative'
      ? [tg.readout, `f(x) = ${polyText(f)} ; f′(x) = ${polyText(df)}. La pente de f en A est l’ordonnée du point de f′.`]
      : [tg.readout, `Tangente en A : ${tg.equation}`];
  const label = mode === 'image'
    ? `Courbe de f(x) = ${polyText(f)}. Point A d’abscisse ${fmtRat(a)}, image f(${fmtRat(a)}) = ${fmtRat(tg.fa)}.`
    : describeTangent(f, tg) + (mode === 'derivative' ? ` Courbe de f′(x) = ${polyText(df)} tracée en pointillés.` : '');

  return <LabFrame free={free} eyebrow={mode === 'image' ? 'Fonctions · image' : 'Dérivation'}
    title={mode === 'image' ? 'Lire une image' : mode === 'derivative' ? 'Courbe de f et de f′' : 'Tangente au doigt'}
    hint="Fais glisser le point A le long de la courbe, ou utilise les boutons." readout={readout}>
    <Choice label="Fonction étudiée" value={idx} onChange={i => { setIdx(i); setA(start(list[i][2])); }} options={list.map(([, txt], i) => [i, 'f(x) = ' + txt])} />
    <View onLayout={onLayout}>
      <Figure label={label} width={width} height={height} drag={drag}>
        <Svg width={width} height={height}>
          {gridTicks(vp.xMin, vp.xMax, 8).map(x => { const p = toScreen(vp, x, 0); return <Line key={'gx' + x} x1={p.px} x2={p.px} y1={0} y2={height} stroke={t.line} strokeWidth={x === 0 ? 0 : 1} />; })}
          {gridTicks(vp.yMin, vp.yMax, 6).map(y => { const p = toScreen(vp, 0, y); return <Line key={'gy' + y} x1={0} x2={width} y1={p.py} y2={p.py} stroke={t.line} strokeWidth={y === 0 ? 0 : 1} />; })}
          <Line x1={0} x2={width} y1={O.py} y2={O.py} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={O.px} x2={O.px} y1={0} y2={height} stroke={t.muted} strokeWidth={1.5} />
          {mode === 'derivative' ? <Path d={curvePath(df, vp)} stroke={t.muted} strokeWidth={2.5} strokeDasharray="6 5" fill="none" /> : null}
          <Path d={curvePath(f, vp)} stroke={t.ink} strokeWidth={3} fill="none" />
          {mode !== 'image' ? <Line {...seg} stroke={t.violet} strokeWidth={2.5} /> : null}
          {mode === 'image' ? <>
            <Line x1={A.px} x2={A.px} y1={O.py} y2={A.py} stroke={t.violet} strokeWidth={2} strokeDasharray="4 4" />
            <Line x1={O.px} x2={A.px} y1={A.py} y2={A.py} stroke={t.violet} strokeWidth={2} strokeDasharray="4 4" />
          </> : null}
          {mode === 'derivative' ? <>
            <Line x1={A.px} x2={dA.px} y1={A.py} y2={dA.py} stroke={t.violet} strokeWidth={1.5} strokeDasharray="3 4" />
            <Circle cx={dA.px} cy={dA.py} r={7} fill={t.violet} />
          </> : null}
          <Circle cx={A.px} cy={A.py} r={22} fill={t.indicator} fillOpacity={0.18} />
          <Circle cx={A.px} cy={A.py} r={9} fill={t.indicator} stroke={t.bg} strokeWidth={2} />
          <SvgText x={Math.min(A.px + 12, width - 24)} y={Math.max(A.py - 14, 14)} fill={t.ink} fontSize={14} fontWeight="bold">A</SvgText>
          <SvgText x={6} y={16} fill={t.muted} fontSize={12}>{fname === 'f′' ? 'f (trait plein) · f′ (pointillés)' : 'y = f(x)'}</SvgText>
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      <StepControl label="Abscisse a de A" valueText={fmtRat(a)}
        onDec={() => setClamped(R.sub(a, BUTTON_STEP))} onInc={() => setClamped(R.add(a, BUTTON_STEP))}
        decDisabled={R.sign(R.sub(a, aMin)) <= 0} incDisabled={R.sign(R.sub(a, aMax)) >= 0} />
    </View>
  </LabFrame>;
}
