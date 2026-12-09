// Agent space: local journal, BAC EXPRESS Studio and the Laboratory, all bound to the stop point.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Card, Eyebrow, Title, Headline, Muted, Mono, EmptyState, SegmentedControl, useTheme } from './design/components';
import StudioPanel from './studio/StudioPanel';
import LabShelf from './lab/LabShelf';
import { lookup } from '../../../packages/learning-engine/chapter-lock.mjs';
import { withStudio, saveResource, addSource, createCatalogSource } from '../../../packages/studio/studio.mjs';

const dateLabel = t => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(t));
export default function AgentSpace({ data, onCommit, initial = 'studio' }) {
  // Provenance: the catalogue source is stored with each saved support (validated on write).
  // Opening a support counts as studying: the next delayed check within 24 h is classed « aidée ».
  const markStudied = () => ctx && onCommit(s => ({ ...s, version: s.version + 1, lastStudyAt: { ...s.lastStudyAt, [ctx.topic]: Date.now() } }));
  const onSaveResource = async resource => !!(await onCommit(s => ({ ...withStudio(s, st => saveResource(addSource(st, createCatalogSource(s.lockedContext, Date.now())), resource)), version: s.version + 1 })));
  const { t } = useTheme();
  const [view, setView] = useState(initial);
  const ctx = data.lockedContext || null;
  const events = [...data.events].filter(e => e.topic === ctx?.topic).reverse();
  return <>
    <Eyebrow>{ctx ? 'Agent · ' + ctx.point : 'Agent'}</Eyebrow>
    <Title>{view === 'studio' ? 'Ton cours, sous toutes ses formes.' : view === 'lab' ? 'Manipuler pour comprendre.' : 'Ce qui a été fait.'}</Title>
    <SegmentedControl accessibilityLabel="Section de l’agent" value={view} onChange={setView} options={[['studio', 'Studio'], ['lab', 'Laboratoire'], ['journal', 'Journal']]} />
    {view === 'studio' && <StudioPanel context={ctx} data={data} onSave={onSaveResource} onOpen={markStudied} />}
    {view === 'lab' && <LabShelf context={ctx} />}
    {view === 'journal' && (events.length === 0
      ? <Card><EmptyState compact title="Aucune action enregistrée." body="Chaque séance terminée et chaque vérification différée apparaîtront ici, datées." /></Card>
      : <View style={{ gap: 10 }}>{events.map(e => <Card key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: e.type === 'rescue.completed' ? t.violet : t.indicator }} />
        <View style={{ flex: 1, gap: 4 }}><Eyebrow>{e.type === 'rescue.completed' ? 'RÉPARATION ENREGISTRÉE' : 'VÉRIFICATION ENREGISTRÉE'}</Eyebrow><Headline>{lookup(e.topic)?.point || e.topic}</Headline></View>
        <Mono>{dateLabel(e.at)}</Mono></Card>)}</View>)}
    <Muted>Studio et Laboratoire calculent tout sur l’appareil, sans IA distante. Les supports qui exigeraient un service d’IA sont affichés comme indisponibles, avec la raison.</Muted>
  </>;
}
