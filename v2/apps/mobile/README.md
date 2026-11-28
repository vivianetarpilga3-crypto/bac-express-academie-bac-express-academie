# Mobile 0.4 — Cours d'abord
Branche de test non fusionnée. Toujours mathématiques : 6 notions / 30 questions originales non relues, aucun OCR, LLM, cloud ni paiement.
## Démarrage
Sur ordinateur avec Node.js compatible Expo SDK 54 et Git :
```sh
git clone --branch feature/mobile-0.4-course-first https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie.git
cd bac-express-academie-bac-express-academie/v2/apps/mobile
npm install
npx expo install --check
npm test
npx expo start --go
```
Scanner le QR avec Appareil photo (iPhone) ou Expo Go (Android) sur le même réseau. Vérifier la compatibilité effective d'Expo Go.
## Parcours
Accueil -> caméra en un geste (ou extrait/sélection) -> confirmation d'une notion -> séance guidée -> sauvegarde -> révision à échéance. Aucun cours n'est interprété automatiquement : extrait = suggestion par mots-clés, photo = sélection manuelle. Seul l'identifiant de notion est conservé, pas l'extrait ni la photo. Fichiers temporaires gérés par l'OS. Si notion inconnue, ne pas choisir arbitrairement un autre sujet. Une séance terminée ne valide pas une maîtrise durable.
## Sources
Maths : https://eduscol.education.gouv.fr/5817/programmes-et-ressources-en-mathematiques-voie-gt
Physique : https://eduscol.education.gouv.fr/5829/programmes-et-ressources-en-physique-chimie-voie-gt
Philosophie : https://eduscol.education.gouv.fr/5826/programmes-et-ressources-en-philosophie-voie-gt
Bac 2026 26-MATJ1JA1 : ex. 1 q.4b p.2 (suite géométrique), ex.4 q.1b p.6 (variations). Liens officiels, pas de reproduction des sujets ni de barème officiel inventé. Les correspondances de prérequis sont des brouillons non relus. La réforme du programme de spécialité maths publiée le 2 avril 2026 entre en vigueur en 2027-2028, pas pour la session 2027.
## Tests
28 tests du moteur 0.3 et 17 nouveaux tests de Course First. Aucun test physique ni compilation validée à cette date. Tester caméra/galerie/refus, extrait ambigu, choix de notion, aucun exercice d'un autre chapitre, parcours complet, conservation des résultats, ouverture annale, mode avion après chargement du bundle, changement de cours, lecture avec grands caractères. Évaluer sur iPhone et Android avant 5 élèves. Les anciennes données sont isolées. Pas de nouveau périmètre avant les tests physiques.
