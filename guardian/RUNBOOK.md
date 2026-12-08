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

## Secret détecté (`secrets-scan` rouge, alerte GitHub, ou fuite constatée)
L'ordre compte : **un secret poussé est compromis**, le supprimer du code ne suffit pas.
1. **Révoquer d'abord** (minutes, pas heures), chez le fournisseur : GitHub (Settings →
   Developer settings → jetons ; ou clé de déploiement), Expo (expo.dev → Access tokens),
   Render (Account settings → API keys), Anthropic / OpenAI (console → API keys), npm
   (`npm token revoke`), AWS/Google selon le cas. Clé privée : révoquer le certificat associé.
2. **Émettre un nouveau secret** et le ranger uniquement dans les secrets GitHub/Render/EAS,
   jamais dans le dépôt ni dans un fichier `.env` suivi (`.env.example` sans valeur seulement).
3. **Évaluer l'exposition** : depuis quand le secret est public (dépôt public = indexé par
   des robots en quelques minutes), journaux d'usage du fournisseur, facturation anormale.
   Données d'élèves mineurs concernées → prévenir le responsable de traitement.
4. **Retirer du code** par un commit normal sur la branche de travail. Réécrire l'historique
   (`git filter-repo`) seulement après révocation, avec accord, et jamais sur `main` ou les
   branches stables sans décision humaine ; les copies (forks, caches, artefacts) restent.
5. **Faux positif** : ajouter une entrée justifiée dans `guardian/secrets-allowlist.json`
   (chemin exact, règle, raison) via une PR relue — jamais pour faire taire un vrai secret.
6. Clore avec la cause et le contrôle ajouté. Le scanner masque toujours la valeur (4
   premiers caractères + longueur) : ne pas recopier le secret complet dans un ticket.

## Parcours distant (`remote-smoke`) rouge
Lire les captures (`infinity-remote-smoke`), puis appliquer les étapes 1 à 6 ci-dessus
(Procédure d'incident). « commit servi ≠ attendu » = la préversion ne sert pas le commit
validé : redéployer le bon commit, ne pas modifier la variable pour faire passer le test.

## Risques acceptés (revus le 2026-12-08, détail : `infinity/reviews/security-2026-12-phase2.md`)
- `npm audit --omit=dev` : 3 vulnérabilités élevées (`tar` via `@expo/cli`, `image-size`
  via `metro`, `postcss` via `@expo/metro-config`). Vérifié sur les 3 exports avec cartes
  de sources : **aucun** de ces modules n'est dans le bundle de l'élève ; `tar` ne sert
  qu'à `expo prebuild`/téléchargement d'Expo Go, `image-size` aux images importées (0
  aujourd'hui), `postcss` jamais (aucun CSS). Overrides testés : `postcss 8.5.34` validé
  (patch prêt, non appliqué) ; `tar 8` casse `expo prebuild`, `image-size 2` casse Metro
  dès la première image → interdits. Correction complète = Expo SDK 58. Le contrôle
  hebdomadaire échoue sur toute vulnérabilité critique.

## Leçon du 2026-12-08
`npm audit fix` (sans `--force`) a imbriqué une seconde copie de `react-native` et de
`metro` : tests Node verts, export web vert, mais bundle Android cassé — détecté par
`Infinity CI` sur GitHub, pas en local. Règles : ne jamais lancer `npm audit fix` sans
refaire les trois exports ; la CI vérifie désormais qu'il n'existe qu'une copie de
`react-native`.
