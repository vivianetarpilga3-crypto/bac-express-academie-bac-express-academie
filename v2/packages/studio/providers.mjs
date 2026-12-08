// Providers for what needs an AI or an external media service (audio, video, lesson from
// photos, OCR). The default provider is `unavailable`: it returns an explicit Resource with
// the reason and the prerequisites — never simulated output. A future AI provider's output
// must pass validateResource, a provenance check, the math re-audit, and is downgraded to
// 'needs_review' by default.
import { auditItem } from '../math-engine/audit.mjs';
import { AI_PROVIDERS, CAPABILITIES, assertInScope, collectQuestions, resourceId, validateResource, validateSource, generatorId } from './model.mjs';

export const UNAVAILABLE_GENERATOR = generatorId('unavailable', '1.0.0');
export const CAPABILITY_INFO = {
  ocr: { label: 'Lecture des photos de cours (OCR)', requires: ['api_key', 'budget', 'consent'], reason: 'Aucun service de lecture d’image n’est configuré : la photo n’est pas lue automatiquement.' },
  lesson_from_photo: { label: 'Leçon à partir de photos de cours', requires: ['api_key', 'budget', 'consent', 'source_confirmation'], reason: 'Aucune IA n’est configurée pour rédiger une leçon à partir de tes photos.' },
  excerpt_understanding: { label: 'Analyse d’un extrait de cours', requires: ['api_key', 'budget', 'consent', 'source_confirmation'], reason: 'Aucune IA n’est configurée pour exploiter ton extrait de cours.' },
  podcast_audio: { label: 'Podcast audio', requires: ['api_key', 'budget', 'consent'], reason: 'Aucun service de synthèse vocale n’est configuré : seul le script texte est produit.' },
  video_render: { label: 'Vidéo', requires: ['api_key', 'budget', 'consent'], reason: 'Aucun service de rendu vidéo n’est configuré : seul le storyboard texte est produit.' },
};

export function unavailableMedia(capability) {
  const info = CAPABILITY_INFO[capability];
  if (!info) throw new Error('Capacité inconnue : ' + capability);
  return { status: 'unavailable', capability, reason: info.reason, requires: [...info.requires] };
}

/** Explicit 'unavailable' Resource. `capability` may be null for a content gap (no item). */
export function unavailableResource({ source, type, inputsHash, now, capability = null, reason = null }) {
  const info = capability ? CAPABILITY_INFO[capability] : null;
  if (capability && !info) throw new Error('Capacité inconnue : ' + capability);
  return validateResource({
    id: resourceId(source.id, type, inputsHash), type, ref: { ...source.ref }, sourceId: source.id,
    provenance: { generator: UNAVAILABLE_GENERATOR, createdAt: now, inputsHash }, status: 'unavailable',
    content: { capability, reason: reason || info.reason, requires: info ? [...info.requires] : [] }, reviewNotes: [],
  });
}

export const createRegistry = () => ({ providers: {} });

/** Returns a new registry. Provider = {id:'ai:<openai|anthropic|gemini>', produce: async request => Resource|JSON}. */
export function registerProvider(registry, capability, provider) {
  if (!CAPABILITIES.includes(capability)) throw new Error('Capacité inconnue : ' + capability);
  const m = /^ai:([a-z]+)$/.exec(provider?.id || '');
  if (!m || !AI_PROVIDERS.includes(m[1]) || typeof provider.produce !== 'function') throw new Error('Fournisseur invalide');
  return { providers: { ...(registry?.providers || {}), [capability]: { id: provider.id, produce: provider.produce } } };
}
export const providerFor = (registry, capability) => registry?.providers?.[capability] || null;

/**
 * Validate an external provider's output against what was requested. Throws on any
 * mismatch; returns a Resource whose status is at best 'needs_review'.
 */
export function acceptProviderOutput(raw, expected, providerId) {
  const r = typeof raw === 'string' ? (raw.length > 200000 ? (() => { throw new Error('Réponse trop longue'); })() : JSON.parse(raw)) : raw;
  if (!r || typeof r !== 'object') throw new Error('Réponse du fournisseur invalide');
  const notes = Array.isArray(r.reviewNotes) ? r.reviewNotes : [];
  const candidate = { ...r, status: r.status === 'unavailable' ? 'unavailable' : 'needs_review', reviewNotes: [...notes, 'Produit par ' + providerId + ' : à relire avant usage.'].slice(-20) };
  validateResource(candidate);
  if (candidate.provenance.generator !== providerId) throw new Error('Provenance du fournisseur incohérente');
  if (candidate.sourceId !== expected.sourceId || candidate.type !== expected.type || candidate.provenance.inputsHash !== expected.inputsHash) throw new Error('Réponse hors demande');
  if (candidate.ref.subject !== expected.ref.subject || candidate.ref.chapter !== expected.ref.chapter || candidate.ref.topic !== expected.ref.topic) throw new Error('Réponse hors notion confirmée');
  if (candidate.id !== resourceId(expected.sourceId, expected.type, expected.inputsHash)) throw new Error('Identifiant non conforme');
  for (const q of collectQuestions(candidate)) {
    if (q.origin !== 'ai') throw new Error('Origine de question falsifiée');
    const a = auditItem(q);
    // Recognised items must match the deterministic recomputation; never trust the provider's own audit.
    if (a.recognised !== q.audit.recognised || a.ok !== q.audit.ok || (a.recognised && !a.ok)) throw new Error('Question refusée par l’auditeur : ' + q.id);
  }
  return candidate;
}

/** Ask a registered provider; without one, return the explicit unavailable Resource. */
export async function requestProvider(registry, capability, { source, type, context, now, inputsHash }) {
  validateSource(source);
  assertInScope(source.ref, context);
  if (!source.confirmedByStudent) throw new Error('Source non confirmée par l’élève');
  const p = providerFor(registry, capability);
  if (!p) return unavailableResource({ source, type, inputsHash, now, capability });
  const expected = { sourceId: source.id, type, inputsHash, ref: { ...source.ref } };
  const raw = await p.produce(Object.freeze({ capability, type, ref: { ...source.ref }, sourceId: source.id, inputsHash, createdAt: now }));
  return acceptProviderOutput(raw, expected, p.id);
}
