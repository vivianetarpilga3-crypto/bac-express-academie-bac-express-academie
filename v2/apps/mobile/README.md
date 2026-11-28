# Bac Express Mobile 0.10 — Learning Loop
## Lancement physique
Ordinateur avec Git et Node 22, Expo SDK 54 conservé. Vérifier la compatibilité effective d'Expo Go sur l'appareil (https://expo.dev/go).
```sh
git clone --branch feature/mobile-0.10-learning-loop https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie.git
cd bac-express-academie-bac-express-academie/v2/apps/mobile
npm install
npx expo install --check
npm test
npm run phone
```
Si dépôt déjà cloné : depuis sa racine, git fetch origin ; git switch --track origin/feature/mobile-0.10-learning-loop (si branche locale existante, git switch feature/mobile-0.10-learning-loop). Ne pas écraser des modifications locales.
Même Wi-Fi, autoriser réseau local. Scanner le vrai QR Metro avec Appareil photo (iPhone) ou Expo Go (Android). Si cache : npx expo start --go --clear. Si réseau local impossible : npx expo start --go --tunnel, si disponible gratuitement, ne pas souscrire. Pas de QR fictif. Vérifier version SDK compatible ; ne pas supposer que la version App Store est immuable.
## Recette P0 — aucune case présumée validée
- Noter appareil, OS, version Expo Go, commit, date, résultats attendus/réels.
- Démarrage, caméra (autorisation/refus/annulation), galerie, sélection du point d'arrêt ; documents fictifs/anonymisés.
- Maths / dérivation / puissance : Rescue complet, enregistrement, retour, relance et échéance J+1. Répondre faux, ouvrir Rescue et revoir première réponse erronée.
- Physique / cinématique / vitesse : terminer une réparation avec erreur ; ouvrir Rescue -> Revoir ma première erreur -> Vérifier un prérequis (position) -> exercice -> retour vitesse. Pas d'accélération ni Newton. Tester abandon.
- Changer le cours en accélération : graphique v(t), pente ; uniformément accéléré : graphique v(t) ; uniforme : x(t). Aucun mélange avec maths, aucune preuve automatique à partir de ces exercices.
- Maths / fonctions / signes et variations : tableaux ; image : valeurs et courbe ; dérivation / tangente : graphique lisible. Suites / arithmétique : confirmer Python vu, seuil borné, trace. Test portrait, texte agrandi et contraste.
- Philosophie / rêve et avenir / II : argument rédigé, autoévaluation différée, aucune note ou maîtrise certifiée, pas de notion de III.
- Mode Stress Zéro : replier les autres parcours ; une mission proposée, aucune détection psychologique, pas de durée garantie.
- Vérification différée après échéance réelle, nouvelle variante sans règle, indice ou consultation récente = aide ; doublon refusé. Ne pas modifier artificiellement l'horloge des élèves. Progression distingue deux items de deux familles, quand familles explicitement référencées. Le moteur historique peut terminer son cycle de deux items même si diversité non établie.
- Mode avion après chargement du bundle, sauvegarde et reprise ; ne pas confondre avec lancement à froid hors réseau. Tester sur iPhone et Android avant 5 élèves.
## Statut et limites
CI 0.9 réussi. 214 assertions JS exécutées sur code relu (146 héritées non modifiées et 68 suites nouvelles/modifiées) dans runtime isolé ; CI 0.10 à vérifier. 18 points d'arrêt, 14 supports originaux, corpus non relu, aucune nouvelle annale validée. AI Bridge V2 contrat/validation seulement, UI et API non actives. FSRS : observations préparées, algorithme non intégré, intervalles fixes. Error Replay : première réponse objective incorrecte récupérable, pas raisonnement libre ; Time-Travel : capsule locale guidée, même chapitre, pas d'effet sur la maîtrise ni réparation persistée, retour manuel. Aucun diagnostic causal. Point Engine : priorité locale, pas estimation de note. Pas d'OCR, LLM, cloud, paiement ou notification en arrière-plan. Aucun document élève dans GitHub.
