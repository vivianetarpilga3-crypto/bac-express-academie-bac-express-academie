// Independent recomputation of generated physics items. Each recogniser reads the
// prompt text (not the generator's internal numbers), recomputes the expected quantity
// in SI and checks the item: expected value, answer key read back as correct, explanation
// quoting the result, misconception values distinct from the answer.
// Unrecognised prompts return {recognised:false}: the auditor never guesses.
import { parsePoly, Poly, rat } from '../math-engine/poly.mjs';
import { parseUnit, formatQuantity } from './units.mjs';
import { parseAnswer, checkQuantity } from './quantity.mjs';

const qty = text => {
  const a = parseAnswer(text);
  if (!a || !a.unit) throw new Error('Grandeur illisible dans l’énoncé : ' + text);
  return a.value * a.unit.factor;
};
const num = text => { const a = parseAnswer(text); if (!a || a.unitText) throw new Error('Nombre illisible : ' + text); return a.value; };
const Q = '([−\\-]?[\\d\\u202f]+(?:,\\d+)? [^ ]+?)';

const RECOGNISERS = [
  { kind: 'derivative-at', re: /^Dans un repère fixe, (x|vₓ)\(t\) = (.+) \(SI\)\. Calcule (vₓ|aₓ) à la date t = (\d+) s\.$/,
    solve: ([, of, f, what, t]) => {
      const pairs = { x: ['vₓ', 'm·s⁻¹'], 'vₓ': ['aₓ', 'm·s⁻²'] };
      if (pairs[of][0] !== what) throw new Error('grandeur dérivée incohérente');
      const r = Poly.evaluate(Poly.derive(parsePoly(f, 't')), rat(BigInt(t)));
      return { si: Number(r.n) / Number(r.d), unit: pairs[of][1] };
    } },
  { kind: 'position-norm', re: /^Dans un repère orthonormé d’origine O, le point M a pour coordonnées \(([−\-]?\d+) m ; ([−\-]?\d+) m\)\. Calcule la norme OM du vecteur position \(arrondie à 0,1 m près si nécessaire\)\.$/,
    solve: ([, x, y]) => {
      const n2 = num(x) ** 2 + num(y) ** 2, r = Math.round(Math.sqrt(n2));
      return { si: r * r === n2 ? r : Math.round(Math.sqrt(n2) * 10) / 10, unit: 'm' };
    } },
  { kind: 'uniform-distance', re: new RegExp(`^.+ se déplace en mouvement rectiligne uniforme à ${Q} pendant ${Q}\\. Quelle distance parcourt-(?:il|elle) \\? Donne le résultat en (\\S+)\\.$`),
    solve: ([, v, t, u]) => ({ si: qty(v) * qty(t), unit: u }) },
  { kind: 'uniform-speed', re: new RegExp(`^.+ parcourt ${Q} en ${Q} en mouvement rectiligne uniforme\\. Quelle est sa vitesse \\? Donne le résultat en (\\S+)\\.$`),
    solve: ([, d, t, u]) => ({ si: qty(d) / qty(t), unit: u }) },
  { kind: 'uniform-duration', re: new RegExp(`^.+ se déplace en mouvement rectiligne uniforme à ${Q}\\. Quelle durée lui faut-il pour parcourir ${Q} \\? Donne le résultat en (\\S+)\\.$`),
    solve: ([, v, d, u]) => ({ si: qty(d) / qty(v), unit: u }) },
  { kind: 'constant-acceleration', re: new RegExp(`^Sur une droite orientée, un mobile est en mouvement rectiligne uniformément accéléré\\. Sa vitesse vaut vₓ = ${Q} à t₁ = ${Q} et vₓ = ${Q} à t₂ = ${Q}\\. Calcule aₓ\\.$`),
    solve: ([, v1, t1, v2, t2]) => {
      const dv = qty(v2) - qty(v1), dt = qty(t2) - qty(t1);
      if (!(dt > 0)) throw new Error('dates non ordonnées');
      if (Math.sign(qty(v1) || qty(v2)) !== Math.sign(dv)) throw new Error('la vitesse ne croît pas en norme : hors du point étudié');
      return { si: dv / dt, unit: 'm·s⁻²' };
    } },
];

const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

/** Audit one generated item: {recognised, kind, si, ok, error?}. */
export function auditPhysics(item) {
  for (const r of RECOGNISERS) {
    const m = r.re.exec(item.prompt);
    if (!m) continue;
    try {
      const { si, unit } = r.solve(m);
      const exp = parseUnit(item.expected.unit), asked = parseUnit(unit);
      const problems = [];
      if (exp.text !== asked.text) problems.push(`unité attendue ${exp.text} ≠ unité demandée ${asked.text}`);
      if (!close(item.expected.value * exp.factor, si, 1e-9)) problems.push(`valeur attendue ${item.expected.value} ≠ recalcul ${si / exp.factor}`);
      const shown = formatQuantity(item.expected.value, item.expected.unit);
      if (checkQuantity(shown, item.expected).status !== 'correct') problems.push('corrigé non relu comme correct');
      if (!item.explanation.includes(shown)) problems.push('explication sans le résultat « ' + shown + ' »');
      for (const mc of item.misconceptions.filter(x => typeof x.value === 'number'))
        if (close(mc.value, si, 0.01)) problems.push('erreur type confondue avec la bonne réponse : ' + mc.id);
      return { recognised: true, kind: r.kind, si, ok: problems.length === 0, ...(problems.length ? { error: problems.join(' ; ') } : {}) };
    } catch (e) {
      return { recognised: true, kind: r.kind, si: null, ok: false, error: e.message };
    }
  }
  return { recognised: false, kind: null, si: null, ok: null };
}
