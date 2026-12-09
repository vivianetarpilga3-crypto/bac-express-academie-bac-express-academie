// Rescue space: guided repair entry, then transfer exercises with error diagnosis.
// Course first: nothing here is reachable beyond the confirmed stop point.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Eyebrow, Title, Headline, Body, Muted, Mono, Card, Button, Notice, EmptyState, SegmentedControl, Field, haptic, announce } from './design/components';
import FreeAnswerInput from './reasoning/FreeAnswerInput';
import StepsChecker from './reasoning/StepsChecker';
import { specFromPrompt } from '../../../packages/math-engine/free-answer.mjs';
import { Poly } from '../../../packages/math-engine/poly.mjs';
import { physicsBlocker, nextPhysicsTransfer, recordPhysicsTransfer, physicsItemFromSeed } from '../../../packages/learning-engine/physics-transfer.mjs';
import { PHYSICS_TOPICS } from '../../../packages/physics-engine/topics.mjs';
import { find } from '../../../packages/learning-engine/guided-rescue.mjs';
import { lookup } from '../../../packages/learning-engine/chapter-lock.mjs';
import { transferBlocker, nextTransfer, errorProfile, recordTransfer } from '../../../packages/learning-engine/transfer.mjs';
import { diagnose, GENERATABLE } from '../../../packages/math-engine/generator.mjs';

