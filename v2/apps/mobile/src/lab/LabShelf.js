// BAC EXPRESS — Laboratoire: shelf of interactive objects for the confirmed stop point.
// Course Lock: labObjectsFor() only returns objects of the confirmed chapter's visible
// prefix. « Explorer librement » lists discovery objects, clearly marked as not counted.
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Eyebrow, Headline, Muted, Notice, useTheme } from '../design/components';
import { SPACE } from '../design/tokens.mjs';
import { labObjectsFor as lockedObjects, freeObjectsFor, FREE_LABEL } from '../../../../packages/lab-engine/shelf.mjs';
import TangentExplorer from './TangentExplorer';
import SignVariationTable from './SignVariationTable';
import SequencePlot from './SequencePlot';
import IntegralArea from './IntegralArea';
import ProbabilityTree from './ProbabilityTree';
import ProjectileLab from './ProjectileLab';
import VectorPlayground from './VectorPlayground';
import TitrationCurve from './TitrationCurve';
import OdeEuler from './OdeEuler';

export const COMPONENTS = { TangentExplorer, SignVariationTable, SequencePlot, IntegralArea, ProbabilityTree, ProjectileLab, VectorPlayground, TitrationCurve, OdeEuler };

/** Objects for a confirmed stop point (throws on an unconfirmed context). */
export const labObjectsFor = lockedObjects;

export function LabObject({ object }) {
  const C = COMPONENTS[object.component];
  if (!C) return <Notice tone="error">Objet inconnu : {object.component}</Notice>;
  return <C {...object.props} free={!!object.free} />;
}

export function LabShelf({ context }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(null), [explore, setExplore] = useState(false);
  const { objects, error } = useMemo(() => {
    try { return { objects: lockedObjects(context), error: null }; } catch (e) { return { objects: [], error: e.message }; }
  }, [context]);
  const free = useMemo(() => { try { return freeObjectsFor(error ? null : context); } catch { return freeObjectsFor(null); } }, [context, error]);
  const row = (o, isFree) => {
    const key = (isFree ? 'free:' : '') + o.id, on = open === key;
    return <View key={key} style={{ gap: SPACE.s }}>
      <Button title={(on ? 'Fermer : ' : 'Ouvrir : ') + o.title} variant={on ? 'ghost' : isFree ? 'secondary' : 'primary'}
        accessibilityHint={isFree ? FREE_LABEL : 'Objet lié à ton point d’arrêt'} onPress={() => setOpen(on ? null : key)} />
      {on ? <LabObject object={o} /> : null}
    </View>;
  };
  return <Card style={{ gap: SPACE.m }}>
    <Eyebrow>Laboratoire</Eyebrow>
    <Headline>Manipuler pour comprendre</Headline>
    {error ? <Notice tone="info">Confirme d’abord ton point d’arrêt pour voir les objets de ton chapitre.</Notice>
      : objects.length ? <>
        <Muted>Objets liés à ton point d’arrêt confirmé.</Muted>
        {objects.map(o => row(o, false))}
      </> : <Muted>Aucun objet manipulable pour ce point d’arrêt pour l’instant.</Muted>}
    <View style={{ borderTopWidth: 1, borderTopColor: t.line, paddingTop: SPACE.m, gap: SPACE.s }}>
      <Button title={explore ? 'Masquer l’exploration libre' : 'Explorer librement'} variant="ghost" onPress={() => setExplore(!explore)} accessibilityHint={FREE_LABEL} />
      {explore ? <>
        <Notice tone="info" live={false}>{FREE_LABEL}.</Notice>
        {free.map(o => row(o, true))}
      </> : null}
    </View>
  </Card>;
}

export default LabShelf;
