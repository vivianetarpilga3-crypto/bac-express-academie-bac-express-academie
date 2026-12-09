# Journal PROJECT INFINITY

## Lot 1 — 2026-12-08 · branche `feature/project-infinity`

### Base retenue (preuve)
`git merge-base ef80d69 f12b565` = `ef80d69` : la version multipages `f12b565` est le
descendant direct du correctif (1 commit, 7 fichiers, +95/−20 : import de 1 à 5 pages,
aperçus hérités conservés). Elle contient donc tout le correctif : base = `f12b565`.
Branches stables, `main` et services Render existants : non modifiés.

### Référence avant intervention (mesurée)
15 suites Node vertes ; exports web 505 kB, Android 2,02 Mo, iOS 2,01 Mo ; pas de lockfile ;
navigation à 3 onglets (Mon cours, Agent, Progrès).

### Commits
| SHA | Contenu |
|---|---|
| `72e0581` | Kit intégré (16 agents scopés, CLAUDE.md fusionné, registre, verify.sh adapté), lockfile, moteur mathématique exact + audit du catalogue |
| `3383f2a` | Générateur de transferts à erreurs types, module transfert, design system Cognitive Luxury, 4 espaces, E2E |
| `c21fda3` | Guardian, workflows CI/surveillance/hebdo, PWA, script Render isolé, eas.json, registre 266, correctifs revue sécurité/a11y |
| `22230b7` | Correctifs revue pédagogie/maths ; lockfile rétabli après casse Android détectée par la CI GitHub |
| `e4cfb59` | Stockage web avec repli en mémoire |

### Sous-agents réellement lancés
| Agent | Mission | Résultat vérifié |
|---|---|---|
| research | Audit concurrentiel + registre | 55 lignes ajoutées, 120 lignes complétées ; **limite** : domaines concurrents bloqués par le réseau de la session, sources = extraits indexés (sauf manuel Anki lu en entier) ; TikTok et fiche « Alex » non consultés |
| pedagogy + mathematics | Revue du diff | 210 items recalculés indépendamment, 0 erreur ; 2 majeurs + 9 mineurs → majeurs et 7 mineurs corrigés avec tests |
| security + accessibility | Revue du diff | 6 majeurs (traversée de répertoire du serveur E2E, plantage URL, guardian non versionné, vulnérabilités, annonces iOS, état des réponses) → corrigés ou documentés |

Les 13 autres définitions n'ont **pas** été lancées dans ce lot.

### Résultats exécutés (dernier état local)
- `npm test` : 21 suites vertes, dont math-engine (52/54 items du catalogue recalculés, 0
  clé fausse), générateur (8 420 assertions, 7 points × 200 graines), transfert, design
  system (262 assertions de contraste et d'états), stockage web.
- `guardian/selftest.mjs` : 17 assertions (sain, lent, HTTP 500, page d'erreur en 200,
  délai, connexion refusée, contrat JSON, nouvelle tentative, garde-fou de coûts).
- `scripts/qa/e2e-journey.cjs` (Chromium) : point d'arrêt → séance guidée → enregistrement
  → transfert → diagnostic → rechargement → persistance : vert.
- Exports après installation propre : web 546 kB, Android 2 052 kB, iOS 2 044 kB (budgets
  600 / 2 458 / 2 458 kB).
- CI GitHub : la 1re exécution (`c21fda3`) a échoué à l'export Android (dépendances
  imbriquées par `npm audit fix`) ; corrigé dans `22230b7`.

