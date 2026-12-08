// BAC EXPRESS — Physics engine: seeded free-response transfer items (value + unit)
// for the kinematics points of the course (position, velocity, acceleration, uniform,
// uniform_accel). Every item is re-verified by the independent auditor before it is
// returned; a failed audit throws instead of serving a wrong answer key.
import { Poly, rat } from '../math-engine/poly.mjs';
import { rng } from '../math-engine/generator.mjs';
import { formatNumber as fmt, formatQuantity, formatUnit, parseUnit } from './units.mjs';
import { checkQuantity } from './quantity.mjs';
import { auditPhysics } from './audit.mjs';

const pick = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const nonZero = (r, lo, hi) => { let v = 0; while (v === 0) v = pick(r, lo, hi); return v; };
const choose = (r, list) => list[pick(r, 0, list.length - 1)];
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = n => [...String(n)].map(c => SUP[c]).join('');
const paren = v => (v < 0 ? `(${fmt(v)})` : fmt(v));

/** "2t^3-4t^2+3t+1" -> "2t³ − 4t² + 3t + 1". */
function polyText(p) {
  return Poly.str(p, 't').replace(/\^(\d+)/g, (_, d) => sup(d)).replace(/-/g, '−').replace(/(?!^)([+−])/g, ' $1 ');
}
/** Substitution line for a polynomial with integer coefficients: "6×2² − 8×2 + 3". */
function substitution(p, t0) {
  return [...p.entries()].sort((a, b) => b[0] - a[0]).map(([k, c], i) => {
    const v = Number(c.n), abs = Math.abs(v);
    const body = k === 0 ? `${abs}` : k === 1 ? `${abs}×${t0}` : `${abs}×${t0}${sup(k)}`;
    return i === 0 ? (v < 0 ? '−' : '') + body : ` ${v < 0 ? '−' : '+'} ${body}`;
  }).join('');
}
const polyOf = coeffs => new Map(coeffs.map((c, k) => [k, rat(c)]).filter(([, c]) => c.n !== 0n));
const evalAt = (coeffs, t) => coeffs.reduce((s, c, k) => s + c * t ** k, 0);

/** Typical errors detected from the value or from the checkQuantity status. */
export const PHYS_MISCONCEPTIONS = {
  'not-derived': { label: 'Grandeur non dérivée', repair: 'On demande la dérivée : dérive d’abord l’expression, puis remplace t par la date donnée.' },
  'coefficient-dropped': { label: 'Coefficient de dérivation oublié', repair: 'La dérivée de a·tⁿ est n·a·tⁿ⁻¹ : l’exposant passe devant et multiplie le coefficient.' },
  'constant-kept': { label: 'Constante conservée', repair: 'La dérivée d’une constante est nulle : elle disparaît.' },
  'components-added': { label: 'Composantes additionnées', repair: 'La norme n’est pas la somme des coordonnées : OM = √(x² + y²).' },
  'sqrt-forgotten': { label: 'Racine carrée oubliée', repair: 'x² + y² donne OM² (en m²) : prends la racine carrée pour obtenir OM en m.' },
  'squares-subtracted': { label: 'Carrés soustraits', repair: 'Dans un repère orthonormé, OM² = x² + y² : les carrés s’additionnent, quels que soient les signes.' },
  'kmh-not-converted': { label: 'Vitesse laissée en km/h', repair: 'Avant de calculer avec des secondes, convertis : v (m·s⁻¹) = v (km/h) ÷ 3,6.' },
  'time-not-converted': { label: 'Durée laissée en minutes', repair: '1 min = 60 s : convertis la durée en secondes avant de diviser.' },
  'delta-v-only': { label: 'Division par Δt oubliée', repair: 'aₓ = Δvₓ / Δt : divise la variation de vitesse par la durée écoulée.' },
  'v-over-t': { label: 'vₓ / t au lieu de Δvₓ / Δt', repair: 'L’accélération utilise des variations : aₓ = (vₓ₂ − vₓ₁) / (t₂ − t₁).' },
  'sign-reversed': { label: 'Variation calculée à l’envers', repair: 'Une variation se calcule « final − initial » : Δvₓ = vₓ₂ − vₓ₁.' },
  'missing-unit': { label: 'Unité absente', repair: 'Une grandeur physique s’écrit valeur + unité, par exemple « 6 m·s⁻¹ ».' },
  'wrong-dimension': { label: 'Unité incompatible avec la grandeur', repair: 'Vérifie la grandeur demandée et son unité SI.' },
  'kmh-ms': { label: 'Confusion km/h et m·s⁻¹', repair: '1 m·s⁻¹ = 3,6 km/h : pour passer de km/h à m·s⁻¹, divise par 3,6 ; dans l’autre sens, multiplie.' },
  'time-units': { label: 'Unités de durée non converties', repair: '1 min = 60 s et 1 h = 3 600 s : convertis avant de calculer.' },
  'prefix': { label: 'Erreur de puissance de 10', repair: 'Revois les préfixes : 1 km = 10³ m, 1 g = 10⁻³ kg, 1 mL = 10⁻³ L.' },
  'conversion-error': { label: 'Erreur de conversion', repair: 'Convertis toutes les données en unités SI avant de calculer.' },
  'asked-unit': { label: 'Unité demandée non respectée', repair: 'Ta valeur est juste, mais l’énoncé impose une unité : convertis ton résultat.' },
  'wrong-value': { label: 'Valeur incorrecte', repair: 'Reprends le calcul étape par étape.' },
  'unreadable': { label: 'Réponse illisible', repair: 'Écris un nombre suivi d’une unité, par exemple « 2,5 m·s⁻² ».' },
};
const mc = (id, value) => ({ id, ...PHYS_MISCONCEPTIONS[id], value });

