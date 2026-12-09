// BAC EXPRESS Studio: the nine supports derived from the confirmed stop point.
// Design system components only (no raw colours, no direct react-native styling).
import React, { useMemo, useState } from 'react';
import { Bento, BentoCell, Body, Button, Card, Chip, Eyebrow, Muted, Mono, Notice, Title, announce } from '../design/components.js';
import { buildStudio, supportState, RESOURCE_TYPES } from '../../../../packages/studio/studio.mjs';
import { STUDIO_LABELS, STATE_LABELS, PREREQUISITE_LABELS, provenanceLines, planHorizon } from './labels.mjs';

// Recto first: the answer is shown only after the student has tried (pas de solution avant tentative).
function FlashCard({ k }) {
  const [shown, setShown] = useState(false);
  return <Card><Body>{k.front}</Body>{shown ? <Muted>{k.back}</Muted> : <Button title="J’ai essayé : voir la réponse" onPress={() => setShown(true)} />}</Card>;
}

function Quiz({ questions }) {
  const [answers, setAnswers] = useState({});
  return <>{questions.map((q, k) => {
    const chosen = answers[q.id];
    return <Card key={q.id} variant="default">
      <Mono>{'Question ' + (k + 1) + ' / ' + questions.length + (q.origin === 'generated' ? ' · variante vérifiée' : '')}</Mono>
      <Body>{q.prompt}</Body>
      {q.choices.map((c, i) => <Button key={c} title={c} disabled={chosen !== undefined && chosen !== i}
        state={chosen === undefined ? 'normal' : i === q.correct ? 'success' : chosen === i ? 'error' : 'normal'}
        onPress={() => { if (chosen !== undefined) return; setAnswers(a => ({ ...a, [q.id]: i })); announce(i === q.correct ? 'Réponse juste' : 'Réponse erronée'); }} />)}
      {chosen !== undefined && <Notice tone={chosen === q.correct ? 'success' : 'error'}>{(chosen === q.correct ? 'Juste. ' : 'Bonne réponse : ' + q.choices[q.correct] + '. ') + q.explanation}</Notice>}
    </Card>;
  })}</>;
}

function Content({ r }) {
  const c = r.content;
  if (r.type === 'lesson') return <>{c.sections.map(s => <Card key={s.kind}><Eyebrow>{s.title}</Eyebrow><Body>{s.body}</Body>{s.items.map(x => <Muted key={x}>{'• ' + x}</Muted>)}</Card>)}</>;
  if (r.type === 'sheet') return <Card><Eyebrow>Essentiel</Eyebrow><Body>{c.essential}</Body><Eyebrow>Règle</Eyebrow><Body>{c.rule}</Body><Eyebrow>Méthode</Eyebrow><Body>{c.method}</Body>{c.checks.map(x => <Muted key={x}>{'☐ ' + x}</Muted>)}</Card>;
  if (r.type === 'flashcards') return <>{c.cards.map(k => <FlashCard key={k.id} k={k} />)}</>;
  if (r.type === 'quiz') return <Quiz questions={c.questions} />;
  if (r.type === 'exercise') return c.kind === 'original' ? <Quiz questions={[{ id: c.topic + '-exercise', prompt: c.prompt, choices: c.choices, correct: c.correct, explanation: c.feedback, origin: 'catalog' }]} />
    : <Card><Body>{c.prompt}</Body>{c.checklist.map(x => <Muted key={x}>{'☐ ' + x}</Muted>)}<Muted>{c.method}</Muted></Card>;
  if (r.type === 'mock_exam') return <><Notice>{'Durée indicative : ' + c.durationMinutes + ' min · ' + c.totalPoints + ' points. ' + c.disclaimer}</Notice>{c.sections.map(s => <Card key={s.topic}><Eyebrow>{s.point}</Eyebrow><Quiz questions={s.questions} /></Card>)}</>;
  if (r.type === 'podcast') return <><Notice>{c.media.reason}</Notice>{c.segments.map((s, i) => <Card key={i}><Mono>{s.speaker}</Mono><Body>{s.text}</Body></Card>)}<Muted>{'Durée estimée de lecture : ' + c.estimatedMinutes + ' min'}</Muted></>;
  if (r.type === 'video') return <><Notice>{c.media.reason}</Notice>{c.scenes.map(s => <Card key={s.n}><Mono>{'Scène ' + s.n}</Mono><Body>{s.onScreen}</Body><Muted>{s.narration}</Muted></Card>)}</>;
  if (r.type === 'revision_plan') return <>{c.note && <Notice>{c.note}</Notice>}{c.sessions.map((s, i) => <Card key={i}><Mono>{s.date + ' · ' + s.minutes + ' min'}</Mono><Body>{s.label}</Body></Card>)}<Muted>{'Point d’arrêt respecté : rien au-delà de la notion confirmée.'}</Muted></>;
  return null;
}

export default function StudioPanel({ context, data, onSave, onOpen }) {
  const now = useMemo(() => Date.now(), [context?.topic]);
  const [days, setDays] = useState(14);
  const [open, setOpen] = useState(null);
  const [saved, setSaved] = useState(null);
  const built = useMemo(() => {
    if (!context) return { error: 'Confirme d’abord ton point d’arrêt pour créer des supports.' };
    try { return buildStudio(context, { now, seed: 1, until: planHorizon(now, days) }); } catch (e) { return { error: e.message }; }
  }, [context, now, days]);
  if (built.error) return <Notice tone="error">{built.error}</Notice>;
  const stored = data?.studio?.resources || {};
  const current = open ? built.resources[open] : null;
  return <>
    <Eyebrow>Studio</Eyebrow>
    <Title>Une source, neuf supports.</Title>
    <Muted>{'Source : catalogue vérifié du dépôt · ' + built.source.provenance.origin + ' · empreinte ' + built.source.provenance.hash.slice(0, 12)}</Muted>
    <Bento>{RESOURCE_TYPES.map(type => {
      const r = built.resources[type], st = supportState(r);
      return <BentoCell key={type} accessibilityLabel={STUDIO_LABELS[type] + ', ' + STATE_LABELS[st]}>
        <Eyebrow>{STUDIO_LABELS[type]}</Eyebrow>
        <Body>{STATE_LABELS[st] + (st === 'unavailable' ? ' : ' + r.content.reason : '')}</Body>
        {st === 'unavailable' && r.content.requires.length > 0 && <Muted>{'Prérequis : ' + r.content.requires.map(x => PREREQUISITE_LABELS[x]).join(', ')}</Muted>}
        {stored[r.id] && <Muted>Enregistré</Muted>}
        {st !== 'unavailable' && <Button title={open === type ? 'Fermer' : 'Ouvrir'} variant={open === type ? 'primary' : 'secondary'} onPress={() => { if (open !== type) onOpen?.(type); setOpen(open === type ? null : type); }} />}
      </BentoCell>;
    })}</Bento>
    {current && <Card>
      <Title>{STUDIO_LABELS[current.type]}</Title>
      {current.type === 'revision_plan' && <Bento>{[7, 14, 30].map(d => <Chip key={d} title={d + ' jours'} selected={days === d} onPress={() => setDays(d)} />)}</Bento>}
      <Content r={current} />
      {provenanceLines(current, built.source).map(l => <Mono key={l}>{l}</Mono>)}
      {onSave && <Button title={stored[current.id] || saved === current.id ? 'Déjà enregistré' : 'Enregistrer dans le Studio'} variant="primary" disabled={!!stored[current.id] || saved === current.id}
        onPress={async () => { const ok = await onSave(current); if (ok !== false) setSaved(current.id); }} />}
    </Card>}
  </>;
}
