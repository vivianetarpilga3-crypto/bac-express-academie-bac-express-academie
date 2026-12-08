// BAC EXPRESS — Laboratoire: gallery mounting every interactive object (visual proof and
// manual QA). Not wired into the app's navigation.
import React from 'react';
import { ScrollView, View } from 'react-native';
import { Display, Muted, Eyebrow, useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import TangentExplorer from './TangentExplorer';
import SignVariationTable from './SignVariationTable';
import SequencePlot from './SequencePlot';
import IntegralArea from './IntegralArea';
import ProbabilityTree from './ProbabilityTree';
import ProjectileLab from './ProjectileLab';
import VectorPlayground from './VectorPlayground';
import TitrationCurve from './TitrationCurve';
import OdeEuler from './OdeEuler';
import { LabShelf } from './LabShelf';

export const GALLERY = [
  ['tangent', () => <TangentExplorer mode="tangent" />],
  ['derivative', () => <TangentExplorer mode="derivative" preset="sum" />],
  ['image', () => <TangentExplorer mode="image" />],
  ['sign', () => <SignVariationTable mode="sign" />],
  ['variation', () => <SignVariationTable mode="variation" />],
  ['arith', () => <SequencePlot kind="arith" />],
  ['geo', () => <SequencePlot kind="geo" />],
  ['integral', () => <IntegralArea free />],
  ['probability', () => <ProbabilityTree free />],
  ['projectile', () => <ProjectileLab showEnergy free />],
  ['vectors', () => <VectorPlayground />],
  ['titration', () => <TitrationCurve free />],
  ['ode', () => <OdeEuler free />],
];

export default function LabGallery({ context, only }) {
  const { t } = useTheme();
  const items = only ? GALLERY.filter(([id]) => only.includes(id)) : GALLERY;
  return <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: SPACE.l, gap: SPACE.l, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
    <View style={{ gap: SPACE.xs }}>
      <Eyebrow>BAC EXPRESS · Laboratoire</Eyebrow>
      <Display>Objets manipulables</Display>
      <Muted>Chaque valeur affichée est recalculée exactement par lab-engine.</Muted>
    </View>
    {context ? <LabShelf context={context} /> : null}
    {items.map(([id, render]) => <View key={id} nativeID={'lab-' + id} testID={'lab-' + id}>{render()}</View>)}
  </ScrollView>;
}
