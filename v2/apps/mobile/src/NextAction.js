// AutoPilot+ card: one next best action, with the reason, minutes and up to two alternatives.
import React from 'react';
import { View } from 'react-native';
import { Card, Eyebrow, Headline, Body, Muted, Mono, Button } from './design/components';

const TITLES = {
  course_required: 'Confirmer mon point d’arrêt', resume: 'Reprendre où je me suis arrêté', proof: 'Reprendre ma vérification',
  repair: 'Commencer ma séance guidée', memory: 'Revoir mes cartes', transfer: 'Faire un exercice de transfert', study: 'Relire l’essentiel du cours', wait: 'Rien à forcer aujourd’hui',
};
export const actionTitle = kind => TITLES[kind] || kind;

export default function NextAction({ action, onGo, busy, disabled }) {
  if (!action) return null;
  return <Card variant="hero" accessibilityLabel={'Prochaine action : ' + actionTitle(action.kind)}>
    <Eyebrow>{'AutoPilot · ' + (action.minutes ? action.minutes + ' min' : 'pause')}</Eyebrow>
    <Headline accessibilityRole="header">{actionTitle(action.kind)}</Headline>
    <Body>{action.reason}</Body>
    {action.kind !== 'wait' && <Button variant="primary" title={actionTitle(action.kind)} onPress={() => onGo(action)} disabled={busy || disabled} />}
    {action.alternatives?.length > 0 && <View style={{ gap: 8 }}>
      <Mono>OU BIEN</Mono>
      {action.alternatives.map(a => <View key={a.kind} style={{ gap: 4 }}>
        <Button title={actionTitle(a.kind) + (a.minutes ? ' · ' + a.minutes + ' min' : '')} onPress={() => onGo(a)} disabled={busy || disabled} />
        <Muted>{a.reason}</Muted>
      </View>)}
    </View>}
  </Card>;
}
