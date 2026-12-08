// BAC EXPRESS — Laboratoire: two vectors u⃗ and v⃗ from the origin, tips draggable on the
// integer grid (or set by buttons). Sum u⃗ + v⃗ (parallelogram rule) and norms in an
// orthonormal frame, from lab-engine/kinematics.mjs.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { vec, describeVectors } from '../../../../packages/lab-engine/kinematics.mjs';
import { makeViewport, toScreen, toWorld } from '../../../../packages/lab-engine/curve.mjs';
import { fmt, clamp } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, Arrow, useDrag, useWidth } from './kit';

const LIM = 7, MAXC = 3; // view half-width; components ≤ 3 so the sum always stays visible
const sqrtText = u => { const n2 = u.x * u.x + u.y * u.y, r = Math.sqrt(n2); return Number.isInteger(r) ? String(r) : `√${n2} ≈ ${fmt(r)}`; };

export default function VectorPlayground({ free = false }) {
  const { t } = useTheme();
  const [u, setU] = useState({ x: 3, y: 1 }), [v, setV] = useState({ x: 1, y: 3 });
  const [width, onLayout] = useWidth();
  const height = width;
  const yr = LIM * height / width;
  const vp = makeViewport({ xMin: -LIM, xMax: LIM, yMin: -yr, yMax: yr, width, height });
  const which = useRef('u');
  const drag = useDrag({
    onStart: p => { const w = toWorld(vp, p.x, p.y); which.current = Math.hypot(w.x - u.x, w.y - u.y) <= Math.hypot(w.x - v.x, w.y - v.y) ? 'u' : 'v'; },
    onMove: p => { const w = toWorld(vp, p.x, p.y), q = { x: clamp(Math.round(w.x), -MAXC, MAXC), y: clamp(Math.round(w.y), -MAXC, MAXC) }; (which.current === 'u' ? setU : setV)(q); },
  });
  const s = vec.add(u, v);
  const O = toScreen(vp, 0, 0), U = toScreen(vp, u.x, u.y), V = toScreen(vp, v.x, v.y), Sm = toScreen(vp, s.x, s.y);
  const grid = [];
  for (let x = -LIM; x <= LIM; x++) { const p = toScreen(vp, x, 0); grid.push(<Line key={'x' + x} x1={p.px} x2={p.px} y1={0} y2={height} stroke={t.line} strokeWidth={x === 0 ? 0 : 1} />); }
  for (let y = -Math.floor(yr); y <= Math.floor(yr); y++) { const p = toScreen(vp, 0, y); grid.push(<Line key={'y' + y} x1={0} x2={width} y1={p.py} y2={p.py} stroke={t.line} strokeWidth={y === 0 ? 0 : 1} />); }
  const comp = (lbl, val, set, key, max) => <StepControl key={lbl} label={lbl} valueText={fmt(val[key])}
    onDec={() => set({ ...val, [key]: val[key] - 1 })} onInc={() => set({ ...val, [key]: val[key] + 1 })} decDisabled={val[key] <= -max} incDisabled={val[key] >= max} />;
  const lines = [
    `u + v = (${fmt(u.x)} + ${fmt(v.x)} ; ${fmt(u.y)} + ${fmt(v.y)}) = (${fmt(s.x)} ; ${fmt(s.y)})`,
    `‖u‖ = ${sqrtText(u)} ; ‖v‖ = ${sqrtText(v)} ; ‖u + v‖ = ${sqrtText(s)}`,
    `‖u + v‖ ≤ ‖u‖ + ‖v‖ (égalité seulement si u et v sont de même sens). Produit scalaire u·v = ${fmt(vec.dot(u, v))}.`,
  ];
  return <LabFrame free={free} eyebrow="Vecteurs" title="Somme de deux vecteurs"
    hint="Fais glisser l’extrémité du vecteur u ou du vecteur v (repère orthonormé, coordonnées entières de −3 à 3)." readout={lines}>
    <View onLayout={onLayout}>
      <Figure label={describeVectors(u, v)} width={width} height={height} drag={drag}>
        <Svg width={width} height={height}>
          {grid}
          <Line x1={0} x2={width} y1={O.py} y2={O.py} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={O.px} x2={O.px} y1={0} y2={height} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={U.px} y1={U.py} x2={Sm.px} y2={Sm.py} stroke={t.muted} strokeWidth={1.5} strokeDasharray="5 5" />
          <Line x1={V.px} y1={V.py} x2={Sm.px} y2={Sm.py} stroke={t.muted} strokeWidth={1.5} strokeDasharray="5 5" />
          <Arrow x1={O.px} y1={O.py} x2={Sm.px} y2={Sm.py} color={t.ink} width={3} />
          <Arrow x1={O.px} y1={O.py} x2={U.px} y2={U.py} color={t.indicator} />
          <Arrow x1={O.px} y1={O.py} x2={V.px} y2={V.py} color={t.violet} />
          {[[U, t.indicator, 'u'], [V, t.violet, 'v']].map(([P, c, n]) => <React.Fragment key={n}>
            <Circle cx={P.px} cy={P.py} r={20} fill={c} fillOpacity={0.16} />
            <SvgText x={P.px + 8} y={P.py - 8} fill={c} fontSize={14} fontWeight="bold">{n}</SvgText>
          </React.Fragment>)}
          <SvgText x={Sm.px + 8} y={Sm.py + 16} fill={t.ink} fontSize={13} fontWeight="bold">u + v</SvgText>
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      {comp('Vecteur u : abscisse', u, setU, 'x', MAXC)}{comp('Vecteur u : ordonnée', u, setU, 'y', MAXC)}
      {comp('Vecteur v : abscisse', v, setV, 'x', MAXC)}{comp('Vecteur v : ordonnée', v, setV, 'y', MAXC)}
    </View>
  </LabFrame>;
}
