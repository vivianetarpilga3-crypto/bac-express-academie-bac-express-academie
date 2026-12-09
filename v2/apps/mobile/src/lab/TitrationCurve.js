// BAC EXPRESS — Laboratoire: strong acid titrated by a strong base at 25 °C.
// Poured volume by buttons or by dragging along the curve; pH from the exact charge balance
// (lab-engine/chemistry.mjs); equivalence point marked (pH 7).
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { titration, describeTitration } from '../../../../packages/lab-engine/chemistry.mjs';
import { makeViewport, toScreen, toWorld } from '../../../../packages/lab-engine/curve.mjs';
import { fmt, clamp } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, Choice, useDrag, useWidth } from './kit';

const CA = 0.1, VA = 20; // HCl 0.10 mol/L, 20.0 mL
const CBS = [[0.05, '0,05 mol/L'], [0.1, '0,10 mol/L'], [0.2, '0,20 mol/L']];

export default function TitrationCurve({ free = false }) {
  const { t } = useTheme();
  const [cb, setCb] = useState(0.1), [vb, setVb] = useState(10);
  const [width, onLayout] = useWidth();
  const height = Math.round(width * 0.7);
  const T = useMemo(() => titration({ Ca: CA, Va: VA, Cb: cb }), [cb]);
  const vMax = 2 * T.veq;
  const vp = makeViewport({ xMin: -vMax * 0.04, xMax: vMax * 1.02, yMin: -0.5, yMax: 14.5, width, height, padding: 4 });
  const drag = useDrag({ onMove: p => setVb(clamp(Math.round(toWorld(vp, p.x, p.y).x * 2) / 2, 0, vMax)) });
  const path = T.curve(vMax, 240).map((q, i) => { const s = toScreen(vp, q.v, q.pH); return (i ? 'L' : 'M') + s.px.toFixed(1) + ' ' + s.py.toFixed(1); }).join(' ');
  const pH = T.pH(vb), M = toScreen(vp, vb, pH), E = toScreen(vp, T.veq, 7), O = toScreen(vp, 0, 0);
  const ticks = [0, 7, 14].map(y => ({ y, p: toScreen(vp, 0, y) }));
  const lines = [
    `V = ${fmt(vb, 1)} mL : pH = ${fmt(pH, 2)}`,
    `Équivalence : V_E = C_A·V_A / C_B = ${fmt(CA, 2)} × ${fmt(VA, 1)} / ${fmt(cb, 2)} = ${fmt(T.veq, 1)} mL, pH = 7,00 à 25 °C.`,
    vb < T.veq ? 'Avant l’équivalence : ions oxonium en excès, solution acide.' : vb > T.veq ? 'Après l’équivalence : ions hydroxyde en excès, solution basique.' : 'À l’équivalence : solution neutre (ions spectateurs).',
  ];
  return <LabFrame free={free} eyebrow="Chimie · titrage" title="Titrage acide fort / base forte"
    hint={`Acide chlorhydrique ${fmt(CA, 2)} mol/L, ${fmt(VA, 1)} mL, dosé par la soude. Fais glisser le long de la courbe ou verse avec les boutons.`} readout={lines}>
    <Choice label="Concentration de la soude" value={cb} onChange={c => { setCb(c); setVb(Math.min(vb, 2 * CA * VA / c)); }} options={CBS} />
    <View onLayout={onLayout}>
      <Figure label={describeTitration(T, vb)} width={width} height={height} drag={drag}>
        <Svg width={width} height={height}>
          {ticks.map(({ y, p }) => <React.Fragment key={y}>
            <Line x1={0} x2={width} y1={p.py} y2={p.py} stroke={t.line} strokeWidth={1} />
            <SvgText x={O.px + 4} y={p.py - 3} fill={t.muted} fontSize={10}>{'pH ' + y}</SvgText>
          </React.Fragment>)}
          <Line x1={O.px} x2={O.px} y1={0} y2={height} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={E.px} x2={E.px} y1={0} y2={height} stroke={t.violet} strokeWidth={1.5} strokeDasharray="5 5" />
          <SvgText x={E.px + 4} y={height - 8} fill={t.violet} fontSize={11} fontWeight="bold">{'V_E = ' + fmt(T.veq, 1) + ' mL'}</SvgText>
          <Path d={path} stroke={t.ink} strokeWidth={3} fill="none" />
          <Circle cx={E.px} cy={E.py} r={6} fill={t.violet} />
          <Line x1={M.px} x2={M.px} y1={M.py} y2={O.py} stroke={t.indicator} strokeWidth={1.5} />
          <Circle cx={M.px} cy={M.py} r={20} fill={t.indicator} fillOpacity={0.18} />
          <Circle cx={M.px} cy={M.py} r={8} fill={t.indicator} stroke={t.bg} strokeWidth={2} />
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      <StepControl label="Volume de soude versé" unit=" mL" valueText={fmt(vb, 1)} onDec={() => setVb(Math.max(0, vb - 0.5))} onInc={() => setVb(Math.min(vMax, vb + 0.5))} decDisabled={vb <= 0} incDisabled={vb >= vMax} />
    </View>
  </LabFrame>;
}
