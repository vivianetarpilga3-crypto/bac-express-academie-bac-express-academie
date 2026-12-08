// BAC EXPRESS — Laboratoire: sign table of a product of affine factors and variation table of
// a polynomial of degree ≤ 3, both computed exactly by lab-engine/tables.mjs and redrawn
// live while the student changes a coefficient.
import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { signTable, variationTable, describeSigns, describeVariation } from '../../../../packages/lab-engine/tables.mjs';
import { polyText } from '../../../../packages/lab-engine/curve.mjs';
import { parsePoly } from '../../../../packages/math-engine/poly.mjs';
import { SvgText, LabFrame, Figure, StepControl, Choice, useWidth } from './kit';

// Sign presets: factor slopes a are fixed, the constants b are adjustable integers.
const SIGN_PRESETS = [
  { name: 'Un facteur', a: [1], b: [4] },
  { name: 'Deux facteurs', a: [1, -2], b: [4, 6] },
  { name: 'Trois facteurs', a: [2, 1, -1], b: [-1, 3, 2] },
];
// Variation families with one integer parameter k (degree ≤ 3).
const VAR_FAMILIES = [
  { name: 'x³ + kx', make: k => `x^3${k < 0 ? '-' : '+'}${Math.abs(k)}x`, k: -3, min: -9, max: 3 },
  { name: '−x² + kx − 1', make: k => `-x^2${k < 0 ? '-' : '+'}${Math.abs(k)}x-1`, k: 4, min: -6, max: 6 },
  { name: '2x³ + 3x² + kx', make: k => `2x^3+3x^2${k < 0 ? '-' : '+'}${Math.abs(k)}x`, k: -12, min: -15, max: 3 },
];

export function SignTableView({ tab, width, t }) {
  const labelW = 86, rowH = 38, height = rowH * (tab.rows.length + 1);
  // Columns are evenly spaced: a table is not an axis.
  const cols = tab.points.length + 1, pos = i => labelW + (width - labelW) * i / cols;
  const bounds = ['−∞', ...tab.points.map(p => p.text), '+∞'];
  return <Svg width={width} height={height}>
    {[...Array(tab.rows.length + 2).keys()].map(i => <Line key={'h' + i} x1={0} x2={width} y1={i * rowH} y2={i * rowH} stroke={t.line} strokeWidth={i === 1 ? 2 : 1} />)}
    <Line x1={labelW} x2={labelW} y1={0} y2={height} stroke={t.line} strokeWidth={2} />
    <SvgText x={8} y={rowH / 2 + 5} fill={t.ink} fontSize={14} fontWeight="bold">x</SvgText>
    {bounds.map((b, i) => { const x = i === 0 ? labelW + 16 : i === bounds.length - 1 ? width - 16 : pos(i); return <SvgText key={'b' + i} x={x} y={rowH / 2 + 5} fill={t.ink} fontSize={13} textAnchor="middle">{b}</SvgText>; })}
    {tab.rows.map((r, j) => { const y0 = (j + 1) * rowH, yc = y0 + rowH / 2 + 5; return <React.Fragment key={'r' + j}>
      {r.total ? <Rect x={0} y={y0} width={width} height={rowH} fill={t.sub} /> : null}
      <SvgText x={8} y={yc} fill={r.total ? t.ink : t.muted} fontSize={12} fontWeight={r.total ? 'bold' : 'normal'}>{r.label}</SvgText>
      {r.intervals.map((s, i) => <SvgText key={'s' + i} x={(pos(i) + pos(i + 1)) / 2} y={yc} fill={s === '+' ? t.ink : t.violet} fontSize={17} fontWeight="bold" textAnchor="middle">{s}</SvgText>)}
      {tab.points.map((_, i) => <React.Fragment key={'p' + i}>
        <Line x1={pos(i + 1)} x2={pos(i + 1)} y1={y0} y2={y0 + rowH} stroke={t.muted} strokeWidth={1} />
        {r.at[i] === '0' ? <><Rect x={pos(i + 1) - 8} y={yc - 14} width={16} height={18} fill={r.total ? t.sub : t.bg} /><SvgText x={pos(i + 1)} y={yc} fill={t.ink} fontSize={14} fontWeight="bold" textAnchor="middle">0</SvgText></> : null}
      </React.Fragment>)}
    </React.Fragment>; })}
  </Svg>;
}

