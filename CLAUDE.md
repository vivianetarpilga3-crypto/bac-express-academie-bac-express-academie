# BAC EXPRESS — instructions permanentes du dépôt

Ce fichier fusionne le protocole PROJECT INFINITY (source intégrale conservée dans
`infinity/CLAUDE-INFINITY.source.md`) avec les faits vérifiés de ce dépôt. En cas de
conflit, les règles de sécurité et la philosophie pédagogique l'emportent.

## Faits vérifiés (audit du 2026-12-08)
- Application mobile : `v2/apps/mobile` — Expo 54, React Native 0.81.5, React 19.1,
  expo-sqlite (natif) / localStorage (web), ts-fsrs 5.4.1 : cartes de mémorisation réelles
  (`src/memory`, Phase II) ; le calcul « shadow » historique reste en parallèle.
- Moteur pédagogique pur et testable sous Node : `v2/packages/learning-engine/*.mjs`,
  contrats IA : `v2/packages/contracts`, passerelle : `v2/services/ai`.
- Moteurs déterministes : `v2/packages/math-engine` (calcul exact, réponse libre, raisonnement),
  `physics-engine` (unités, transferts), `lab-engine` (objets du laboratoire), `studio`
  (supports dérivés d'une source, avec provenance ; aucun fournisseur d'IA branché).
- Web découpé (`React.lazy`) : budget 600 kB pour le premier rendu, 1 150 kB au total ;
  natif 3,2 Mo (`guardian/bundle-budget.mjs`).
- Design system Cognitive Luxury : `v2/apps/mobile/src/design`.
- Base de PROJECT INFINITY : `f12b565` (`fix/mobile-0.11-multi-course-photos`), descendant
  direct de `ef80d69` (`fix/mobile-0.11-rescue-preview-privacy`) : elle contient tout le
  correctif + l'import de 1 à 5 pages. Branche de travail : `feature/project-infinity`.
- `main` contient l'ancienne application (`public/`, `server/`) : ne pas la modifier.
- Les branches `fix/*`, `feature/mobile-*` et `main` sont stables : jamais de commit, de
  force-push ni de fusion automatique dessus.
- Render : les services existants compilent des commits épinglés. Ne jamais modifier leur
  configuration ; une préversion INFINITY passe par un service séparé (voir
  `infinity/DELIVERY.md`).

## Commandes
```sh
cd v2/apps/mobile
npm ci            # lockfile ajouté sur feature/project-infinity ; npm install ailleurs
npm test          # toutes les suites Node (moteur, contrats, math, design system)
npx expo export --platform web --output-dir dist-web
bash ../../../infinity/verify.sh   # chaîne complète depuis n'importe où dans le dépôt
```
Les tests sont des scripts Node autonomes (`*.test.mjs`, `node:assert`) découverts
automatiquement par `v2/apps/mobile/scripts/run-tests.mjs` sous `v2/packages`, `v2/services`
et `v2/apps/mobile/src` : créer le fichier suffit. Tout nouveau module critique a sa suite.
Les modules qui importent une dépendance npm (ex. `ts-fsrs`) vivent sous `v2/apps/mobile/src`
pour que la résolution Node fonctionne.

## Philosophie pédagogique non négociable
COURS D'ABORD · POINT D'ARRÊT · ZÉRO MÉLANGE · PREUVES DE MAÎTRISE.
- Ne jamais dépasser le dernier point étudié confirmé par l'élève (`chapter-lock.mjs`).
- Ne pas mélanger plusieurs chapitres sans justification explicite.
- Pas de solution avant une tentative ; un indice rend la réponse « aidée ».
- Une seule bonne réponse ne prouve pas la maîtrise : autonomie, transfert, réévaluation
  différée, deux familles d'items distinctes.
- N'inventer ni note, ni résultat, ni progression. Source illisible = demander confirmation.
- Toute réponse d'IA est non fiable par défaut : schéma strict, et recalcul déterministe
  (`math-engine`) chaque fois que c'est possible.

## Contrat de travail (PROJECT INFINITY)
- Lire l'existant, comparer, puis intervenir. Petits commits réversibles, PR sans fusion
  automatique, aucun déploiement payant ni changement de production sans accord explicite.
- Bloc par bloc : analyse → critères → développement → tests → inspection → correction →
  validation → documentation. Ne pas passer au bloc suivant avec un défaut critique.
- Livrable de chaque lot : SHA, fichiers, décisions, commandes et résultats réels, captures,
  état du registre, limitations, coûts, prochaine étape (`infinity/JOURNAL.md`).
- Ne jamais présenter une maquette, un test non exécuté ou un service non déployé comme
  opérationnel. Les définitions de sous-agents ne sont pas un service permanent.
- Registre fonctionnel : `infinity/parite.csv`. C'est un plancher, pas un plafond ; aucune
  suppression silencieuse ; chaque ligne vérifiée porte une source précise et une date.

## Interface
- Quatre espaces : Aujourd'hui, Rescue, Agent, Progression ; le reste est contextuel.
- Cognitive Luxury : obsidienne #080B14, bleu nuit #141B2D, vert électrique #C5FA42,
  violet intelligence #9575FF, blanc clarté #F5F7FA. Utiliser uniquement les jetons de
  `src/design/tokens.js` ; ne pas coder de couleur en dur dans les écrans.
- Contraste WCAG AA vérifié par test, cibles tactiles ≥ 44 pt, mouvement réduit respecté.

## Confidentialité
Utilisateurs mineurs : minimisation, données locales par défaut, aucun secret dans le code
ni les journaux, consentement avant tout enregistrement audio/vidéo, export et effacement.

## Sous-agents
16 définitions dans `.claude/agents/`. Périmètres d'écriture exclusifs, revue croisée et
règles d'orchestration : `infinity/AGENTS.md`. Les agents d'audit sont en lecture seule.
Surveillance (Guardian) = GitHub Actions et scripts déterministes dans `guardian/`, pas
une conversation Claude maintenue ouverte.