function derivativeItem(r, { of, what, unit }) {
  const deg = pick(r, 2, 3);
  const c = [pick(r, -10, 10), pick(r, -9, 9), nonZero(r, -5, 5), deg === 3 ? nonZero(r, -3, 3) : 0];
  const t0 = pick(r, 1, 5), f = polyOf(c), d = Poly.derive(f);
  const value = c.reduce((s, a, k) => (k ? s + k * a * t0 ** (k - 1) : s), 0);
  const notDerived = evalAt(c, t0), dropped = c.reduce((s, a, k) => (k ? s + a * t0 ** (k - 1) : s), 0);
  const name = of === 'x' ? 'x' : 'vₓ';
  return {
    prompt: `Dans un repère fixe, ${of}(t) = ${polyText(f)} (SI). Calcule ${what} à la date t = ${t0} s.`,
    expected: { value, unit },
    explanation: `${what}(t) = d${name}/dt = ${polyText(d)}, donc ${what}(${t0}) = ${substitution(d, t0)} = ${formatQuantity(value, unit)}.`,
    hint: `Dérive ${of}(t) terme à terme (la dérivée de a·tⁿ est n·a·tⁿ⁻¹), puis remplace t par ${t0} s. Unité : ${unit}.`,
    specific: [mc('not-derived', notDerived), mc('coefficient-dropped', dropped), ...(c[0] ? [mc('constant-kept', value + c[0])] : [])],
  };
}

const MOVERS = [['Un coureur', 'il', [3, 4, 5]], ['Un cycliste', 'il', [5, 6, 7, 8, 10]], ['Une voiture', 'elle', [10, 15, 20, 25, 30]],
  ['Un train', 'il', [20, 25, 30, 40, 50]], ['Un drone', 'il', [8, 10, 12, 15]], ['Une péniche', 'elle', [2, 3, 4, 5]], ['Une trottinette', 'elle', [4, 5, 6, 7]]];

