// Progression → « Mes données » : memory stats, reminders, inventory, analysis, export, erase.
import React, { useMemo, useState } from 'react';
import { View, Pressable, Platform } from 'react-native';
import { Card, Eyebrow, Headline, Body, Muted, Mono, Button, Notice, Meter } from './design/components';
import { requestReminderPermission, scheduleReviewReminder, cancelReminder } from './memory/reminders.js';
import { dataInventory, learningAnalysis, exportData, exportFileName } from '../../../packages/learning-engine/privacy.mjs';
import { shareExport } from './data/exportFile';

const kB = b => (b / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' ko';
const day = t => (t ? new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

// `M` is the memory module loaded by App (null until loaded: stats hidden meanwhile).
export default function DataPanel({ M = null, data, onSettings, onErase, busy }) {
  const now = Date.now();
  const [msg, setMsg] = useState(null);
  const [photos, setPhotos] = useState(false);
  const stats = useMemo(() => { try { if (!M) return null; return { ...M.memoryStats(data, now), reminders: data.memory?.settings?.reminders === true }; } catch { return null; } }, [data, M]);
  const inv = useMemo(() => dataInventory(data), [data]);
  const analysis = useMemo(() => learningAnalysis(data), [data]);
  async function doExport() {
    try {
      const doc = exportData(data, { now: Date.now(), includePhotos: photos });
      const r = await shareExport(exportFileName(Date.now()), JSON.stringify(doc, null, 2));
      setMsg(r.ok ? ['success', r.how === 'download' ? 'Fichier téléchargé.' : 'Export prêt à partager.'] : ['error', 'Partage indisponible sur cet appareil.']);
    } catch (e) { setMsg(['error', 'Export impossible : ' + (e.message || 'erreur')]); }
  }
  async function reminders(on) {
    if (!on) { await onSettings({ reminders: false }); await cancelReminder(); setMsg(['info', 'Rappels désactivés : aucun ne sera reprogrammé.']); return; }
    const p = await requestReminderPermission();
    if (!p.granted) { setMsg(['info', p.reason === 'unsupported' ? 'Les rappels fonctionnent dans l’application iPhone ou Android, pas dans le navigateur.' : 'Permission refusée : aucun rappel ne sera envoyé.']); return; }
    if (!(await onSettings({ reminders: true }))) { setMsg(['error', 'Réglage non enregistré.']); return; }
    const r = await scheduleReviewReminder(data, Date.now());
    setMsg(['success', r.scheduled ? 'Rappel prévu le ' + new Date(r.at).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + ' (jamais entre 21 h et 8 h).' : 'Rien à revoir pour l’instant : aucun rappel programmé.']);
  }
  return <>
    {stats && <Card variant="bento">
      <Eyebrow>Mémoire · FSRS</Eyebrow>
      <Headline>{stats.total ? stats.total + ' carte' + (stats.total > 1 ? 's' : '') + ' issues de tes erreurs' : 'Aucune carte pour l’instant'}</Headline>
      <Muted>{stats.total ? `${stats.due} à revoir maintenant` + (stats.backlog > stats.due ? ` (${stats.backlog - stats.due} en attente : limite du jour ou vérification proche)` : '') + ` · ${stats.reviewedToday} révisée(s) sur 24 h` + (stats.retentionEstimate != null ? ` · rétention estimée ${Math.round(stats.retentionEstimate * 100)} % sur ${stats.retentionSample} cartes` : stats.retentionSample > 0 ? ' · rétention estimée après 5 cartes révisées' : '') : 'Chaque erreur réelle et chaque point réparé créent une carte, révisée au bon moment.'}</Muted>
      {stats.total > 0 && stats.retentionEstimate != null && <Meter value={Math.round(stats.retentionEstimate * 100)} max={100} label="Rétention estimée par FSRS (modèle, pas une note)" />}
      {Platform.OS === 'web' ? <Muted>Les rappels de révision existent dans l’application iPhone ou Android, pas dans le navigateur.</Muted> : <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button title={stats.reminders ? 'Rappels activés' : 'Activer les rappels'} onPress={() => reminders(true)} disabled={busy} />
        <Button title="Désactiver les rappels" variant="ghost" onPress={() => reminders(false)} disabled={busy} />
      </View>}
    </Card>}
    <Card>
      <Eyebrow>Mes données</Eyebrow>
      <Headline>{'Stockées sur cet appareil · ' + kB(inv.totalBytes)}</Headline>
      <Muted>{inv.storedOn + ' Première activité : ' + day(inv.firstActivityAt) + ' · dernière : ' + day(inv.lastActivityAt) + '.'}</Muted>
      {inv.categories.map(c => <View key={c.key} style={{ gap: 2 }}><Body style={{ fontWeight: '700' }}>{c.label}<Mono>{'  ' + c.count + ' · ' + kB(c.bytes)}</Mono></Body><Muted>{c.description}</Muted></View>)}
    </Card>
    {analysis.length > 0 && <Card variant="bento">
      <Eyebrow>Analyse de tes réponses</Eyebrow>
      {analysis.map(r => <View key={r.topic} style={{ gap: 2 }}>
        <Body style={{ fontWeight: '700' }}>{r.point}</Body>
        <Muted>{`${r.correct}/${r.answers} justes (${r.autonomousCorrect} en autonomie, ${r.assisted} aidée·s) · différées ${r.delayedCorrect}/${r.delayed}` + (r.transfers ? ` · ${r.transfers} transfert(s)` : '')}</Muted>
        {r.note && <Muted>{r.note}</Muted>}
      </View>)}
    </Card>}
    <Card>
      <Eyebrow>Export · droit d’accès et de portabilité</Eyebrow>
      <Muted>Un fichier JSON lisible avec tout ce qui est stocké, l’inventaire et l’analyse ci-dessus.</Muted>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: photos }} accessibilityLabel="Inclure les photos de cours dans l’export" onPress={() => setPhotos(v => !v)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Body>{(photos ? '☑ ' : '☐ ') + 'Inclure les photos de cours'}</Body>
      </Pressable>
      <Button title="Exporter mes données" variant="primary" onPress={doExport} disabled={busy} />
      {msg && <Notice tone={msg[0]}>{msg[1]}</Notice>}
    </Card>
    <Button variant="danger" title="Effacer les données locales" onPress={onErase} disabled={busy} />
  </>;
}