export function VariationTableView({ tab, width, t }) {
  const labelW = 64, rowH = 36, varH = 84, height = rowH * 2 + varH;
  const nodes = tab.points.length, cols = nodes + 1, inner = width - labelW;
  const pos = i => labelW + inner * i / cols;
  const xs = [labelW + 22, ...tab.points.map((_, i) => pos(i + 1)), width - 22];
  const level = (i) => {
    if (i === 0) return tab.arrows[0] === 'up' ? 'low' : tab.arrows[0] === 'down' ? 'high' : 'mid';
    if (i === nodes + 1) return tab.arrows[nodes] === 'up' ? 'high' : tab.arrows[nodes] === 'down' ? 'low' : 'mid';
    const e = tab.points[i - 1].extremum; return e === 'max' ? 'high' : e === 'min' ? 'low' : 'mid';
  };
  const yOf = l => 2 * rowH + (l === 'high' ? 18 : l === 'low' ? varH - 10 : varH / 2 + 5);
  const values = [tab.limits.left, ...tab.points.map(p => p.yText), tab.limits.right];
  const bounds = ['−∞', ...tab.points.map(p => p.xText), '+∞'];
  return <Svg width={width} height={height}>
    {[0, rowH, 2 * rowH, height].map((y, i) => <Line key={'h' + i} x1={0} x2={width} y1={y} y2={y} stroke={t.line} strokeWidth={i === 1 ? 2 : 1} />)}
    <Line x1={labelW} x2={labelW} y1={0} y2={height} stroke={t.line} strokeWidth={2} />
    <SvgText x={8} y={rowH / 2 + 5} fill={t.ink} fontSize={14} fontWeight="bold">x</SvgText>
    <SvgText x={8} y={rowH * 1.5 + 5} fill={t.muted} fontSize={13}>f′(x)</SvgText>
    <SvgText x={8} y={2 * rowH + varH / 2 + 5} fill={t.ink} fontSize={13} fontWeight="bold">f(x)</SvgText>
    {bounds.map((b, i) => <SvgText key={'b' + i} x={xs[i]} y={rowH / 2 + 5} fill={t.ink} fontSize={12} textAnchor="middle">{b}</SvgText>)}
    {tab.derivativeSigns.map((s, i) => <SvgText key={'d' + i} x={(pos(i) + pos(i + 1)) / 2} y={rowH * 1.5 + 6} fill={s === '+' ? t.ink : t.violet} fontSize={17} fontWeight="bold" textAnchor="middle">{s}</SvgText>)}
    {tab.points.map((_, i) => <React.Fragment key={'z' + i}>
      <Line x1={pos(i + 1)} x2={pos(i + 1)} y1={rowH} y2={2 * rowH} stroke={t.muted} strokeWidth={1} />
      <Rect x={pos(i + 1) - 8} y={rowH * 1.5 - 9} width={16} height={18} fill={t.bg} />
      <SvgText x={pos(i + 1)} y={rowH * 1.5 + 5} fill={t.ink} fontSize={14} fontWeight="bold" textAnchor="middle">0</SvgText>
    </React.Fragment>)}
    {values.map((v, i) => <SvgText key={'v' + i} x={xs[i]} y={yOf(level(i))} fill={t.ink} fontSize={12} fontWeight="bold" textAnchor="middle">{v}</SvgText>)}
    {tab.arrows.map((a, i) => {
      const y1 = yOf(level(i)) + (level(i) === 'high' ? 6 : level(i) === 'low' ? -18 : -6);
      const y2 = yOf(level(i + 1)) + (level(i + 1) === 'high' ? 6 : level(i + 1) === 'low' ? -18 : -6);
      const x1 = xs[i] + 22, x2 = xs[i + 1] - 22, ang = Math.atan2(y2 - y1, x2 - x1), h = 8;
      return <React.Fragment key={'a' + i}>
        <Line x1={x1} x2={x2} y1={y1} y2={y2} stroke={t.indicator} strokeWidth={2.5} />
        <Line x1={x2} y1={y2} x2={x2 - h * Math.cos(ang - 0.5)} y2={y2 - h * Math.sin(ang - 0.5)} stroke={t.indicator} strokeWidth={2.5} />
        <Line x1={x2} y1={y2} x2={x2 - h * Math.cos(ang + 0.5)} y2={y2 - h * Math.sin(ang + 0.5)} stroke={t.indicator} strokeWidth={2.5} />
      </React.Fragment>;
    })}
  </Svg>;
}

