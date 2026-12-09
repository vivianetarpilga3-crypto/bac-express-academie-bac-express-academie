// BAC EXPRESS — flashcard review screen (recto → answer → 4 FSRS ratings).
// Uses only the Cognitive Luxury components; colours come from the theme tokens.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Card, Button, Eyebrow, Title, Body, Muted, Notice, Meter, haptic, announce, useTheme } from '../design/components.js';

const CHOICES = [['again', 'Encore'], ['hard', 'Difficile'], ['good', 'Bien'], ['easy', 'Facile']];
const when = at => new Date(at).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// `M` is the memory module (memory.mjs), loaded once by App.
export default function ReviewPanel({ M, data, now, onReview, busy = false }) {
  const { dueCards, memoryStats, nextReminderAt, previewIntervals, formatInterval } = M;
  const { t } = useTheme();
  const [revealed, setRevealed] = useState(false);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState(null);
  const view = useMemo(() => {
    try {
      const due = dueCards(data, now), stats = memoryStats(data, now), card = due[0] || null;
      return { due, stats, card, preview: card ? previewIntervals(card.fsrs, now) : null, next: card ? null : nextReminderAt(data, now), failure: null };
    } catch (e) { return { failure: e?.message || 'Mémoire illisible.' }; }
  }, [data, now]);
  const cardId = view.card?.id;
  useEffect(() => { setRevealed(false); setError(null); }, [cardId]);

  if (view.failure) return <Card><Eyebrow>Mémoire</Eyebrow><Notice tone="error">{'Révisions indisponibles : ' + view.failure}</Notice></Card>;
  const { due, stats, card, preview, next } = view;

  if (!stats.total) return <Card>
    <Eyebrow>Mémoire</Eyebrow><Title>Aucune carte pour l’instant</Title>
    <Body>Tes cartes naissent uniquement de tes erreurs réelles et des points que tu as réparés. Rien n’est inventé : termine une séance guidée pour en créer.</Body>
  </Card>;

  if (!card) return <Card>
    <Eyebrow>Mémoire</Eyebrow><Title>Rien à revoir maintenant</Title>
    <Body>{next ? 'Prochaine carte à revoir : ' + when(next) + '.' : 'Aucune carte de ton chapitre confirmé n’est programmée.'}</Body>
    {stats.reviewedToday ? <Muted>{stats.reviewedToday + ' révision' + (stats.reviewedToday > 1 ? 's' : '') + ' ces dernières 24 h.'}</Muted> : null}
    <Muted>Seules les cartes de ton point d’arrêt confirmé sont proposées.</Muted>
  </Card>;

  async function choose(rating, label) {
    if (busy || pending) return;
    setPending(rating); setError(null);
    try {
      const saved = await onReview({ cardId: card.id, rating });
      if (saved) { haptic('success'); announce('Révision enregistrée : ' + label + '.'); }
      else { setError('Révision non enregistrée. Réessaie.'); haptic('error'); }
    } catch (e) { setError('Révision non enregistrée. Réessaie.'); haptic('error'); }
    finally { setPending(null); }
  }

  const done = stats.reviewedToday, left = due.length;
  return <Card>
    <Eyebrow>{card.kind === 'rule' ? 'Mémoire · Règle' : 'Mémoire · Ton erreur'}</Eyebrow>
    <Meter value={done} max={done + left} label={left + (left > 1 ? ' cartes dues' : ' carte due')} />
    <View accessible accessibilityLabel={'Question : ' + card.front} style={{ gap: 8 }}>
      <Title>{card.front}</Title>
    </View>
    {!revealed
      ? <Button title="Afficher la réponse" variant="primary" disabled={busy} accessibilityHint="Essaie de répondre de tête avant d’afficher."
          onPress={() => { setRevealed(true); announce('Réponse : ' + card.back); }} />
      : <>
          <View style={{ borderTopWidth: 1, borderTopColor: t.line, paddingTop: 11, gap: 6 }}>
            {card.back.split('\n').map((line, i) => <Body key={i}>{line}</Body>)}
          </View>
          <Muted>Comment s’est passé ce rappel ?</Muted>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CHOICES.map(([rating, label]) => <Button key={rating}
              title={label + ' · ' + formatInterval(preview[rating])}
              accessibilityLabel={label + ', prochaine révision dans ' + formatInterval(preview[rating])}
              variant={rating === 'good' ? 'primary' : 'secondary'}
              state={pending === rating ? 'loading' : 'normal'} disabled={busy || (!!pending && pending !== rating)}
              onPress={() => choose(rating, label)} style={{ flexGrow: 1, flexBasis: '45%' }} />)}
          </View>
        </>}
    {error ? <Notice tone="error">{error}</Notice> : null}
    <Muted>Une carte révisée entretient ta mémoire ; elle ne remplace pas la vérification différée de maîtrise.</Muted>
  </Card>;
}
