// BAC EXPRESS — Laboratoire. Course Lock for interactive objects: the confirmed stop point
// selects the relevant objects; nothing outside the confirmed chapter is offered as
// programme work. Free exploration objects are listed separately and flagged as uncounted.
import { confirmContext, scopedTopics } from '../learning-engine/chapter-lock.mjs';

/** Objects per topic. props are passed to the component (pure data, no functions). */
const BY_TOPIC = {
  tangent: [{ id: 'tangent', component: 'TangentExplorer', title: 'Tangente au doigt', props: { mode: 'tangent' } }],
  power: [{ id: 'derivative-power', component: 'TangentExplorer', title: 'Dérivée d’une puissance', props: { mode: 'derivative', preset: 'power' } }],
  sum: [{ id: 'derivative-sum', component: 'TangentExplorer', title: 'Dérivée d’une somme', props: { mode: 'derivative', preset: 'sum' } }],
  image: [{ id: 'image', component: 'TangentExplorer', title: 'Lire une image sur la courbe', props: { mode: 'image' } }],
  sign: [{ id: 'sign', component: 'SignVariationTable', title: 'Tableau de signes', props: { mode: 'sign' } }],
  variation: [{ id: 'variation', component: 'SignVariationTable', title: 'Tableau de variations', props: { mode: 'variation' } }],
  arith: [{ id: 'arith', component: 'SequencePlot', title: 'Suite arithmétique', props: { kind: 'arith' } }],
  geo: [{ id: 'geo', component: 'SequencePlot', title: 'Suite géométrique', props: { kind: 'geo' } }],
  // Kinematics: the visible prefix of the chapter decides. The projectile (parabolic motion,
  // second law in a uniform field) is beyond this chapter: never offered as course work
  // (review 2026-12-09, M3); acceleration is explored as a vector quantity.
  position: [{ id: 'vectors', component: 'VectorPlayground', title: 'Vecteurs du plan', props: {} }],
  velocity: [{ id: 'vectors', component: 'VectorPlayground', title: 'Vecteurs du plan', props: {} }],
  uniform: [{ id: 'vectors', component: 'VectorPlayground', title: 'Vecteurs du plan', props: {} }],
  acceleration: [{ id: 'vectors', component: 'VectorPlayground', title: 'Vecteurs du plan', props: {} }],
  uniform_accel: [{ id: 'vectors', component: 'VectorPlayground', title: 'Vecteurs du plan', props: {} }],
};

/** Objects not yet tied to a stop point: discovery only, never counted as progress. */
export const FREE_EXPLORE = [
  { id: 'integral', subject: 'maths', component: 'IntegralArea', title: 'Aire et intégrale', props: {} },
  { id: 'probability', subject: 'maths', component: 'ProbabilityTree', title: 'Arbre pondéré', props: {} },
  { id: 'ode', subject: 'maths', component: 'OdeEuler', title: 'Équation y′ = ay + b', props: {} },
  { id: 'titration', subject: 'physics', component: 'TitrationCurve', title: 'Titrage acide fort / base forte', props: {} },
  { id: 'projectile-energy', subject: 'physics', component: 'ProjectileLab', title: 'Projectile et énergies', props: { showEnergy: true } },
].map(o => ({ ...o, free: true, counted: false }));

export const FREE_LABEL = 'Hors de ton point d’arrêt : découverte, non comptée';

/**
 * Objects for a confirmed context. Throws (via confirmContext) on an unconfirmed or
 * inconsistent context. Only topics in the visible prefix of the confirmed chapter count.
 */
export function labObjectsFor(context) {
  const c = confirmContext(context);
  const seen = new Set(), out = [];
  for (const topic of scopedTopics(c)) for (const o of BY_TOPIC[topic] || []) {
    if (seen.has(o.id)) continue;
    seen.add(o.id);
    out.push({ ...o, topic, chapter: c.chapter, free: false, counted: true });
  }
  return out;
}

/**
 * Free exploration (shown only after the student explicitly asks): same subject as the
 * confirmed context only — zero mixing — and nothing at all without a confirmed context.
 */
export function freeObjectsFor(context) {
  if (!context) return [];
  const c = confirmContext(context);
  const linked = new Set(labObjectsFor(c).map(o => o.component + ':' + JSON.stringify(o.props)));
  return FREE_EXPLORE.filter(o => o.subject === c.subject && !linked.has(o.component + ':' + JSON.stringify(o.props)));
}
