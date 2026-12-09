// Free-answer maths input: quick keys for mobile, « Je lis : … » preview of how the answer
// is read before validation, then a deterministic check by the math engine. The expected
// answer is never displayed here: the parent decides when a correction may be shown.
import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Card, Button, Eyebrow, Body, Muted, Notice, haptic, announce, useTheme } from '../design/components';
import { checkFreeAnswer, readAnswer } from '../../../../packages/math-engine/free-answer.mjs';

export const QUICK_KEYS = [
  ['x', 'x', 'lettre x'], ['²', '²', 'au carré'], ['³', '³', 'au cube'], ['^', '^', 'puissance'],
  ['−', '−', 'moins'], ['/', '/', 'divisé par'], ['(', '(', 'parenthèse ouvrante'], [')', ')', 'parenthèse fermante'], ['=', '=', 'égal'],
];
const TONE = { correct: 'success', 'equivalent-unsimplified': 'info', incorrect: 'error', unreadable: 'error', ambiguous: 'error' };
const TITLE = { correct: 'Juste', 'equivalent-unsimplified': 'Presque', incorrect: 'Pas encore', unreadable: 'Illisible', ambiguous: 'Écriture ambiguë' };

/** Props: expected (string), kind ('polynomial'|'line'|'number'), variable, context, onResult(result), disabled, label. */
export default function FreeAnswerInput({ expected, kind = 'polynomial', variable = 'x', context = null, onResult, disabled = false, label = 'Ta réponse' }) {
  const { t } = useTheme();
  const [text, setText] = useState('');
  const [sel, setSel] = useState({ start: 0, end: 0 });
  const [result, setResult] = useState(null);
  // Preview is debounced (no work and no screen-reader announcement on every keystroke).
  const [settled, setSettled] = useState('');
  React.useEffect(() => { const h = setTimeout(() => setSettled(text), 300); return () => clearTimeout(h); }, [text]);
  const preview = React.useMemo(() => { try { return settled.trim() ? readAnswer(settled, { kind, variable }) : null; } catch { return null; } }, [settled, kind, variable]);
  const keys = QUICK_KEYS.map(k => (k[0] === 'x' ? [variable, variable, 'lettre ' + variable] : k));

  function insert(chunk) {
    const start = Math.min(sel.start, text.length), end = Math.min(sel.end, text.length);
    const next = text.slice(0, start) + chunk + text.slice(end);
    setText(next); setSel({ start: start + chunk.length, end: start + chunk.length }); setResult(null);
  }
  function validate() {
    if (disabled) return;
    const r = checkFreeAnswer(text, expected, { kind, variable, context });
    setSettled(text); // the « Je lis : … » line must match what was just validated
    setResult(r);
    haptic(r.status === 'correct' ? 'success' : r.status === 'incorrect' ? 'error' : 'light');
    announce(TITLE[r.status] + '. ' + r.feedback);
    onResult?.({ ...r, input: text });
  }

  return <Card>
    <Eyebrow>{label}</Eyebrow>
    <TextInput value={text} editable={!disabled}
      onChangeText={v => { setText(v); setResult(null); }}
      onSelectionChange={e => setSel(e.nativeEvent.selection)}
      selection={sel}
      placeholder={kind === 'line' ? 'y = …' : kind === 'number' ? 'un nombre, ex. −3 ou 1/2' : 'ex. 6x − 9'}
      placeholderTextColor={t.muted}
      accessibilityLabel={label} accessibilityHint="Saisie mathématique. Les touches rapides sont en dessous."
      autoCapitalize="none" autoCorrect={false} spellCheck={false} maxLength={200}
      onSubmitEditing={validate} returnKeyType="done"
      style={{ color: t.ink, backgroundColor: t.sub, borderColor: result && result.status !== 'correct' ? t.danger : t.line, borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 48, fontSize: 18 }} />
    <View accessibilityRole="toolbar" accessibilityLabel="Touches mathématiques" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {keys.map(([shown, chunk, spoken]) => <Button key={shown} title={shown} accessibilityLabel={'Insérer ' + spoken}
        onPress={() => insert(chunk)} disabled={disabled} hapticKind="select" style={{ minWidth: 48 }} />)}
    </View>
    {preview && <Muted accessibilityLiveRegion="polite">{preview.status === 'readable' ? 'Je lis : ' + preview.display : preview.feedback}</Muted>}
    <Button title="Valider" variant="primary" onPress={validate} disabled={disabled || !text.trim()}
      accessibilityHint="Vérifie ta réponse avec le moteur mathématique" />
    {result && <Notice tone={TONE[result.status]}>{TITLE[result.status] + ' — ' + result.feedback}</Notice>}
    {result?.status === 'equivalent-unsimplified' && <Body>Ta réponse est juste en valeur : termine la mise en forme et valide à nouveau.</Body>}
  </Card>;
}