const BUILDERS = {
  velocity: r => derivativeItem(r, { of: 'x', what: 'vₓ', unit: 'm·s⁻¹' }),
  acceleration: r => derivativeItem(r, { of: 'vₓ', what: 'aₓ', unit: 'm·s⁻²' }),
  position(r) {
    const x = nonZero(r, -20, 20), y = nonZero(r, -20, 20), n2 = x * x + y * y, root = Math.round(Math.sqrt(n2));
    const exact = root * root === n2, value = exact ? root : Math.round(Math.sqrt(n2) * 10) / 10;
    // a rounded root shown as an integer ("≈ 21 m") would hide the rounding: draw again
    if (!exact && Number.isInteger(value)) return { reject: true };
    const diff = Math.abs(x * x - y * y);
    return {
      prompt: `Dans un repère orthonormé d’origine O, le point M a pour coordonnées (${fmt(x)} m ; ${fmt(y)} m). Calcule la norme OM du vecteur position (arrondie à 0,1 m près si nécessaire).`,
      expected: { value, unit: 'm' },
      explanation: `OM = √(x² + y²) = √(${paren(x)}² + ${paren(y)}²) = √${n2} ${exact ? '=' : '≈'} ${formatQuantity(value, 'm')}.`,
      hint: 'Dans un repère orthonormé, OM = √(x² + y²) : élève chaque coordonnée au carré, additionne, puis prends la racine.',
      specific: [mc('components-added', Math.abs(x) + Math.abs(y)), mc('sqrt-forgotten', n2), ...(diff ? [mc('squares-subtracted', Math.round(Math.sqrt(diff) * 10) / 10)] : [])],
    };
  },
  uniform(r) {
    const [who, pron, speeds] = choose(r, MOVERS), v = choose(r, speeds), kmh = (v * 18) / 5;
    const variant = pick(r, 0, 2);
    if (variant === 0) {
      const tm = choose(r, [2, 3, 5, 6, 10, 12, 15, 20, 30, 40, 45]), d = v * tm * 60, unit = choose(r, ['m', 'km']);
      const value = unit === 'm' ? d : d / 1000;
      return {
        prompt: `${who} se déplace en mouvement rectiligne uniforme à ${fmt(kmh)} km/h pendant ${tm} min. Quelle distance parcourt-${pron} ? Donne le résultat en ${unit}.`,
        expected: { value, unit }, askedUnit: true,
        explanation: `En mouvement rectiligne uniforme, d = v × Δt avec v = ${fmt(kmh)} ÷ 3,6 = ${fmt(v)} m·s⁻¹ et Δt = ${tm} min = ${tm * 60} s : d = ${fmt(v)} × ${tm * 60} = ${formatQuantity(d, 'm')}${unit === 'km' ? ` = ${formatQuantity(value, 'km')}` : ''}.`,
        hint: 'd = v × Δt, avec v en m·s⁻¹ (divise les km/h par 3,6) et Δt en s.',
        specific: [mc('kmh-not-converted', kmh * tm * 60), mc('time-not-converted', v * tm)],
      };
    }
    if (variant === 1) {
      const tm = choose(r, [5, 10, 12, 15, 20, 30, 40, 45, 60]), d = v * tm * 60, unit = choose(r, ['m·s⁻¹', 'km·h⁻¹']);
      const value = unit === 'm·s⁻¹' ? v : kmh;
      return {
        prompt: `${who} parcourt ${fmt(d / 1000)} km en ${tm} min en mouvement rectiligne uniforme. Quelle est sa vitesse ? Donne le résultat en ${unit}.`,
        expected: { value, unit }, askedUnit: true,
        explanation: `v = d / Δt = ${fmt(d)} m ÷ ${tm * 60} s = ${formatQuantity(v, 'm·s⁻¹')}${unit === 'km·h⁻¹' ? ` = ${fmt(v)} × 3,6 = ${formatQuantity(kmh, 'km·h⁻¹')}` : ''}.`,
        hint: 'v = d / Δt : convertis d en m et Δt en s ; 1 m·s⁻¹ = 3,6 km·h⁻¹.',
        specific: [mc('time-not-converted', v * 60)],
      };
    }
    const ts = choose(r, [30, 40, 50, 60, 90, 120, 150, 180, 240, 300]), d = v * ts, unit = ts % 60 === 0 && r() < 0.5 ? 'min' : 's';
    const value = unit === 's' ? ts : ts / 60;
    return {
      prompt: `${who} se déplace en mouvement rectiligne uniforme à ${fmt(kmh)} km/h. Quelle durée lui faut-il pour parcourir ${fmt(d)} m ? Donne le résultat en ${unit}.`,
      expected: { value, unit }, askedUnit: true,
      explanation: `Δt = d / v avec v = ${fmt(kmh)} ÷ 3,6 = ${fmt(v)} m·s⁻¹ : Δt = ${fmt(d)} ÷ ${fmt(v)} = ${formatQuantity(ts, 's')}${unit === 'min' ? ` = ${formatQuantity(value, 'min')}` : ''}.`,
      hint: 'Δt = d / v, avec d en m et v en m·s⁻¹ (divise les km/h par 3,6).',
      specific: [mc('kmh-not-converted', d / kmh)],
    };
  },
  uniform_accel(r) {
    const s = r() < 0.5 ? -1 : 1, a = (s * pick(r, 1, 12)) / 2, v1 = s * pick(r, 0, 10), t1 = pick(r, 0, 4), dt = pick(r, 1, 5), t2 = t1 + dt;
    const v2 = v1 + a * dt;
    return {
      prompt: `Sur une droite orientée, un mobile est en mouvement rectiligne uniformément accéléré. Sa vitesse vaut vₓ = ${fmt(v1)} m·s⁻¹ à t₁ = ${t1} s et vₓ = ${fmt(v2)} m·s⁻¹ à t₂ = ${t2} s. Calcule aₓ.`,
      expected: { value: a, unit: 'm·s⁻²' },
      explanation: `aₓ = Δvₓ / Δt = (${fmt(v2)} − ${paren(v1)}) / (${t2} − ${t1}) = ${fmt(v2 - v1)} / ${dt} = ${formatQuantity(a, 'm·s⁻²')}.`,
      hint: 'aₓ = (vₓ₂ − vₓ₁) / (t₂ − t₁), en m·s⁻².',
      specific: [mc('delta-v-only', v2 - v1), mc('v-over-t', v2 / t2), mc('sign-reversed', -a)],
    };
  },
};
export const PHYSICS_TOPICS = Object.keys(BUILDERS);

