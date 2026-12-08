# Livraison : tester BAC EXPRESS INFINITY sur téléphone

Aucune de ces étapes ne modifie les services Render existants ni ne dépense sans accord.

## 1. Préversion web/PWA (Render, nouveau service séparé — gratuit en « Static Site »)
Manipulation à faire par le titulaire du compte Render (accès non disponible depuis Claude) :
1. Render → **New → Static Site** → dépôt `bac-express-academie-bac-express-academie`.
2. Nom : `bac-express-infinity-preview` ; **Branch : `feature/project-infinity`**.
3. Build Command : `bash v2/apps/mobile/scripts/render-build-infinity.sh`
4. Publish Directory : `v2/apps/mobile/dist-infinity`
5. Redirects/Rewrites : `/*` → `/index.html` (Rewrite).
6. Facultatif, protection équivalente à celle des services 0.11 : variable
   `INFINITY_EXPECTED_COMMIT` = SHA validé ; le build refuse alors tout autre commit. Sans
   elle, le build refuse déjà toute autre branche (testé : `main` et un commit non épinglé
   sont refusés).
7. Ajouter l'URL obtenue à `guardian/targets.json` pour la superviser.

Les deux services existants (`…-011-correctif`, `…-011-multipages`) gardent leurs commandes
épinglées : ne pas les modifier.

Installation PWA : ouvrir l'URL HTTPS → Android/Chrome « Installer l'application » ;
iPhone/Safari « Partager → Sur l'écran d'accueil ». Manifeste, icônes, `lang="fr"` et
service worker (coquille hors connexion) sont fournis par `v2/apps/mobile/public/`.

## 2. Expo Go (natif, immédiat, gratuit)
```sh
git switch feature/project-infinity
cd v2/apps/mobile && npm ci && npm test && npm run phone
```
Même Wi-Fi, scanner le QR Metro (voir README de l'app). Haptique et SQLite fonctionnent ici.

## 3. Compilations natives réelles (EAS)
`v2/apps/mobile/eas.json` définit `preview-android` (APK interne), `preview-ios` et
`preview-ios-simulator`. Prérequis manquants, à fournir par le titulaire :
- compte Expo + `EXPO_TOKEN` (secret du dépôt si l'on veut lancer depuis GitHub) ;
- iOS appareil : compte Apple Developer (99 $/an) pour les certificats et la distribution
  interne ; sans lui, seul `preview-ios-simulator` est possible ;
- coût : l'offre gratuite d'EAS inclut un quota mensuel limité de builds en file d'attente
  basse priorité ; vérifier le quota avant tout lancement.
```sh
npx eas-cli login
npx eas-cli build --profile preview-android --platform android
```
Alternative sans cloud : `npx expo prebuild && cd android && ./gradlew assembleRelease`
sur une machine disposant du SDK Android.

## Ce qui a été vérifié ici
Exports `web`, `android`, `ios` réussis ; parcours E2E web vert ; protections du script
Render testées. **Non fait ici** : déploiement Render, build EAS, essai sur appareil réel.
