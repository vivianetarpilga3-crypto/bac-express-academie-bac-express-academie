// Step-by-step reasoning input: one step per line, add/remove steps, then a line-by-line
// check by the math engine. Each line shows an icon AND a word (✓ juste / ! erreur /
// ? illisible). The solution is never revealed here (revealSolution stays false).
import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Card, Button, Eyebrow, Title, Body, Muted, Notice, haptic, announce, useTheme } from '../design/components';
import { checkSteps } from '../../../../packages/math-engine/reasoning.mjs';

const MAX_LINES = 12;
export const STEP_BADGE = { ok: ['✓', 'juste'], error: ['!', 'erreur'], unreadable: ['?', 'illisible'] };
const PLACEHOLDER = { derive: "f′(x) = …", tangent: 'f(a) = …, f′(a) = …, y = …', evaluate: 'f(a) = …', simplify: '= …' };

/** Props: task ('derive'|'tangent'|'evaluate'|'simplify'), given, expected, onChecked(result), title. */
export default function StepsChecker({ task, given, expected = null, onChecked, title = 'Ton raisonnement' }) {
  const { t } = useTheme();
  const [lines, setLines] = useState(['']);
  const [result, setResult] = useState(null);
  const edit = (i, v) => { setLines(ls => ls.map((l, j) => (j === i ? v : l))); setResult(null); };
  const add = () => { if (lines.length < MAX_LINES) { setLines(ls => [...ls, '']); setResult(null); announce('Étape ' + (lines.length + 1) + ' ajoutée'); } };
  const remove = i => { setLines(ls => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [''])); setResult(null); announce('Étape ' + (i + 1) + ' supprimée'); };

  function check() {
    const r = checkSteps({ task, given, steps: lines, expected, revealSolution: false });
    setResult(r);
    haptic(r.final === 'correct' ? 'success' : r.final === 'incorrect' ? 'error' : 'light');
    announce(r.summary + (r.firstError ? ' ' + r.firstError.message : ''));
    onChecked?.(r);
  }
  const byIndex = new Map((result?.steps || []).map(s => [s.index, s]));

  return <Card>
    <Eyebrow>{title}</Eyebrow>
    <Muted>Une étape par ligne. La correction indique la première ligne fausse et la règle à revoir, sans donner la réponse.</Muted>
    {lines.map((line, i) => {
      const s = byIndex.get(i);
      const [icon, word] = s ? STEP_BADGE[s.status] : [];
      const color = !s ? t.line : s.status === 'ok' ? t.success : t.danger;
      return <View key={i} style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput value={line} onChangeText={v => edit(i, v)} placeholder={i === 0 ? PLACEHOLDER[task] : '= …'} placeholderTextColor={t.muted}
            accessibilityLabel={'Étape ' + (i + 1) + (s ? ', ' + word : '')} autoCapitalize="none" autoCorrect={false} spellCheck={false} maxLength={200}
            style={{ flex: 1, minWidth: 0, color: t.ink, backgroundColor: t.sub, borderColor: color, borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 48, fontSize: 16 }} />
          <Button title="−" accessibilityLabel={'Supprimer l’étape ' + (i + 1)} onPress={() => remove(i)} style={{ minWidth: 48, flexShrink: 0 }} />
        </View>
        {s && <Body color={s.status === 'ok' ? t.success : t.danger} accessibilityLabel={word + '. ' + s.message}>{icon + ' ' + word + ' — ' + s.message}</Body>}
      </View>;
    })}
    <Button title="Ajouter une étape" onPress={add} disabled={lines.length >= MAX_LINES} />
    <Button title="Vérifier mon raisonnement" variant="primary" onPress={check} disabled={!lines.some(l => l.trim())} />
    {result && <Notice tone={result.final === 'correct' ? 'success' : result.final === 'incorrect' ? 'error' : 'info'}>{result.summary}</Notice>}
    {result?.final === 'correct' && <Title>Bien raisonné.</Title>}
  </Card>;
}
