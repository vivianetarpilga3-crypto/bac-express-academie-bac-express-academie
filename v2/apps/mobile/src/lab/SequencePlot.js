// BAC EXPRESS — Laboratoire: arithmetic / geometric sequence. u₀ and r (or q) set by buttons,
// threshold S set by buttons or by dragging the horizontal line. Exact terms and threshold
// search come from lab-engine/sequences.mjs.
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { terms, threshold, sum } from '../../../../packages/lab-engine/sequences.mjs';
import { makeViewport, toScreen, toWorld } from '../../../../packages/lab-engine/curve.mjs';
import { rat, R, toFloat, fmtRat, fmt, cmp } from '../../../../packages/lab-engine/num.mjs';

/** Exact value, followed by a decimal approximation when it is a fraction. */
const show = r => { const s = fmtRat(r); return s.includes('/') ? `${s} ≈ ${fmt(toFloat(r), 3)}` : s; };
import { SvgText, LabFrame, Figure, StepControl, useDrag, useWidth } from './kit';

const SHOWN = 12;
const TENTH = rat(1n, 10n);
const DEFAULTS = { arith: { u0: rat(6n), k: rat(4n), S: 100 }, geo: { u0: rat(3n), k: rat(3n, 2n), S: 100 } };

export default function SequencePlot({ kind = 'arith', free = false }) {
  const { t } = useTheme();
  const d = DEFAULTS[kind] || DEFAULTS.arith;
  const [u0, setU0] = useState(d.u0), [k, setK] = useState(d.k), [S, setS] = useState(d.S);
  const [width, onLayout] = useWidth();
  const height = Math.round(width * 0.62);
  const kStep = kind === 'arith' ? rat(1n) : TENTH;
  const kMin = kind === 'arith' ? rat(-5n) : rat(-2n), kMax = kind === 'arith' ? rat(10n) : rat(2n);

  const us = useMemo(() => terms(kind, u0, k, SHOWN), [kind, u0, k]);
  const th = useMemo(() => threshold(kind, u0, k, S, { maxN: 1000 }), [kind, u0, k, S]);
  const vals = us.map(toFloat);
  const yLo = Math.min(0, S, ...vals), yHi = Math.max(0, S, ...vals);
  const pad = (yHi - yLo) * 0.08 || 1;
  const vp = makeViewport({ xMin: -0.7, xMax: SHOWN - 0.3, yMin: yLo - pad, yMax: yHi + pad, width, height, padding: 4 });
  const drag = useDrag({ onMove: p => setS(Math.round(toWorld(vp, p.x, p.y).y)) });
  const Sy = toScreen(vp, 0, S).py, O = toScreen(vp, 0, 0);
  const name = kind === 'arith' ? 'r' : 'q';
  const Ssum = sum(kind, u0, k, SHOWN - 1);
  const thText = th.n === null ? `Seuil ${S} : ${th.detail}` : `Premier rang n tel que uₙ ≥ ${S} : n = ${th.n} (u${th.n} = ${show(th.value)}${th.n >= SHOWN ? ', au-delà du graphique' : ''}).`;
  const list = us.slice(0, 6).map((v, i) => `u${i} = ${show(v)}`).join(' ; ');
  const label = `Suite ${kind === 'arith' ? 'arithmétique' : 'géométrique'}, u0 = ${fmtRat(u0)}, ${name} = ${fmtRat(k)}. ${list}. Ligne de seuil à ${S}. ${thText}`;

  return <LabFrame free={free} eyebrow="Suites" title={kind === 'arith' ? 'Suite arithmétique' : 'Suite géométrique'}
    hint="Règle u₀ et la raison. Fais glisser la ligne de seuil verticalement ou utilise les boutons."
    readout={[kind === 'arith' ? `uₙ = ${fmtRat(u0)} + ${fmtRat(k)} × n` : `uₙ = ${fmtRat(u0)} × ${fmtRat(k)}ⁿ`, list + ' …', thText, `u₀ + … + u${SHOWN - 1} = ${show(Ssum)}`]}>
    <View onLayout={onLayout}>
      <Figure label={label} width={width} height={height} drag={drag}>
        <Svg width={width} height={height}>
          <Line x1={0} x2={width} y1={O.py} y2={O.py} stroke={t.muted} strokeWidth={1.5} />
          <Line x1={0} x2={width} y1={Sy} y2={Sy} stroke={t.violet} strokeWidth={2} strokeDasharray="8 5" />
          <SvgText x={width - 6} y={Sy - 6} fill={t.violet} fontSize={12} textAnchor="end" fontWeight="bold">{'S = ' + S}</SvgText>
          {us.map((v, i) => {
            const p = toScreen(vp, i, toFloat(v)), base = toScreen(vp, i, 0), reached = cmp(v, rat(BigInt(S))) >= 0;
            return <React.Fragment key={i}>
              <Line x1={p.px} x2={p.px} y1={base.py} y2={p.py} stroke={t.line} strokeWidth={2} />
              <Circle cx={p.px} cy={p.py} r={th.n === i ? 9 : 6} fill={reached ? t.indicator : t.muted} stroke={th.n === i ? t.ink : 'none'} strokeWidth={2} />
              <SvgText x={p.px} y={height - 6} fill={t.muted} fontSize={10} textAnchor="middle">{i}</SvgText>
            </React.Fragment>;
          })}
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      <StepControl label="Premier terme u₀" valueText={fmtRat(u0)} onDec={() => setU0(R.sub(u0, rat(1n)))} onInc={() => setU0(R.add(u0, rat(1n)))}
        decDisabled={cmp(u0, rat(-10n)) <= 0} incDisabled={cmp(u0, rat(20n)) >= 0} />
      <StepControl label={kind === 'arith' ? 'Raison r' : 'Raison q'} valueText={fmtRat(k)} onDec={() => setK(R.sub(k, kStep))} onInc={() => setK(R.add(k, kStep))}
        decDisabled={cmp(k, kMin) <= 0} incDisabled={cmp(k, kMax) >= 0} />
      <StepControl label="Seuil S" valueText={String(S).replace('-', '−')} onDec={() => setS(S - 5)} onInc={() => setS(S + 5)} decDisabled={S <= -500} incDisabled={S >= 5000} />
    </View>
  </LabFrame>;
}
