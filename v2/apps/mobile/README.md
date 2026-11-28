# Mobile 0.9 — validation P0 sur téléphone
## Démarrage (ordinateur avec Git et Node 22)
```sh
git clone --branch feature/mobile-0.9-exam-media https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie.git
cd bac-express-academie-bac-express-academie/v2/apps/mobile
npm install
npx expo install --check
npm test
npx expo start --go
```
Si déjà cloné : depuis la racine du dépôt, git fetch origin puis git switch --track origin/feature/mobile-0.9-exam-media (ou git switch feature/mobile-0.9-exam-media si branche locale existante). Ne pas écraser les modifications locales. 
Expo Go SDK 54 : https://expo.dev/go ; https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/. Même Wi-Fi ; iPhone, scanner le QR Metro dans Appareil photo ; Android, scanner dans Expo Go. Autoriser réseau local. Si LAN bloqué, essayer npx expo start --go --tunnel, sans abonnement. Si erreur cache, npx expo start --go --clear. Aucun QR fictif, ni promesse de compatibilité physique avant test.
## Grille P0 (résultats non renseignés)
Appareil, OS, version Expo Go, commit, date, résultat attendu/réel, capture anonymisée si défaut.
1. Ouvrir : accueil, thème clair/sombre et grands caractères.
2. Prendre une photo fictive : autorisation/refus/annulation/galerie ; choix matière, chapitre et point ; pas d’OCR.
3. Maths / dérivation / puissance : AutoPilot, diagnostic, règle, exercice guidé, variante, enregistrer. Relancer : mission et échéance conservées ; aucune preuve différée immédiate.
4. Physique / cinématique / vitesse : Rescue avec copie fictive et blocage déclaré. Règle, QCM, correction, enregistrement. Aucune accélération, chimie ou tâche maths dans la recommandation.
5. Philo / rêve et avenir / II : rédiger un argument, autoévaluer trois critères, enregistrer ; pas de note ni de maîtrise attribuée, pas de notion de III. Le texte n’est pas enregistré.
6. Revenir au même point avant 24 h : pas de nouvelle vérification prématurée. Changer de chapitre : l’ancien rappel n’est pas lancé.
7. À échéance réelle J+1 puis 3 jours après réussite autonome : nouvelles variantes, pas de règle par défaut. Indice ou consultation récente = aide ; double tap ne doit pas créer de doublon. En philo, deux autoévaluations différées ne donnent qu’un statut méthode retravaillée. Ne pas modifier artificiellement l’horloge des élèves.
8. Provoquer une erreur : ton neutre par défaut ; ton piquant volontaire dans la séance physique, jamais de moquerie personnelle. Vérifier également l’assistante locale dans les parcours.
9. Mode avion après chargement du bundle : exercice, stockage, reprise après reconnexion. Ne pas confondre avec lancement à froid hors réseau.
10. Répéter sur iPhone et Android ; ne pas lancer les 5 élèves avant validation P0 et confidentialité.
## Références et limites
Les 166 assertions JS ont été exécutées dans un runtime isolé avec séparation des modules. CI 0.8 réussi ; CI 0.9 et tests physiques non confirmés à la rédaction. Les 18 nouvelles variantes de physique et 12 activités rédigées sont originales, non relues, pas des annales. Référence annales : https://eduscol.education.gouv.fr/5199/annales-des-epreuves-du-baccalaureat-des-voies-generale-et-technologique ; sujet PC 2026 https://www.education.gouv.fr/sites/default/files/document/baccalaureat-general-2026-physique-chimie-jour-1-517049.pdf : certaines questions de mécanique exigent Newton, non débloqué par le titre du cours. Aucun lien nouveau auto-exécutable. Philosophie : méthodes de dissertation et explication de texte, pas de correction libre ni de validation automatique des textes. Les nouvelles activités rédigées travaillent l’argumentation ; pas une dissertation complète.
Stockage local existant conservé, extendedRepairs optionnel. Pas de cloud, OCR, LLM, FSRS, paiement, notifications arrière-plan. Les échéances deviennent visibles lors de l’ouverture/du rendu, pas d’alerte système. AI Bridge reste en P1. Ne pas utiliser de données identifiantes. Pas de publication ni de fusion avant revue.

## Tests supplémentaires 0.9
- Maths / fonctions / signe : tableau de signes, correction ; variations : tableau avec flèches ; image : valeurs puis courbe ; dérivation / tangente : graphique à deux séries, lire la pente. Vérifier la lisibilité et le défilement horizontal en portrait, agrandir le texte.
- Physique / cinématique / position : vecteur OM et repère à échelle égale ; vitesse : tableau de mesures ; accélération : graphique v(t). Vérifier que l'accélération reste inaccessible depuis vitesse. 
- Suites / arithmétique ou géométrique : confirmer Python vu avant le script, répondre, puis parcourir la trace ; cinématique / vitesse : Python facultatif après tableau. Aucun script libre exécutable. 
- Vérifier mode avion après chargement, contraste, boutons, aucune preuve différée ajoutée, pas de nouveaux supports en philosophie. 
- AI Bridge et gateway : tests synthétiques uniquement, aucune UI ni endpoint réseau, 0 EUR. Voir ../../docs/EXAM-MEDIA-AI-GATEWAY.md (depuis v2/apps/mobile).
