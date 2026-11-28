# Mobile 0.3 — test Expo Go sur téléphone
Périmètre : dérivation, fonctions, suites. 6 difficultés / 30 QCM originaux non relus. Aucun OCR ni appel IA, aucun upload, aucun cloud. Le choix du chapitre et de la difficulté déclenche le parcours, pas le contenu de la photo.
## Lancement
Sur ordinateur avec Node.js 20.19+ et Git :
```sh
git clone --branch feature/mobile-0.3-guided-rescue https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie.git
cd bac-express-academie-bac-express-academie/v2/apps/mobile
npm install
npx expo install --check
npm test
npx expo start --go
```
Scanner le QR avec Appareil photo sur iPhone / Expo Go sur Android. Même Wi-Fi. Expo SDK 54 : version Expo Go compatible nécessaire (iOS App Store, Android depuis https://expo.dev/go). Si LAN impossible, utiliser un tunnel seulement si disponible et sans frais.
## Grille de validation physique — à remplir, aucun résultat présumé
Appareil / OS / version Expo Go / commit / heure :
- [ ] Démarrage sans erreur ; thème jour/nuit.
- [ ] Rescue -> caméra autorisée, photo fictive lisible, aperçu.
- [ ] Caméra refusée / annulation / galerie / continuer sans photo.
- [ ] Dérivation -> Dériver une puissance (deux choix).
- [ ] Diagnostic -> correction -> règle -> exercice guidé -> variante sans règle -> bilan.
- [ ] Enregistrer -> Aujourd'hui / Agent / Progrès ; aucun score autonome différé ajouté.
- [ ] Quitter et relancer : résultat conservé, photo non enregistrée dans SQLite.
- [ ] En mode avion après chargement du bundle, faire un parcours non encore traité et vérifier l'enregistrement.
- [ ] AutoPilot propose un autre parcours avant l'échéance ; pas de doublon après double tap.
- [ ] Vérification différée après 24 h, puis 3 jours après réussite autonome ; échec/indice ne valide pas. Pas de changement manuel de l'horloge sur le téléphone des élèves.
- [ ] Sur iOS ET Android ; noter les blocages et le temps jusqu'à la fin.
## Limites
Temps/énergie déclarés sans modification réelle de la longueur dans ce mini corpus. Pas de FSRS, pas d'undo de planning ni de notification en arrière-plan, pas de test réel ni de corpus relu. Expo Go charge le bundle via Metro : ne pas confondre mode avion après chargement et lancement à froid sans réseau. Les fichiers temporaires de la caméra relèvent du cache OS. Ne pas utiliser de copies identifiantes. Préparer le protocole 5 élèves après validation physique des points 1/2, avec consentements requis et accord pédagogique. Anciennes données 0.1 isolées, pas migrées.
