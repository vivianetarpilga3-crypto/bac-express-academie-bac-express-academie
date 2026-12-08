// Rescue space: guided repair entry, then transfer exercises with error diagnosis.
// Course first: nothing here is reachable beyond the confirmed stop point.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Eyebrow, Title, Headline, Body, Muted, Mono, Card, Button, Notice, EmptyState, haptic, announce } from './design/components';
import { find } from '../../../packages/learning-engine/guided-rescue.mjs';
import { lookup } from '../../../packages/learning-engine/chapter-lock.mjs';
import { transferBlocker, nextTransfer, errorProfile } from '../../../packages/learning-engine/transfer.mjs';
import { diagnose, GENERATABLE } from '../../../packages/math-engine/generator.mjs';

export default function RescueHome({ data, recommendation, onAutoPilot, onRecordTransfer, onGoToday, busy, disabled }) {
  const ctx = data.lockedContext;
  const topic = ctx?.topic;
  const [item, setItem] = useState(null);
  const [selected, setSelected] = useState(null);
  const [assisted, setAssisted] = useState(false);
  const [notice, setNotice] = useState('');

  if (!ctx) {
    return <>
      <Eyebrow>Rescue</Eyebrow>
      <Title>D’abord ton cours.</Title>
      <Card><EmptyState compact body="Rescue répare un point précis que tu as déjà étudié. Confirme d’abord ton dernier point étudié dans Aujourd’hui.">
        <Button title="Confirmer mon point d’arrêt" variant="primary" onPress={onGoToday} style={{ alignSelf: 'stretch' }} /></EmptyState></Card>
    </>;
  }

  const point = lookup(topic)?.point || topic;
  const repair = data.repairs?.[topic] || data.extendedRepairs?.[topic];
  const canGuide = recommendation && ['rescue', 'extended_rescue', 'review', 'extended_review'].includes(recommendation.kind);
  const now = Date.now();
  const blocker = GENERATABLE.includes(topic) ? transferBlocker(data, topic, now) : null;
  const profile = errorProfile(data);
  const diagnosis = item && selected !== null ? diagnose(item, selected) : null;

  function newItem() {
    try {
      const seed = (now ^ (data.version * 2654435761)) >>> 0;
      setItem(nextTransfer(data, topic, seed, now)); setSelected(null); setAssisted(false); setNotice('');
    } catch (e) { setNotice(e.message); }
  }
  async function answer(i) {
    if (selected !== null || busy) return;
    const ok = await onRecordTransfer({ item, selected: i, assisted });
    if (ok) {
      setSelected(i); haptic(i === item.correct ? 'success' : 'error');
      const d = diagnose(item, i);
      announce(d === null ? (assisted ? 'Réponse juste, avec la règle. ' : 'Réponse juste. ') + item.explanation : 'Réponse erronée : ' + d.label + '. ' + d.repair);
    }
  }

  return <>
    <Eyebrow>{'Rescue · ' + point}</Eyebrow>
    <Title>Réparer, puis transférer.</Title>
    {!!notice && <Notice tone="error">{notice}</Notice>}

    <Card variant="hero">
      <Eyebrow>01 · Séance guidée</Eyebrow>
      <Body>{repair ? (repair.state === 'review' ? 'Séance terminée. Une vérification différée est programmée : c’est elle qui comptera comme preuve.' : repair.state === 'consolidated' ? 'Deux vérifications différées réussies sur ce point.' : 'Séance enregistrée.') : 'Diagnostic, règle, exercice guidé, puis une variante.'}</Body>
      {canGuide && <Button variant="primary" title={['review', 'extended_review'].includes(recommendation.kind) ? 'Reprendre ma vérification' : 'Commencer la séance guidée'} onPress={() => onAutoPilot(recommendation)} disabled={busy || disabled} />}
      {!canGuide && recommendation?.kind === 'wait' && <Muted>{'Prochaine vérification le ' + new Date(recommendation.dueAt).toLocaleDateString('fr-FR') + '.'}</Muted>}
    </Card>

    {GENERATABLE.includes(topic) && <Card variant="bento">
      <Eyebrow>02 · Exercice de transfert</Eyebrow>
      <Muted>Une variante inédite du même type de problème, vérifiée par le moteur mathématique. Elle entraîne et révèle tes erreurs ; elle ne remplace pas la vérification différée.</Muted>
      {blocker && !item ? <Muted>{blocker}</Muted> : !item ? <Button title="Générer un exercice différent" variant="primary" onPress={newItem} disabled={busy || disabled} /> : <View style={{ gap: 10 }}>
        <Headline accessibilityRole="header">{item.prompt}</Headline>
        {item.choices.map((ch, i) => <Button key={item.id + i} title={ch}
          state={selected === null ? 'normal' : i === item.correct ? 'success' : i === selected ? 'error' : 'disabled'}
          disabled={busy || disabled || (selected !== null && i !== item.correct && i !== selected)}
          onPress={() => answer(i)} />)}
        {selected === null && <Button title={assisted ? 'Règle affichée (réponse aidée)' : 'J’ai besoin de la règle'} onPress={() => setAssisted(true)} disabled={assisted || busy} />}
        {selected === null && assisted && <Body>{find(topic).rule}</Body>}
        {selected !== null && (diagnosis === null
          ? <Notice tone="success">{(assisted ? 'Juste, avec la règle affichée. ' : 'Juste. ') + item.explanation + ' Ce succès immédiat ne vaut pas preuve de maîtrise.'}</Notice>
          : <Notice tone="error">{diagnosis.label + ' — ' + diagnosis.repair + ' Correction : ' + item.explanation}</Notice>)}
        {selected !== null && (transferBlocker(data, topic, Date.now()) ? <Muted>{transferBlocker(data, topic, Date.now())}</Muted> : <Button title="Nouvel exercice" onPress={newItem} disabled={busy} />)}
      </View>}
    </Card>}

    {profile.misconceptions.length > 0 && <Card variant="brutal">
      <Eyebrow>Erreurs repérées sur ce chapitre</Eyebrow>
      {profile.misconceptions.map(m => <View key={m.id} style={{ gap: 2 }}><Body style={{ fontWeight: '700' }}>{m.label}<Mono>{'  ×' + m.count}</Mono></Body><Muted>{m.repair}</Muted></View>)}
    </Card>}
  </>;
}
