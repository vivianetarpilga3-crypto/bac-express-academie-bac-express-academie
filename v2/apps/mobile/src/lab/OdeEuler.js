// BAC EXPRESS — Laboratoire: y′ = a·y + b with y(0) = y₀. Exact solution
// y(t) = (y₀ + b/a)e^{at} − b/a against Euler's method; halving the step halves the error.
import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { exactSolution, euler, equilibrium, describeOde } from '../../../../packages/lab-engine/ode.mjs';
import { makeViewport, toScreen } from '../../../../packages/lab-engine/curve.mjs';
import { fmt } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, Choice, useWidth } from './kit';

const T_END = 3;
const STEPS = [[0.5, 'h = 0,5'], [0.25, 'h = 0,25'], [0.1, 'h = 0,1']];

export default function OdeEuler({ free = false }) {
  const { t } = useTheme();
  const [a, setA] = useState(-1), [b, setB] = useState(2), [y0, setY0] = useState(0), [h, setH] = useState(0.5);
  const [width, onLayout] = useWidth();
  const height = Math.round(width * 0.65);
  const y = exactSolution(a, b, y0), pts = euler(a, b, y0, T_END, h);
  const samples = Array.from({ length: 121 }, (_, i) => ({ t: T_END * i / 120, y: y(T_END * i / 120) }));
  const ys = [...samples.map(p => p.y), ...pts.map(p => p.y), 0];
  const lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.1 || 1;
  const vp = makeViewport({ xMin: -0.1, xMax: T_END + 0.1, yMin: lo - pad, yMax: hi + pad, width, height, padding: 4 });
  const toPath = list => list.map((p, i) => { const s = toScreen(vp, p.t, p.y); return (i ? 'L' : 'M') + s.px.toFixed(1) + ' ' + s.py.toFixed(1); }).join(' ');
  const eq = equilibrium(a, b), O = toScreen(vp, 0, 0);
  const err = Math.abs(pts[pts.length - 1].y - y(T_END));
  const err2 = Math.abs(euler(a, b, y0, T_END, h / 2).at(-1).y - y(T_END));
  const lines = [
    a === 0 ? `y(t) = y₀ + bt = ${fmt(y0)} + ${fmt(b)}t` : `y(t) = (y₀ + b/a)e^(at) − b/a = ${fmt(y0 + b / a, 3)}·e^(${fmt(a)}t) ${-b / a < 0 ? '−' : '+'} ${fmt(Math.abs(b / a), 3)}`,
    `En t = ${T_END} : exact ${fmt(y(T_END), 4)} ; Euler ${fmt(pts[pts.length - 1].y, 4)} ; erreur ${fmt(err, 4)} (avec h/2 : ${fmt(err2, 4)})`,
    'Euler : yₖ₊₁ = yₖ + h·(a·yₖ + b), approximation par la tangente à chaque pas.',
  ];
  return <LabFrame free={free} eyebrow="Équations différentielles" title="y′ = ay + b et méthode d’Euler" hint="Règle a, b, y₀ et le pas h." readout={lines}>
    <View onLayout={onLayout}>
      <Figure label={describeOde(a, b, y0, T_END, h)} width={width} height={height}>
        <Svg width={width} height={height}>
          <Line x1={0} x2={width} y1={O.py} y2={O.py} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={O.px} x2={O.px} y1={0} y2={height} stroke={t.muted} strokeWidth={1.5} />
          {eq !== null ? (() => { const e = toScreen(vp, 0, eq); return <><Line x1={0} x2={width} y1={e.py} y2={e.py} stroke={t.violet} strokeWidth={1.5} strokeDasharray="5 5" />
            <SvgText x={width - 6} y={e.py - 5} fill={t.violet} fontSize={11} textAnchor="end">{'y = ' + fmt(eq)}</SvgText></>; })() : null}
          <Path d={toPath(samples)} stroke={t.ink} strokeWidth={3} fill="none" />
          <Path d={toPath(pts)} stroke={t.indicator} strokeWidth={2} fill="none" />
          {pts.map((p, i) => { const s = toScreen(vp, p.t, p.y); return <Circle key={i} cx={s.px} cy={s.py} r={3.5} fill={t.indicator} />; })}
          <SvgText x={6} y={14} fill={t.muted} fontSize={11}>trait plein : exact · points : Euler</SvgText>
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      <StepControl label="a" valueText={fmt(a)} onDec={() => setA(a - 0.5)} onInc={() => setA(a + 0.5)} decDisabled={a <= -2} incDisabled={a >= 0.5} />
      <StepControl label="b" valueText={fmt(b)} onDec={() => setB(b - 1)} onInc={() => setB(b + 1)} decDisabled={b <= -4} incDisabled={b >= 4} />
      <StepControl label="y₀" valueText={fmt(y0)} onDec={() => setY0(y0 - 1)} onInc={() => setY0(y0 + 1)} decDisabled={y0 <= -4} incDisabled={y0 >= 4} />
      <Choice label="Pas de la méthode d’Euler" value={h} onChange={setH} options={STEPS} />
    </View>
  </LabFrame>;
}