### Note qualité (sur 100, justifiée)
| Critère | Note | Preuves / ce qui manque |
|---|---|---|
| Exactitude pédagogique | 18/25 | Audit déterministe du catalogue, 210 items revus, garde-fous testés ; aucune relecture d'enseignant, transferts limités aux maths |
| Fiabilité fonctionnelle | 14/20 | 21 suites + E2E + CI ; aucun test sur appareil réel |
| Expérience utilisateur | 10/15 | 4 espaces, parcours enchaîné ; aucun test avec des élèves |
| Direction artistique | 6/10 | Jetons, 6 états, bento/éditorial/brutal ; police système, pas encore d'animations pédagogiques ni de visualisations |
| Performance | 7/10 | +8 % web vs référence, budgets en CI ; pas de mesure sur appareil |
| Sécurité et confidentialité | 7/10 | Deux revues, données locales plafonnées ; 3 vulnérabilités élevées d'outillage acceptées, export de données absent |
| Accessibilité | 3,5/5 | Contraste AA testé, rôles, annonces ; non testé avec VoiceOver/TalkBack |
| Maintenabilité | 3,5/5 | Modules purs testés, docs ; `App.js` reste très compact |
| **Total** | **69/100** | Objectif 98 : voir prochaines étapes |

### Limitations et coûts
Coût de ce lot : 0 € de services (aucun déploiement, aucun build EAS, aucun appel d'API
d'IA dans l'application). GitHub Actions : ~10 min par push, ~754 min/mois planifiées
au maximum (bornes du garde-fou). Planification Guardian inactive tant que le workflow
n'est pas sur la branche par défaut.

### Prochaine étape proposée
1. Créer le service Render de préversion (`infinity/DELIVERY.md`) et l'ajouter aux cibles.
2. Recette sur iPhone et Android (Expo Go), lecteur d'écran compris.
3. Memory Engine : passer FSRS du mode shadow au réel, cartes issues des erreurs.
4. Réponse libre vérifiée (`equivalent`) dans Rescue ; transferts en physique.
5. Export des données de l'élève ; découpage d'`App.js` en écrans.

## Lot 2 — 2026-12-09 · Phase II « The Intelligence Expansion »

Point de départ : `4c027c8`. Branches stables, `main` et services Render existants : non
modifiés. Aucun déploiement, aucun build EAS, aucun appel d'IA externe. La préversion Render
est confiée à ChatGPT (hors de cette session).

