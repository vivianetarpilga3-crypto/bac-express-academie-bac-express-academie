// BAC EXPRESS — Laboratoire: editable two-level weighted tree (A / Ā then B / B̄).
// Probabilities move by steps of 0.05, exactly (rationals); complementary branches are
// recomputed so each node always sums to 1. P(B) (total probability) and P_B(A) (Bayes)
// come from lab-engine/probability.mjs.
import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { simpleTree, pathProbability, totalProbability, inverseConditional, stepProbability, describeTree } from '../../../../packages/lab-engine/probability.mjs';
import { rat, R, fmtRat, toFloat, fmt } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, useWidth } from './kit';

const ONE = rat(1n), ZERO = rat(0n);
const isEdge = (p, v) => R.eq(p, v);

export default function ProbabilityTree({ free = false }) {
  const { t } = useTheme();
  const [pA, setPA] = useState(rat(3n, 10n)), [pBA, setPBA] = useState(rat(4n, 5n)), [pBnA, setPBnA] = useState(rat(1n, 10n));
  const [width, onLayout] = useWidth();
  const height = 230;
  const tree = simpleTree(pA, pBA, pBnA);
  const pB = totalProbability(tree, 'B');
  const post = R.sign(pB) ? inverseConditional(tree, 'A', 'B') : null;
  const root = { x: 16, y: height / 2 }, l1x = width * 0.4, l2x = width * 0.74;
  const nodes = [
    { name: 'A', p: pA, y: height * 0.27, kids: [['B', pBA, height * 0.1], ['B̄', R.sub(ONE, pBA), height * 0.42]] },
    { name: 'Ā', p: R.sub(ONE, pA), y: height * 0.73, kids: [['B', pBnA, height * 0.58], ['B̄', R.sub(ONE, pBnA), height * 0.9]] },
  ];
  const branchLabel = (x1, y1, x2, y2, txt, strong) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 4;
    return <>
      <Rect x={mx - 19} y={my - 13} width={38} height={18} rx={4} fill={t.card} />
      <SvgText x={mx} y={my} fill={strong ? t.ink : t.muted} fontSize={12} fontWeight="bold" textAnchor="middle">{txt}</SvgText>
    </>;
  };
  const lines = [
    `P(B) = P(A)·P_A(B) + P(Ā)·P_Ā(B) = ${fmtRat(pA)} × ${fmtRat(pBA)} + ${fmtRat(R.sub(ONE, pA))} × ${fmtRat(pBnA)} = ${fmtRat(pB)}`,
    post === null ? 'P_B(A) n’est pas définie : P(B) = 0.' : `P_B(A) = P(A ∩ B) / P(B) = ${fmtRat(pathProbability(tree, 'A', 'B'))} / ${fmtRat(pB)} = ${fmtRat(post)} (≈ ${fmt(toFloat(post), 3)})`,
    'Chaque nœud : la somme des branches vaut 1 (vérifiée exactement).',
  ];
  return <LabFrame free={free} eyebrow="Probabilités" title="Arbre pondéré"
    hint="Règle les probabilités par pas de 0,05 : les branches complémentaires suivent." readout={lines}>
    <View onLayout={onLayout}>
      <Figure label={describeTree(tree) + ' ' + nodes.map(n => n.kids.map(([k]) => `P(${n.name} ∩ ${k}) = ${fmtRat(pathProbability(tree, n.name, k))}`).join(', ')).join(', ') + '.'} width={width} height={height}>
        <Svg width={width} height={height}>
          {nodes.map(n => <React.Fragment key={n.name}>
            <Line x1={root.x} y1={root.y} x2={l1x - 12} y2={n.y} stroke={t.indicator} strokeWidth={2.5} />
            {branchLabel(root.x, root.y, l1x - 12, n.y, fmtRat(n.p), true)}
            <SvgText x={l1x} y={n.y + 5} fill={t.ink} fontSize={15} fontWeight="bold" textAnchor="middle">{n.name}</SvgText>
            {n.kids.map(([k, p, y]) => <React.Fragment key={k}>
              <Line x1={l1x + 12} y1={n.y} x2={l2x - 12} y2={y} stroke={k === 'B' ? t.violet : t.line} strokeWidth={2} />
              {branchLabel(l1x + 12, n.y, l2x - 12, y, fmtRat(p), k === 'B')}
              <SvgText x={l2x} y={y + 5} fill={t.ink} fontSize={14} fontWeight="bold" textAnchor="middle">{k}</SvgText>
              <SvgText x={width - 4} y={y + 5} fill={t.muted} fontSize={11} textAnchor="end">{fmtRat(pathProbability(tree, n.name, k))}</SvgText>
            </React.Fragment>)}
          </React.Fragment>)}
        </Svg>
      </Figure>
    </View>
    <View style={{ gap: SPACE.s }}>
      {[['P(A)', pA, setPA], ['P_A(B)', pBA, setPBA], ['P_Ā(B)', pBnA, setPBnA]].map(([lbl, v, set]) =>
        <StepControl key={lbl} label={lbl} valueText={fmtRat(v)} onDec={() => set(stepProbability(v, -1))} onInc={() => set(stepProbability(v, 1))}
          decDisabled={isEdge(v, ZERO)} incDisabled={isEdge(v, ONE)} />)}
    </View>
  </LabFrame>;
}
