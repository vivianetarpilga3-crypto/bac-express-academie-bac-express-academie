// Misconception catalogue and the list of generatable topics, without the generator itself:
// the app's first render needs the labels and the policy, not the polynomial engine.
// generator.test.mjs checks GENERATABLE_TOPICS against the generator's builders.
/** Catalogue of typical errors, with the remediation shown after a wrong choice. */
export const MISCONCEPTIONS = {
  'exponent-kept': { label: 'Exposant non diminué', repair: 'L’exposant passe devant comme coefficient, puis diminue de 1.' },
  'coefficient-dropped': { label: 'Coefficient oublié', repair: 'Multiplie le coefficient existant par l’ancien exposant.' },
  'constant-kept': { label: 'Constante conservée', repair: 'La dérivée d’une constante est nulle : elle disparaît.' },
  'linear-term-lost': { label: 'Terme en x perdu', repair: 'La dérivée de bx est b : ce terme laisse une constante.' },
  'tangent-sign': { label: 'Signe de (x − a) inversé', repair: 'La tangente s’écrit y = f(a) + f′(a)(x − a) : on retranche a.' },
  'tangent-slope-value': { label: 'Pente confondue avec f(a)', repair: 'La pente est f′(a), pas f(a).' },
  'negative-square': { label: 'Carré d’un négatif', repair: 'Avec des parenthèses : (−a)² est positif.' },
  'substitution-sign': { label: 'Signe perdu à la substitution', repair: 'Remplace x par la valeur entre parenthèses, signe compris.' },
  'index-shift': { label: 'Décalage d’indice', repair: 'Depuis u₀, il faut exactement n étapes pour atteindre uₙ.' },
  'wrong-progression': { label: 'Suite arithmétique et géométrique confondues', repair: 'Arithmétique : on ajoute r. Géométrique : on multiplie par q.' },
  'initial-term-dropped': { label: 'Terme initial oublié', repair: 'uₙ = u₀ + nr : on part de u₀, on ne calcule pas seulement nr.' },
  'zero-sign': { label: 'Signe du zéro inversé', repair: 'ax + b = 0 donne x = −b / a.' },
  'zero-no-division': { label: 'Division par a oubliée', repair: 'Isole x : divise par le coefficient a.' },
  // Free-answer and step-by-step diagnoses (free-answer.mjs, reasoning.mjs).
  'sign-flip': { label: 'Erreur de signe', repair: 'Recopie le signe de chaque terme : la dérivée de −a·xⁿ est −a·n·xⁿ⁻¹.' },
  'not-derived': { label: 'Fonction recopiée sans être dérivée', repair: 'Applique la règle à chaque terme : (xⁿ)′ = n·xⁿ⁻¹.' },
  'tangent-intercept': { label: 'Produit f′(a)(x − a) mal développé', repair: 'Développe f′(a)(x − a) : le terme −a·f′(a) s’ajoute à f(a).' },
  'tangent-fa-lost': { label: 'f(a) oublié dans la tangente', repair: 'La tangente s’écrit y = f(a) + f′(a)(x − a) : n’oublie pas f(a).' },
  'arith-as-geo': { label: 'Suite arithmétique traitée comme géométrique', repair: 'Arithmétique : uₙ = u₀ + n·r, on ajoute r à chaque étape.' },
};

export const GENERATABLE_TOPICS = Object.freeze(['power', 'sum', 'tangent', 'image', 'arith', 'geo', 'sign']);