### Commits
| SHA | Contenu |
|---|---|
| `56d2a74` | Socle : lanceur de tests auto-découvert, dépendances partagées SDK 54 |
| `529e71a` | AutoPilot+ (prochaine meilleure action motivée), points de reprise exacts, export et analyse des données |
| `3d6ccbe` / `5b6c138` | Mémoire : FSRS en production (ts-fsrs 5.4.1), cartes issues des erreurs réelles, rappels locaux optionnels |
| `24e141f` / `6331468` | Studio : une source → 9 supports avec provenance (aucun fournisseur d'IA branché) |
| `c7baf4b` / `2756bfe` | Registre : 7 états de cycle de vie, preuves, validateur, recherche complémentaire |
| `e2ffa12` / `013b416` | Réponse libre avec équivalence ; correction du raisonnement ligne à ligne |
| `022868c` / `be383ba` | Moteur de physique : unités exactes, valeur + unité, transferts de cinématique audités |
| `22f42a2` / `651a3b9` | Guardian : scan de secrets, hygiène des dépendances, coûts mesurés |
| `50d0660` / `0d270f0` | Laboratoire : 11 objets manipulables exacts (maths et physique-chimie) |
| `5877f48` / `3deb7b9` | Design : typographie de marque, mouvement, bento, éclair de preuve |
| `3c8fe14` | Intégration dans l'application (4 espaces), découpage web `React.lazy` |
| `f4f4f73`, `5e4b848`, `3de845e` | `.gitignore`, postcss 8.5.34 (vulnérabilités élevées 3 → 2), `verify.sh` complet |
| `ccd4464`, `9f69130`, `f55a14d` | Corrections des trois revues (voir `reviews/2026-12-09-phase2-revues.md`) |
| `8ec7f3a` | Registre requalifié sur preuves |

### Sous-agents réellement lancés
Huit agents de développement en parallèle (mémoire, physique, raisonnement, studio, labo,
design, guardian, recherche), chacun dans son propre worktree et sur sa propre branche
`infinity/p2-*`, puis fusionnés après relecture. Ensuite trois agents de revue en lecture
seule : pédagogie et maths, sécurité et accessibilité, QA et performance. Chacun a livré
du code, des tests ou un rapport vérifiable. Les autres définitions n'ont pas été lancées.

### Résultats exécutés (commit `f55a14d`)
- `npm test` : **45/45 suites vertes**. Principaux volumes : physique 1 046 + 344 + 60
  assertions, laboratoire environ 1 650 (plus 117 d'interface), Studio 869, réponse libre
  135 cas, raisonnement 101, mémoire 83 (30 jours simulés).
- `guardian/selftest.mjs` : 68 assertions vertes.
- `scripts/qa/e2e-journey.cjs` (Chromium) : vert. Il couvre le point d'arrêt, la séance
  guidée, le transfert, la reprise, les données, l'export, le Studio, le laboratoire et
  AutoPilot.
- La revue QA a joué 8 scénarios Playwright supplémentaires, en sombre et en clair, à 390 et
  360 px : aucune erreur console.
- CI GitHub : verte sur `9f69130` (2 min 25 s) et sur les commits précédents.
- **Budgets (mesure corrigée)**. Le premier rendu web est maintenant mesuré comme la somme
  des scripts que charge `index.html` : **548 kB** sur un budget de 600 (référence `f12b565` :
  505 kB). L'ancienne mesure (plus gros fichier seul) affichait 573 kB alors que 642 kB
  étaient réellement chargés.
  - Total web : 1 021 kB sur 1 150.
  - Android : 2 941 kB ; iOS : 2 930 kB, sur un budget de 3,2 Mo.
  - Décision du lot : le budget natif passe de 2,4 à 3,2 Mo, car Metro ne découpe pas les
    bundles natifs et les nouveaux moteurs y sont embarqués.
- Captures réelles : `infinity/captures/lot2/`. Il y en a 18, soit 9 écrans × sombre et
  clair, en 390 × 844 @2x, prises sur l'export web : Aujourd'hui avec AutoPilot, carte de
  mémoire, réponse libre, raisonnement, support du Studio, laboratoire, Progression,
  « Mes données », transfert de physique.

### Registre (`infinity/parite.csv`, 320 lignes)
| État | Nombre |
|---|---|
| Recensée | 5 |
| Documentée | 219 |
| En développement | 32 |
| Implémentée | 8 |
| Testée | 56 (25 au lot 1) |
| Déployée | 0 |
| Validée sur appareil réel | 0 |

Les critères partiellement remplis restent sous « Testée » :
- rappels jamais exécutés sur un appareil ;
- export sans réimport ;
- reprise exacte pour 3 types de séance sur 4 ;
- AutoPilot sans date du bac.

Restrictions réseau : les sites concurrents, web.archive.org, Wikipédia et les boutiques
d'applications sont bloqués (proxy 403). Le détail est dans `infinity/research/NETWORK.md`.

### Vulnérabilités : stratégie, pas acceptation (`reviews/security-2026-12-phase2.md`)
- Situation passée de 3 à **2 élevées** :
  - postcss corrigé par override, sans effet sur les bundles (vérifié) ;
  - `tar` et `image-size` restent : ce sont des outils de build d'Expo, avec 0 module dans les bundles élèves.
- Overrides `tar` 8 et `image-size` 2 testés et **rejetés** : ils cassent `expo prebuild` et l'import d'images par Metro (reproduit).
- Résolution : lot dédié de montée vers **Expo SDK 58**, qui fait disparaître les trois paquets. Ce lot inclut RN 0.81.5 → 0.88.1 et demande une recette sur appareil. D'ici là, suivi de la PR amont expo/expo #54701.

### CI « ~10 min » contre ~2 min mesurées
Les 10 min du lot 1 étaient une estimation a priori. Elle supposait une installation froide
et prenait la borne du garde-fou (somme des `timeout-minutes`). Les exécutions mesurées
durent entre 1 min 54 s et 2 min 25 s :
- cache npm (`npm ci` en environ 10 s) ;
- tests en environ 1 s ;
- 3 exports en environ 48 s ;
- E2E avec installation de Chromium en environ 48 s.

Le détail est dans `infinity/COSTS.md`.

### Coûts
Coût réel de ce lot : **0 €**.
- Le dépôt est public : 0 minute facturable, vérifié sur les exécutions.
- Borne haute planifiée : environ 874 min/mois pour un budget de 1 500.
- Les tarifs d'un dépôt privé sont une hypothèse : la documentation de facturation est inaccessible depuis la session.
- Aucun service payant n'est activé.
- Fournisseur d'IA pour le Studio (podcast, vidéo, coach) : non branché, et rien n'est simulé. Son coût sera estimé avant toute activation, quand accès et budget seront décidés.

### Note qualité (sur 100, justifiée)
| Critère | Lot 1 | Lot 2 | Preuves / ce qui manque |
|---|---|---|---|
| Exactitude pédagogique | 18/25 | 21/25 | Environ 4 300 résultats recalculés indépendamment (0 erreur) ; calculs exacts (rationnels, unités SI) ; réserve des preuves protégée. Il manque une relecture d'enseignant, et 23 distracteurs restent ambigus. |
| Fiabilité fonctionnelle | 14/20 | 16/20 | 45 suites, E2E étendu, 8 scénarios QA, CI verte. Aucun test sur appareil réel ; rappels natifs jamais exécutés. |
| Expérience utilisateur | 10/15 | 11/15 | Action suivante motivée, reprise exacte, réponse libre, labo tactile. Aucun test avec des élèves. |
| Direction artistique | 6/10 | 7,5/10 | Typographie de marque, mouvement, bento, visualisations du labo. Animations pédagogiques encore partielles. |
| Performance | 7/10 | 8/10 | Premier rendu mesuré honnêtement (548 kB, +8,5 % pour environ deux fois plus de fonctions) ; mesures CPU ×4. Aucune mesure sur appareil. |
| Sécurité et confidentialité | 7/10 | 8/10 | Export et effacement, opt-in, borne anti-gel, écran de secours. 2 vulnérabilités élevées d'outillage restent (stratégie SDK 58). |
| Accessibilité | 3,5/5 | 3,5/5 | Contraste AA, cibles de 44 pt, annonces regroupées. Pas de VoiceOver ni de TalkBack ; mineurs ouverts. |
| Maintenabilité | 3,5/5 | 4/5 | Moteurs purs séparés, politiques sans dépendance lourde, 45 suites. `App.js` reste dense. |
| **Total** | **69** | **79/100** | Sous l'objectif de 80 : voir ci-dessous. |

79 et non 80. Les points qui manquent ne se gagnent pas dans ce conteneur :
- recette sur iPhone et Android, lecteur d'écran compris ;
- relecture d'un enseignant ;
- test avec des élèves.

Gonfler une ligne pour franchir le seuil contredirait la règle « n'inventer ni note ni
progression ».

### Limitations
- Rien n'est « Déployé » ni « Validé sur appareil réel ».
- Les rappels, l'export par partage et la caméra natifs n'ont pas été exécutés.
- Le Studio ne produit ni audio ni vidéo : script seulement, avec la mention.
- Les supports qui exigeraient une IA sont affichés comme indisponibles.

### Prochaine étape proposée (vers 98)
1. Préversion Render (ChatGPT), puis recette sur appareil iOS et Android : rappels, export, VoiceOver et TalkBack. Elle permettrait de passer des lignes à « Validée sur appareil réel ».
2. Lot Expo SDK 58 : supprime les 2 vulnérabilités élevées ; recette sur appareil obligatoire.
3. Relecture par un enseignant des items et des cours (exactitude, formulations ouvertes).
4. Reprise exacte de la vérification différée et des cartes ; AutoPilot avec date du bac et retour après 3 jours.
5. Corriger les mineurs ouverts ; découper `App.js` en écrans.