const affineText = (a, b) => polyText(parsePoly(`${a}x${b < 0 ? '-' : '+'}${Math.abs(b)}`));

export default function SignVariationTable({ mode = 'sign', free = false }) {
  const { t } = useTheme();
  const [width, onLayout] = useWidth();
  const [presetIdx, setPresetIdx] = useState(1);
  const [bs, setBs] = useState(null);
  const [famIdx, setFamIdx] = useState(0);
  const [k, setK] = useState(null);

  if (mode === 'sign') {
    const preset = SIGN_PRESETS[presetIdx], b = bs || preset.b;
    const tab = signTable(preset.a.map((a, i) => ({ a, b: b[i], label: affineText(a, b[i]) })));
    const desc = describeSigns(tab);
    return <LabFrame free={free} eyebrow="Fonctions · signe" title="Tableau de signes"
      hint="Change les constantes des facteurs : les zéros et les signes se recalculent exactement."
      readout={[`Produit : ${tab.rows.slice(0, -1).map(r => '(' + r.label + ')').join('')}`, desc]}>
      <Choice label="Nombre de facteurs" value={presetIdx} onChange={i => { setPresetIdx(i); setBs(null); }} options={SIGN_PRESETS.map((p, i) => [i, p.name])} />
      <View onLayout={onLayout}><Figure label={'Tableau de signes. ' + desc} width={width} height={38 * (tab.rows.length + 1)}><SignTableView tab={tab} width={width} t={t} /></Figure></View>
      <View style={{ gap: SPACE.s }}>
        {preset.a.map((a, i) => <StepControl key={i} label={`Facteur ${i + 1} : ${affineText(a, b[i])}`} valueText={'constante ' + String(b[i]).replace('-', '−')}
          onDec={() => setBs(b.map((v, j) => (j === i ? v - 1 : v)))} onInc={() => setBs(b.map((v, j) => (j === i ? v + 1 : v)))}
          decDisabled={b[i] <= -9} incDisabled={b[i] >= 9} />)}
      </View>
    </LabFrame>;
  }

  const fam = VAR_FAMILIES[famIdx], kk = k ?? fam.k, src = fam.make(kk), f = parsePoly(src);
  const tab = variationTable(f), desc = describeVariation(tab);
  return <LabFrame free={free} eyebrow="Fonctions · variations" title="Tableau de variations"
    hint="Le signe de f′ donne le sens de variation. Change k et observe les extremums (valeurs exactes)."
    readout={[`f(x) = ${polyText(f)} ; f′(x) = ${polyText(tab.derivative)}`, desc]}>
    <Choice label="Famille de fonctions" value={famIdx} onChange={i => { setFamIdx(i); setK(null); }} options={VAR_FAMILIES.map((p, i) => [i, p.name])} />
    <View onLayout={onLayout}><Figure label={'Tableau de variations de f(x) = ' + polyText(f) + '. ' + desc} width={width} height={36 * 2 + 84}><VariationTableView tab={tab} width={width} t={t} /></Figure></View>
    <StepControl label="Paramètre k" valueText={String(kk).replace('-', '−')} onDec={() => setK(kk - 1)} onInc={() => setK(kk + 1)} decDisabled={kk <= fam.min} incDisabled={kk >= fam.max} />
  </LabFrame>;
}
