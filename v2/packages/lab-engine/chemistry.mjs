// BAC EXPRESS — Laboratoire. Strong acid / strong base titration at 25 °C (Ke = 1.0e-14).
// Exact charge balance with water autoprotolysis: [H₃O⁺] − [HO⁻] = D, where
// D = (n_acid − n_base) / V_total, hence [H₃O⁺] = (D + √(D² + 4Ke)) / 2.
// This gives pH = 7 exactly at equivalence and the correct limits on both sides.

export const KE_25 = 1e-14;
function positive(x, name) { if (typeof x !== 'number' || !Number.isFinite(x) || x <= 0) throw new RangeError(`${name} strictement positif attendu`); return x; }

/** [H₃O⁺] (mol/L) from the excess D = [H₃O⁺] − [HO⁻], numerically stable on both signs. */
export function hydronium(D, Ke = KE_25) {
  const root = Math.sqrt(D * D + 4 * Ke);
  return D >= 0 ? (D + root) / 2 : (2 * Ke) / (root - D);
}

/**
 * Titration setup. analyte: 'acid' (strong acid titrated by strong base) or 'base'.
 * Concentrations in mol/L, volumes in mL.
 */
export function titration({ analyte = 'acid', Ca, Va, Cb, Ke = KE_25 }) {
  if (!['acid', 'base'].includes(analyte)) throw new RangeError('Espèce titrée : acid ou base');
  positive(Ca, 'Concentration titrée'); positive(Va, 'Volume titré'); positive(Cb, 'Concentration titrante');
  const sign = analyte === 'acid' ? 1 : -1;
  const veq = Ca * Va / Cb;
  const pH = Vb => {
    if (typeof Vb !== 'number' || !Number.isFinite(Vb) || Vb < 0) throw new RangeError('Volume versé positif attendu');
    const D = sign * (Ca * Va - Cb * Vb) / (Va + Vb); // mL cancel out
    return -Math.log10(hydronium(D, Ke));
  };
  return { veq, pH, curve: (Vmax, n = 200) => Array.from({ length: n + 1 }, (_, i) => { const v = Vmax * i / n; return { v, pH: pH(v) }; }) };
}

export function describeTitration(t, Vb, analyte = 'acid') {
  const f = (v, d = 2) => v.toFixed(d).replace('.', ',');
  const where = Math.abs(Vb - t.veq) < 1e-9 ? 'à l’équivalence' : Vb < t.veq ? 'avant l’équivalence' : 'après l’équivalence';
  return `Titrage d’${analyte === 'acid' ? 'un acide fort par une base forte' : 'une base forte par un acide fort'}. Volume versé ${f(Vb, 1)} mL, ${where}. pH = ${f(t.pH(Vb))}. Volume à l’équivalence ${f(t.veq, 1)} mL, pH 7 à 25 °C.`;
}