export default function RescueHome({ data, recommendation, onAutoPilot, onRecordTransfer, onRecordPhysics, onResumePoint, resumeItem, onResumePhysics, resumePhysicsSeed = null, onGoToday, busy, disabled }) {
  const ctx = data.lockedContext;
  const topic = ctx?.topic;
  const [item, setItem] = useState(null);
  const [selected, setSelected] = useState(null);
  const [assisted, setAssisted] = useState(false);
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState('choice');
  const [free, setFree] = useState(null); // {correct, misconception, feedback} once recorded
  const [phys, setPhys] = useState(null), [physAnswer, setPhysAnswer] = useState(''), [physResult, setPhysResult] = useState(null), [physAssisted, setPhysAssisted] = useState(false);
  // Exact resume: an interrupted transfer comes back with the very same exercise.
  React.useEffect(() => { if (resumeItem && !item) { setItem(resumeItem); setSelected(null); setFree(null); } }, [resumeItem]);
  // Same for physics: the interrupted problem is regenerated from its seed (still policy-checked).
  React.useEffect(() => {
    if (resumePhysicsSeed === null || phys || !ctx) return;
    try { setPhys(physicsItemFromSeed(data, ctx.topic, resumePhysicsSeed, Date.now())); setPhysAnswer(''); setPhysResult(null); setPhysAssisted(false); } catch { /* no longer allowed: start fresh */ }
  }, [resumePhysicsSeed]);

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
      const it = nextTransfer(data, topic, seed, now);
      setItem(it); setSelected(null); setFree(null); setAssisted(false); setNotice(''); onResumePoint?.(it);
    } catch (e) { setNotice(e.message); }
  }
  const spec = item ? specFromPrompt(item.prompt) : null;
  const answered = selected !== null || free !== null;
  async function freeResult(r) {
    if (answered || busy || !['correct', 'incorrect'].includes(r.status)) return;
    const ok = await onRecordTransfer({ record: recordTransfer, item, freeAnswer: r.input, assisted });
    if (ok) setFree({ correct: r.status === 'correct', diagnosis: r.diagnosis || null, possible: r.possibleErrors || [] });
  }
  const physTopic = ctx.subject === 'physics' && PHYSICS_TOPICS.includes(topic);
  const physBlock = physTopic ? physicsBlocker(data, topic, now) : null;
  function newPhys() {
    try { const p = nextPhysicsTransfer(data, topic, (now ^ (data.version * 2654435761)) >>> 0, now); setPhys(p); onResumePhysics?.(p.topic, p.seed); setPhysAnswer(''); setPhysResult(null); setPhysAssisted(false); setNotice(''); }
    catch (e) { setNotice(e.message); }
  }
  async function answerPhys() {
    if (!phys || physResult || busy || !physAnswer.trim()) return;
    const d = await onRecordPhysics({ record: recordPhysicsTransfer, topic, seed: phys.seed, answer: physAnswer.trim(), assisted: physAssisted });
    if (d) { setPhysResult(d); haptic(d.ok ? 'success' : 'error'); announce(d.ok ? 'Réponse juste. ' + phys.explanation : d.label + '. ' + d.repair); }
  }
  async function answer(i) {
    if (answered || busy) return;
    const ok = await onRecordTransfer({ record: recordTransfer, item, selected: i, assisted });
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
        {!answered && spec && <SegmentedControl accessibilityLabel="Mode de réponse" value={mode} onChange={setMode} options={[['choice', 'Choix'], ['free', 'Réponse libre']]} />}
        {mode === 'free' && spec && free === null && <FreeAnswerInput key={item.id} expected={spec.expected} kind={spec.kind} context={spec.context} onResult={freeResult} disabled={busy || disabled} label="Ta réponse, écrite comme sur ta copie" />}
        {free !== null && (free.correct ? <Notice tone="success">{(assisted ? 'Juste, avec la règle affichée. ' : 'Juste. ') + item.explanation + ' Ce succès immédiat ne vaut pas preuve de maîtrise.'}</Notice>
          : <Notice tone="error">{(free.diagnosis ? free.diagnosis.label + ' — ' + free.diagnosis.repair : free.possible.length > 1 ? 'Plusieurs erreurs types possibles : relis chaque étape.' : 'Erreur non classée : reprends la règle étape par étape.') + ' Correction : ' + item.explanation}</Notice>)}
        {mode === 'choice' && free === null && item.choices.map((ch, i) => <Button key={item.id + i} title={ch}
          state={selected === null ? 'normal' : i === item.correct ? 'success' : i === selected ? 'error' : 'disabled'}
          disabled={busy || disabled || (selected !== null && i !== item.correct && i !== selected)}
          onPress={() => answer(i)} />)}
        {!answered && <Button title={assisted ? 'Règle affichée (réponse aidée)' : 'J’ai besoin de la règle'} onPress={() => setAssisted(true)} disabled={assisted || busy} />}
        {!answered && assisted && <Body>{find(topic).rule}</Body>}
        {selected !== null && (diagnosis === null
          ? <Notice tone="success">{(assisted ? 'Juste, avec la règle affichée. ' : 'Juste. ') + item.explanation + ' Ce succès immédiat ne vaut pas preuve de maîtrise.'}</Notice>
          : <Notice tone="error">{diagnosis.label + ' — ' + diagnosis.repair + ' Correction : ' + item.explanation}</Notice>)}
        {answered && spec?.context?.task === 'derive' && <StepsChecker key={'s' + item.id} task="derive" given={Poly.str(spec.context.f)} title="Vérifie ton raisonnement, étape par étape" />}
        {answered && (transferBlocker(data, topic, Date.now()) ? <Muted>{transferBlocker(data, topic, Date.now())}</Muted> : <Button title="Nouvel exercice" onPress={newItem} disabled={busy} />)}
      </View>}
    </Card>}

    {physTopic && <Card variant="bento">
      <Eyebrow>02 · Transfert en physique</Eyebrow>
      <Muted>Un problème inédit sur ton point, à résoudre avec la valeur ET l’unité. Le moteur vérifie les conversions et nomme l’erreur ; ce n’est pas une preuve de maîtrise.</Muted>
      {physBlock && !phys ? <Muted>{physBlock}</Muted> : !phys ? <Button title="Générer un problème" variant="primary" onPress={newPhys} disabled={busy || disabled} /> : <View style={{ gap: 10 }}>
        <Headline accessibilityRole="header">{phys.prompt}</Headline>
        <Field value={physAnswer} onChangeText={v => { if (!physResult) setPhysAnswer(v); }} multiline={false} minHeight={48} maxLength={80} mono placeholder="ex. 12,5 m/s" accessibilityLabel="Ta réponse avec son unité" />
        {!physResult && <Button title="Valider" variant="primary" onPress={answerPhys} disabled={busy || !physAnswer.trim()} />}
        {!physResult && <Button title={physAssisted ? 'Indice affiché (réponse aidée)' : 'J’ai besoin d’un indice'} onPress={() => setPhysAssisted(true)} disabled={physAssisted || busy} />}
        {!physResult && physAssisted && <Body>{phys.hint}</Body>}
        {physResult && (physResult.ok ? <Notice tone="success">{'Juste. ' + phys.explanation + (physResult.sigNote ? ' ' + physResult.sigNote : '')}</Notice>
          : <Notice tone="error">{physResult.label + ' — ' + physResult.repair + ' Correction : ' + phys.explanation}</Notice>)}
        {physResult && (physicsBlocker(data, topic, Date.now()) ? <Muted>{physicsBlocker(data, topic, Date.now())}</Muted> : <Button title="Nouveau problème" onPress={newPhys} disabled={busy} />)}
      </View>}
    </Card>}

    {profile.misconceptions.length > 0 && <Card variant="brutal">
      <Eyebrow>Erreurs repérées sur ce chapitre</Eyebrow>
      {profile.misconceptions.map(m => <View key={m.id} style={{ gap: 2 }}><Body style={{ fontWeight: '700' }}>{m.label}<Mono>{'  ×' + m.count}</Mono></Body><Muted>{m.repair}</Muted></View>)}
    </Card>}
  </>;
}
