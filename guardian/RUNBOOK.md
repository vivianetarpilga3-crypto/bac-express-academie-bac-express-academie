# Procédure d'incident

1. **Qualifier** (ticket `guardian-incident`) : quelle cible, quel symptôme (HTTP, délai,
   contenu absent, réseau) ? Relancer manuellement `Infinity Guardian` pour écarter un
   incident transitoire (une nouvelle tentative est déjà intégrée à la sonde).
2. **Délimiter** : un seul service ou tous ? Le tableau de bord Render indique-t-il un
   build en échec, une suspension ou un quota atteint ?
3. **Diagnostiquer** : comparer le commit servi (`/version.json` pour la préversion
   INFINITY) au dernier commit vert d'`Infinity CI`.
4. **Retour à une version stable** (action humaine, jamais automatique) :
   - préversion INFINITY : dans Render, « Manual Deploy → Deploy a specific commit » sur le
     dernier commit dont `Infinity CI` est vert, ou fixer `INFINITY_EXPECTED_COMMIT` sur ce
     SHA ;
   - services 0.11 existants : redéployer leur commit épinglé actuel ; ne pas modifier leur
     commande de build.
5. **Corriger** sur `feature/project-infinity` via une PR ; la CI complète (tests, E2E,
   budgets) doit être verte avant tout redéploiement.
6. **Clore** le ticket avec la cause, le correctif et le test ajouté pour éviter la récidive.

## Risques acceptés (revus le 2026-12-08)
- `npm audit --omit=dev` : 3 vulnérabilités élevées (`tar`, `image-size` via `@expo/cli` et
  `metro` ; `postcss` via `expo`). Ce sont des outils de build épinglés par Expo SDK 54,
  absents du bundle exécuté chez l'élève. Correction = montée majeure d'Expo : à planifier,
  pas à forcer. Le contrôle hebdomadaire échoue sur toute vulnérabilité critique.

## Leçon du 2026-12-08
`npm audit fix` (sans `--force`) a imbriqué une seconde copie de `react-native` et de
`metro` : tests Node verts, export web vert, mais bundle Android cassé — détecté par
`Infinity CI` sur GitHub, pas en local. Règles : ne jamais lancer `npm audit fix` sans
refaire les trois exports ; la CI vérifie désormais qu'il n'existe qu'une copie de
`react-native`.
