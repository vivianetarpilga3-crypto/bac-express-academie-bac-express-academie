# Bac Express Mobile 0.11 — Learning Loop
## Lancement physique
Ordinateur avec Git et Node 22, Expo SDK 54 conservé. Vérifier la compatibilité effective d'Expo Go sur l'appareil (https://expo.dev/go).
```sh
git clone --branch feature/mobile-0.11-stabilization https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie.git
cd bac-express-academie-bac-express-academie/v2/apps/mobile
npm install
npx expo install --check
npm test
npm run phone
```
Si dépôt déjà cloné : depuis sa racine, git fetch origin ; git switch --track origin/feature/mobile-0.11-stabilization (si branche locale existante, git switch feature/mobile-0.11-stabilization). Ne pas écraser des modifications locales.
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

## Stabilisation 0.11 — tests supplémentaires
- Depuis Rescue, choisir "Rejouer un raisonnement guidé" pour tangente, vitesse, ou méthode du désir/bonheur : se tromper à l'étape 2, vérifier la restitution exacte du premier embranchement ; recommencer, quitter. Pas de lecture manuscrite ni persistance de cette nouvelle activité.
- Graphique : toucher un point et lire ses coordonnées ; toucher hors rayon (ne rien sélectionner) ; changer de support ; vérifier zone tactile et contraste. Pas de zoom implémenté. Tableau complet et lecture approchée de pente, originaux.
- Assistant > Tester avec mon IA : partager uniquement un exemple original, récupérer JSON, vérifier réponse, puis confirmer refus de rejeu/contexte périmé. Voir ../../docs/AI-BRIDGE-RECETTE-MANUELLE.md. Aucune API.
- Après une réponse différée objective, le moteur calcule et sauvegarde une projection FSRS avec ts-fsrs 5.4.1 en mode shadow ; aucun effet sur l'échéance réelle, aucune note. Vérifier absence de crash et reprise locale. Les tests de la bibliothèque sont exécutés en CI après npm install. Pas de carte FSRS pour la philosophie. Une projection défaillante n'interrompt pas la sauvegarde ; indicateur fsrsShadowError.
## Statut
CI 0.10 réussi ; 0.11 à vérifier. 26 assertions ajoutées aux 214 précédentes ; 68 assertions des suites modifiées/nouvelles exécutées dans un runtime isolé, 11 assertions FSRS supplémentaires à exécuter avec la bibliothèque installée. Aucun test physique, aucune relecture prof, aucun essai fournisseur indépendant. 16 supports originaux, 18 points d'arrêt. Le moteur historique conserve les intervalles fixes et la boucle guidée. Pas d'OCR, de véritable analyse de copie, de cloud, de notification arrière-plan, de paiement, ni d'activation API. Les deux branches 0.10 et 0.11 restent non fusionnées. Tester 0.10 en premier comme référence connue, puis 0.11 après CI vert. Ne pas élargir le périmètre avant la recette physique.
