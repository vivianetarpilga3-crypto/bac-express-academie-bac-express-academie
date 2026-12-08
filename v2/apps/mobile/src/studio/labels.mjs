// Pure helpers for StudioPanel (testable under Node).
export const STUDIO_LABELS = { lesson: 'Leçon', sheet: 'Fiche', flashcards: 'Cartes mémoire', quiz: 'Quiz', exercise: 'Exercice', mock_exam: 'Examen blanc', podcast: 'Podcast', video: 'Vidéo', revision_plan: 'Plan de révision' };
export const STATE_LABELS = { ready: 'Prêt', script_only: 'Script seulement', needs_review: 'À relire', unavailable: 'Indisponible' };
export const PREREQUISITE_LABELS = { api_key: 'clé API', budget: 'budget validé', consent: 'consentement', source_confirmation: 'confirmation de la source' };
const DAY = 86400000;
/** Target date (UTC, AAAA-MM-JJ) `days` days after `now`, inclusive of today. */
export const planHorizon = (now, days) => new Date((Math.floor(now / DAY) + days - 1) * DAY).toISOString().slice(0, 10);
export function provenanceLines(r, source) {
  return [
    'Provenance · générateur ' + r.provenance.generator,
    'Source ' + source.provenance.origin + ' · ' + r.sourceId,
    'Entrées ' + r.provenance.inputsHash.slice(0, 16) + ' · créé le ' + new Date(r.provenance.createdAt).toISOString().slice(0, 10),
    ...r.reviewNotes,
  ];
}
