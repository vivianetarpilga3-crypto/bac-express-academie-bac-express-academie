# Revue sécurité — Phase II, dépendances (2026-12-08)

Agent : GUARDIAN + SECURITY. Base : `56d2a74` (`infinity/p2-guardian`). Tout ce qui suit a été
**exécuté** ; laboratoire isolé `/tmp/guardian-lab/` (copies de `v2/` par `git archive`,
`node_modules` du dépôt jamais modifié). Node 22.23.5, npm 10.9.9.

## 1. État mesuré
`npm audit --omit=dev` : **3 élevées, 19 modérées, 0 critique** (22 au total).

| Paquet | Installé | Chemin | Avis (GHSA) | Version corrigée |
|---|---|---|---|---|
| `tar` | 7.5.24 | `expo@54.0.38 → @expo/cli@54.0.28 → tar@^7.5.2` | 22 avis, dont symlinks hors racine d'extraction (GHSA-mhqm-9wj8-w7r4, GHSA-hqgx-p3r3-2cfg, GHSA-gvrf-jx37-rjv5, GHSA-4pf9-5fpx-xmr6, GHSA-3wwj-8j6r-q339, GHSA-jmj2-9c5q-vw73, GHSA-6wwr-g865-f46r), injection d'en-têtes PAX (GHSA-rgjp-p5j7-w36x, GHSA-mpg7-vg3p-wc3m, GHSA-ffhw-4r4q-5cwv, GHSA-p96f-8xj2-g85p, GHSA-qv2w-fc3h-pm27), DoS mémoire/CPU (GHSA-7c32-79xj-j3jp, GHSA-xm6h-2993-3ch9, GHSA-9hmx-4f52-v64x, GHSA-9239-v992-p74f, GHSA-5qxq-cgm8-6j7r, GHSA-343g-5v7x-x325, GHSA-72fp-85cc-g945, GHSA-98v3-7xjr-fg83, GHSA-25mm-r35j-6hgm, GHSA-wpwg-r92p-fjjh) | ≥ 8.0.2 (majeure, publiée le 2026-11-28) |
| `image-size` | 1.2.1 | `expo → @expo/metro@54.2.0 → metro@0.83.3 → image-size@^1.0.2` | GHSA-5p2g-fcmc-qvqq (boucle infinie JXL/HEIF, CVSS 7,5), GHSA-w3rx-r6r6-pgpr (boucle infinie ICNS, CVSS 7,5) | ≥ 2.0.3 (majeure ; aucune 1.x corrigée) |
| `postcss` | 8.4.49 | `expo → @expo/metro-config@54.0.17 → postcss@~8.4.32` | GHSA-qx2v-qp2m-jg93 (XSS `</style>`, 6,1), GHSA-6g55-p6wh-862q (lecture de fichier via `sourceMappingURL`, 7,5), GHSA-r28c-9q8g-f849 (traversée, 7,5), GHSA-fxqj-rqcc-2cmp (correctif incomplet) | ≥ 8.5.23 (mineure) |

## 2. Atteignabilité dans NOTRE usage
**Bundles livrés aux élèves** : exports `web`, `android`, `ios` refaits avec `--source-maps`
(248 / 627 / 629 modules sources). **0 module** de `tar`, `image-size`, `postcss`, `metro`,
`glob` ou `minimatch` dans les trois. Seul `@expo/cli/build/metro-require/require.js` (le
mini-système de modules de Metro) est embarqué : c'est du code d'exécution, pas `tar`.
Les trois paquets sont donc **outils de build/dev uniquement**.