const topicSalt = topic => [...topic].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const close = (a, b, tol = 0.01) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-9);

/**
 * Generate a free-response transfer item for a kinematics point.
 * Returns {id, topic, seed, prompt, expected:{value, unit}, explanation, hint, askedUnit, misconceptions}.
 */
export function generatePhysics(topic, seed, { exclude = [] } = {}) {
  const build = BUILDERS[topic];
  if (!build) throw new Error('Aucun générateur de physique vérifié pour ce point : ' + topic);
  for (let attempt = 0; attempt < 60; attempt++) {
    // the topic is mixed into the stream so that the same seed gives unrelated items per point
    const s = (seed + attempt * 7919) >>> 0, b = build(rng(s ^ topicSalt(topic)));
    if (b.reject || exclude.includes(b.prompt) || b.expected.value === 0) continue;
    // Misconception values are in SI. Keep only those distinguishable from the answer
    // and from each other, otherwise the diagnosis would be ambiguous.
    const expSI = b.expected.value * parseUnit(b.expected.unit).factor;
    const specific = [];
    for (const m of b.specific) if (Number.isFinite(m.value) && !close(m.value, expSI) && !specific.some(o => close(o.value, m.value))) specific.push(m);
    if (!specific.length) continue;
    const unitText = formatUnit(b.expected.unit);
    const generic = ['missing-unit', 'wrong-dimension', 'kmh-ms', 'time-units', 'prefix', ...(b.askedUnit ? ['asked-unit'] : []), 'wrong-value', 'unreadable']
      .map(id => ({ id, status: id === 'kmh-ms' || id === 'time-units' || id === 'prefix' ? 'conversion-error' : id === 'asked-unit' ? 'correct-other-unit' : id, ...PHYS_MISCONCEPTIONS[id] }));
    generic.find(g => g.id === 'wrong-dimension').repair = `La grandeur demandée s’exprime en ${unitText} : vérifie la formule et l’unité.`;
    generic.find(g => g.id === 'wrong-value').repair = 'Reprends le calcul étape par étape. ' + b.hint;
    const item = {
      id: `phys-${topic}-${s}`, topic, seed: s, prompt: b.prompt, expected: { value: b.expected.value, unit: unitText },
      explanation: b.explanation, hint: b.hint, askedUnit: !!b.askedUnit,
      misconceptions: [...specific, ...generic],
    };
    const audit = auditPhysics(item);
    if (!audit.recognised || !audit.ok) throw new Error(`Item de physique refusé par l’auditeur (${item.id}) : ${audit.error || 'énoncé non reconnu'}`);
    return item;
  }
  throw new Error('Tu as fait tous les exercices disponibles pour ce point. Passe à ta vérification différée.');
}

/** Diagnose a free answer: {ok, status, id, label, repair, detail, sigNote?}. */
export function diagnosePhysics(item, answerText) {
  const res = checkQuantity(answerText, item.expected);
  const out = (id, extra = {}) => ({ ok: false, status: res.status, id, label: PHYS_MISCONCEPTIONS[id].label, repair: item.misconceptions.find(m => m.id === id)?.repair ?? PHYS_MISCONCEPTIONS[id].repair, detail: res.detail, ...(res.sigNote ? { sigNote: res.sigNote } : {}), ...extra });
  if (res.ok) {
    if (item.askedUnit && res.status === 'correct-other-unit') return out('asked-unit', { repair: `Ta valeur est juste, mais l’énoncé demande le résultat en ${item.expected.unit} : convertis-la.` });
    return { ok: true, status: res.status, id: null, label: 'Correct', repair: null, detail: res.detail, ...(res.sigNote ? { sigNote: res.sigNote } : {}) };
  }
  if (res.status === 'unreadable') return out('unreadable');
  if (res.status === 'missing-unit' && res.valueWouldBeRight) return out('missing-unit');
  const si = res.normalizedSI.value;
  const hit = item.misconceptions.find(m => typeof m.value === 'number' && close(si, m.value));
  if (hit) return out(hit.id);
  if (res.status === 'missing-unit') return out('missing-unit');
  if (res.status === 'wrong-dimension') return out('wrong-dimension');
  if (res.status === 'conversion-error') return out(res.slip?.id || 'conversion-error');
  return out('wrong-value');
}
