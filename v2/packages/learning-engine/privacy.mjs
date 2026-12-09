// Personal data: inventory, learning analysis and portable export (GDPR art. 15 & 20).
// Everything is computed from the data actually stored on the device; nothing is
// inferred about the student beyond counts and dates.
import { lookup } from './chapter-lock.mjs';

export const EXPORT_FORMAT = 'bac-express-export';
export const EXPORT_VERSION = 1;
const bytes = v => (v === undefined ? 0 : new TextEncoder().encode(JSON.stringify(v)).length);

const CATEGORIES = [
  ['lockedContext', 'Point d’arrêt confirmé', 'Matière, chapitre et dernier point étudié que tu as choisis.', s => (s.lockedContext ? 1 : 0)],
  ['coursePreview', 'Photos de cours', 'Aperçus des pages que tu as importées, gardés sur cet appareil uniquement.', s => (Array.isArray(s.coursePreview?.uris) ? s.coursePreview.uris.length : s.coursePreview ? 1 : 0)],
  ['attempts', 'Réponses', 'Chaque réponse donnée en séance ou en vérification, avec la date et si une aide a été vue.', s => (s.attempts || []).length],
  ['repairs', 'Réparations', 'État des points réparés et dates des prochaines vérifications.', s => Object.keys(s.repairs || {}).length + Object.keys(s.extendedRepairs || {}).length],
  ['events', 'Journal', 'Actions enregistrées (séance terminée, vérification faite).', s => (s.events || []).length],
  ['transfers', 'Exercices de transfert', 'Variantes faites et erreurs types repérées.', s => (s.transfers || []).length],
  ['physicsTransfers', 'Transferts de physique', 'Réponses libres aux exercices de physique et erreurs repérées.', s => (s.physicsTransfers || []).length],
  ['memory', 'Cartes de mémorisation', 'Cartes créées à partir de tes erreurs et historique de révision.', s => Object.keys(s.memory?.cards || {}).length],
  ['studio', 'Studio', 'Supports générés à partir de ton cours, avec leur provenance.', s => Object.keys(s.studio?.resources || {}).length],
  ['rescueDraft', 'Séance en cours', 'Étape atteinte dans une séance non terminée.', s => (s.rescueDraft ? 1 : 0)],
  ['resume', 'Point de reprise', 'Dernière activité interrompue, pour reprendre au même endroit.', s => (s.resume ? 1 : 0)],
];

/** What is stored, how much, since when. */
export function dataInventory(state) {
  const dates = [...(state.attempts || []), ...(state.events || []), ...(state.transfers || []), ...(state.physicsTransfers || []), ...(state.memory?.reviews || [])].map(x => x?.at).filter(Number.isFinite);
  const categories = CATEGORIES.map(([key, label, description, count]) => ({ key, label, description, count: count(state), bytes: bytes(state[key]) }))
    .filter(c => c.count > 0);
  return {
    categories,
    totalBytes: bytes(state),
    firstActivityAt: dates.length ? Math.min(...dates) : null,
    lastActivityAt: dates.length ? Math.max(...dates) : null,
    storedOn: 'Cet appareil uniquement (aucune synchronisation, aucun serveur).',
  };
}

/** Learning analysis per topic, from real answers only. */
export function learningAnalysis(state) {
  const by = {};
  for (const a of state.attempts || []) {
    if (!a || typeof a !== 'object') continue;
    const r = (by[a.topic] ||= { topic: a.topic, answers: 0, correct: 0, autonomousCorrect: 0, assisted: 0, delayed: 0, delayedCorrect: 0, lastAt: null });
    r.answers++; if (a.correct) r.correct++; if (a.correct && a.autonomous) r.autonomousCorrect++; if (a.assisted) r.assisted++;
    if (a.phase === 'delayed') { r.delayed++; if (a.correct) r.delayedCorrect++; }
    r.lastAt = Math.max(r.lastAt ?? 0, a.at || 0) || null;
  }
  for (const t of [...(state.transfers || []), ...(state.physicsTransfers || [])]) {
    if (!t || typeof t !== 'object') continue;
    const r = (by[t.topic] ||= { topic: t.topic, answers: 0, correct: 0, autonomousCorrect: 0, assisted: 0, delayed: 0, delayedCorrect: 0, lastAt: null });
    r.transfers = (r.transfers || 0) + 1; if (t.misconception) (r.misconceptions ||= {})[t.misconception] = (r.misconceptions[t.misconception] || 0) + 1;
    r.lastAt = Math.max(r.lastAt ?? 0, t.at || 0) || null;
  }
  return Object.values(by).map(r => ({ ...r, point: lookup(r.topic)?.point || r.topic, note: r.delayed ? null : 'Aucune vérification différée : rien n’est encore prouvé sur ce point.' }))
    .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
}

/** Portable JSON export. Photos are opt-in (includePhotos: true). */
export function exportData(state, { now, includePhotos = false, appVersion = '0.12.0-infinity' } = {}) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  const data = JSON.parse(JSON.stringify(state));
  if (!includePhotos && data.coursePreview) {
    data.coursePreview = { omitted: true, reason: 'Photos exclues de cet export à ta demande.' };
  }
  return {
    format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: new Date(now).toISOString(), appVersion,
    inventory: dataInventory(state), analysis: learningAnalysis(state), data,
  };
}

/** Strict validation of an export file (for a future import). */
export function validateExport(doc) {
  if (!doc || doc.format !== EXPORT_FORMAT) throw new Error('Fichier non reconnu');
  if (doc.version !== EXPORT_VERSION) throw new Error('Version d’export non prise en charge');
  const d = doc.data;
  if (!d || d.schema !== 3 || !Array.isArray(d.attempts) || !Array.isArray(d.events) || typeof d.repairs !== 'object') throw new Error('Données incompatibles');
  return true;
}

export const exportFileName = now => `bac-express-donnees-${new Date(now).toISOString().slice(0, 10)}.json`;
