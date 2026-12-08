// Studio API: one source -> many resources, plus the persistent state.studio store
// ({sources:{}, resources:{}}) with explicit caps and cascade deletion (traceability).
import { RESOURCE_TYPES, assertInScope, createCatalogSource, validateResource, validateSource } from './model.mjs';
import { runTransformer, guard, inputsHashFor } from './transformers.mjs';
import { unavailableResource } from './providers.mjs';
import { hashOf } from './hash.mjs';

export const MAX_SOURCES = 12;
export const MAX_RESOURCES = 120;
const fail = m => { throw new Error(m); };

/** Capability an external provider would need for a non-catalogue source. */
const capabilityFor = (source, type) => source.kind === 'photo' ? (type === 'lesson' ? 'lesson_from_photo' : 'ocr') : 'excerpt_understanding';

/**
 * transform(source, type, {context, now, seed, until}) -> validated Resource.
 * Catalogue sources run the deterministic transformers. Photo / excerpt sources need an
 * external provider: without one the Resource is explicitly 'unavailable' (no fake output).
 */
export function transform(source, type, { context, now, seed = 1, until = null } = {}) {
  if (!RESOURCE_TYPES.includes(type)) fail('Type de support inconnu : ' + type);
  validateSource(source);
  if (source.kind === 'catalog') return runTransformer(type, source, { context, now, seed, until });
  const { scope } = assertInScope(source.ref, context);
  if (!source.confirmedByStudent) fail('Source non confirmée par l’élève');
  if (!Number.isSafeInteger(now) || now < 0) fail('Date invalide');
  const inputsHash = hashOf({ sourceId: source.id, sourceHash: source.provenance.hash, type, capability: capabilityFor(source, type), scope });
  return unavailableResource({ source, type, inputsHash, now, capability: capabilityFor(source, type) });
}

export function transformAll(source, opts = {}) {
  return Object.fromEntries(RESOURCE_TYPES.map(type => [type, transform(source, type, opts)]));
}

/** Convenience for the UI: catalogue source of the confirmed stop point + all nine resources. */
export function buildStudio(context, { now, seed = 1, until = null } = {}) {
  const source = createCatalogSource(context, now);
  return { source, resources: transformAll(source, { context, now, seed, until }) };
}

// ---------- persistent state ----------
export const emptyStudio = () => ({ sources: {}, resources: {} });

export function validateStudio(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st) || Object.keys(st).length !== 2 || !st.sources || !st.resources || typeof st.sources !== 'object' || typeof st.resources !== 'object') fail('Studio : état invalide');
  const sources = Object.entries(st.sources), resources = Object.entries(st.resources);
  if (sources.length > MAX_SOURCES || resources.length > MAX_RESOURCES) fail('Studio : plafond dépassé');
  for (const [id, s] of sources) if (validateSource(s).id !== id) fail('Studio : clé de source incohérente');
  for (const [id, r] of resources) {
    if (validateResource(r).id !== id) fail('Studio : clé de support incohérente');
    const s = st.sources[r.sourceId];
    if (!s) fail('Studio : support orphelin');
    if (s.ref.subject !== r.ref.subject || s.ref.chapter !== r.ref.chapter || s.ref.topic !== r.ref.topic) fail('Studio : support incohérent avec sa source');
  }
  return st;
}

export function addSource(studio, source) {
  const st = studio || emptyStudio();
  validateSource(source);
  if (st.sources[source.id]) return st;
  if (Object.keys(st.sources).length >= MAX_SOURCES) fail('Studio plein : supprime une source avant d’en ajouter une.');
  return { sources: { ...st.sources, [source.id]: source }, resources: { ...st.resources } };
}

/** Save (or replace) a resource; its source must already be stored. */
export function saveResource(studio, resource) {
  const st = studio || emptyStudio();
  validateResource(resource);
  const s = st.sources[resource.sourceId];
  if (!s) fail('Source du support absente : ajoute la source d’abord.');
  if (s.ref.topic !== resource.ref.topic || s.ref.chapter !== resource.ref.chapter || s.ref.subject !== resource.ref.subject) fail('Support incohérent avec sa source');
  if (!st.resources[resource.id] && Object.keys(st.resources).length >= MAX_RESOURCES) fail('Studio plein : supprime une source et ses supports.');
  return { sources: { ...st.sources }, resources: { ...st.resources, [resource.id]: resource } };
}

/** Delete a source and every resource derived from it. */
export function removeSource(studio, sourceId) {
  const st = studio || emptyStudio();
  if (!st.sources[sourceId]) fail('Source inconnue');
  const sources = { ...st.sources }; delete sources[sourceId];
  const resources = Object.fromEntries(Object.entries(st.resources).filter(([, r]) => r.sourceId !== sourceId));
  return { sources, resources };
}

export const resourcesOf = (studio, sourceId) => Object.values(studio?.resources || {}).filter(r => r.sourceId === sourceId);

/** Apply a studio update to the app state (state.studio). */
export const withStudio = (state, fn) => ({ ...state, studio: validateStudio(fn(state.studio || emptyStudio())) });

export { guard, inputsHashFor };
export { supportState, createCatalogSource, createPhotoSource, createExcerptSource, validateResource, validateSource, RESOURCE_TYPES } from './model.mjs';
export { createRegistry, registerProvider, requestProvider, acceptProviderOutput, CAPABILITY_INFO } from './providers.mjs';