| Paquet | Code appelé quand ? | Entrées | Impact réel |
|---|---|---|---|
| `tar` | `@expo/cli/src/utils/npm.js` (`expo prebuild` : extraction du gabarit `expo-template-bare-minimum` depuis le registre npm) et `utils/tar.js` (téléchargement d'Expo Go/simulateur par `expo start --ios/--android`, `tar` natif d'abord, JS en repli). **Pas** appelé par `expo export` ni `expo install --check` (= `Infinity CI`). Appelé dans le workflow `mobile-device-distribution.yml` de la branche `test/mobile-0.11-device-distribution` (`expo prebuild`). | Archives téléchargées en HTTPS depuis registry.npmjs.org / expo.dev, publiées par Expo. | Exploitation = compromission de la chaîne d'approvisionnement d'Expo/npm (qui donnerait déjà l'exécution de code). Sur la machine de dev/CI éphémère : écriture hors dossier ou DoS. **Élèves : 0.** |
| `image-size` | `metro/src/Assets.js` pour chaque image importée par le JS (`require('./x.png')`). | Nos propres fichiers. Aujourd'hui **0 asset image** passe par Metro (`metadata.json` : `assets: []` sur les 3 plateformes ; les icônes PWA sont copiées depuis `public/`). | DoS (boucle infinie) d'un build si quelqu'un commite un fichier ICNS/JXL/HEIF piégé ; `timeout-minutes` de la CI le borne. **Élèves : 0.** |
| `postcss` | `@expo/metro-config/build/transform-worker/postcss.js`, seulement si un `postcss.config.*` existe et qu'un `.css` est importé. Le dépôt n'a **ni** CSS **ni** config postcss. Expo appelle `process(src, { map: false })` → `PreviousMap` ignore `sourceMappingURL` (`previous-map.js` l.18 : `if (opts.map === false) return`). | Nos propres fichiers. | Code jamais exécuté aujourd'hui ; les avis « lecture de fichier » sont neutralisés par `map: false` même s'il l'était. **Élèves : 0.** |

Conclusion : risque **faible**, confiné au poste de dev et aux runners éphémères. Le risque
accepté de `guardian/RUNBOOK.md` reste justifié, maintenant chiffré.

## 3. Stratégies testées
### (a) `overrides` npm (labo `/tmp/guardian-lab/ovr` puis `/tmp/guardian-lab/pcss`)
Override global `tar 8.1.5 + image-size 2.0.3 + postcss 8.5.34` : `npm audit` → 0 élevée,
`npm test` 22/22, 3 exports OK et **octet pour octet identiques** à la base, une seule
copie de react-native. Mais deux régressions trouvées en exerçant le code réellement :

- **tar 8.1.5 : REJETÉ.** Script `tar-probe.cjs` appelant `extractLocalNpmTarballAsync`
  d'`@expo/cli` sur le vrai gabarit `expo-template-bare-minimum@54.0.54` : base = OK
  (projet natif extrait), override = `TypeError: extract needs input or file`. →
  `expo prebuild` (et donc tout build natif local/EAS) cassé.
- **image-size 2.0.3 : REJETÉ.** En ajoutant `require('./public/icons/icon-192.png')` à
  `App.js` (labo seulement) : base → export Android OK ; override → `SyntaxError: … The
  "list" argument must be an instance of … ArrayBufferView` (Metro passe un *chemin*,
  la 2.x n'accepte plus que des octets). → casse au premier asset image.
- **postcss 8.5.34 seul : VALIDÉ.** `npm install` puis `npm ci` propre, `npm ls --all` sans
  erreur, une copie de react-native, `deps-check` vert, `npm test` 22/22, 3 exports OK et
  identiques à la base, test fonctionnel avec un `.css` + `postcss.config.js` : CSS produit
  identique à la base. `npm audit` : 2 élevées (tar, image-size), 18 modérées.
  Diff du lockfile : 1 paquet (16 lignes). Patch prêt : `infinity/reviews/security-deps-patch.diff`
  (`git apply --check` OK, **non appliqué**).

### (b) Montée d'Expo SDK
`expo@58.1.1` (latest) : `@expo/cli` 58 remplace `tar` par `multitars`, `metro` 0.88.1 n'a plus
`image-size`, `@expo/metro-config` 58 exige `postcss ^8.5.23` → **les 3 disparaissent**.
Coût : 4 SDK majeurs (54 → 58), React Native 0.81.5 → 0.88.1, React 19.1 → 19.3, tous les
modules `expo-*` en version 58 (ex. `expo-sqlite` ~16 → ~58), `react-native-svg` 15.12 → 15.16.
Risques : API natives (SQLite, notifications, image-picker), nouvelles exigences de build
Android/iOS, Expo Go du téléphone de test qui doit suivre le SDK. Estimation : un lot dédié
(≈ 1 à 2 jours avec recette sur appareil), à faire via `npx expo install expo@^58 --fix`
SDK par SDK dans une branche, CI complète + E2E + recette Expo Go.

### (c) Suivi amont (API GitHub, lecture seule)
- expo/expo PR #54701 « build(deps): bump tar from 7.5.22 to 8.0.2 » : **ouverte** (le
  test ci-dessus montre qu'un tel bump demande aussi d'adapter l'appel streaming).
- expo/expo issue #42369 (vulnérabilité node-tar précédente) : fermée le 2026-01-30.
- expo/expo PR #54404 « Update to @expo/metro ~58.1.0 (Metro 0.88.1) » : fusionnée le
  2026-11-30 (SDK 58, retire image-size).
- Recherche dans facebook/metro : **refusée** par le proxy de la session (non vérifié).
Aucun rétroportage vers SDK 54 constaté.

## 4. Recommandation
1. Appliquer le patch postcss (gain net, risque nul mesuré) — décision de l'orchestrateur.
2. Ne **pas** forcer tar ni image-size ; garder le risque accepté, réévalué chaque lundi
   (`infinity-weekly.yml`), avec deux règles opérationnelles : ne pas lancer `expo prebuild`
   sur une machine contenant des secrets non nécessaires ; refuser en revue tout fichier
   ICNS/JXL/HEIF importé par le JS.
3. Planifier la montée SDK 58 comme lot à part (supprime les 3 avis et l'override).
4. `npm audit fix` reste interdit sans les trois exports (leçon du 2026-12-08).

## 5. Contrôles ajoutés par ce lot
`guardian/secrets-scan.mjs` (fichiers suivis : 0 alerte ; historique complet, 200 commits,
lignes ajoutées : 0 alerte), `guardian/deps-check.mjs` (796 paquets, tous sur
registry.npmjs.org avec empreinte, 1 react-native, 16 dépendances conformes au SDK),
intégrés à `infinity-ci.yml` ; actions des workflows `infinity-*` épinglées par SHA
vérifiées par `cost-guard.mjs`.

## Limites
Pas d'analyse dynamique des archives ; pas de revue du code natif ; la recherche amont
dans facebook/metro et la documentation GitHub n'étaient pas accessibles depuis la session.
