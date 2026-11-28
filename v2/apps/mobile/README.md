# Mobile 0.5 — Chapitre verrouillé
Pilote non fusionné. Aucune dépense IA, aucun upload. 9 points d’arrêt : 6 maths, vitesse et accélération en physique, liberté en philosophie. Corpus original non relu, non exhaustif. Photo/galerie et extrait local ; pas d’OCR, import PDF direct ni résumé réel de document. L’utilisateur confirme matière, chapitre, dernier point étudié. Si non couvert, ne pas sélectionner une autre notion. Seul le contexte est persisté ; les fichiers temporaires restent sous gestion OS.
## Lancement
```sh
git clone --branch feature/mobile-0.5-chapter-lock https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie.git
cd bac-express-academie-bac-express-academie/v2/apps/mobile
npm install
npx expo install --check
npm test
npx expo start --go
```
Expo SDK 54, version Expo Go compatible requise. 
## Quatre parcours
Comprendre : fiche de référence originale, pas le résumé de l’extrait. Mémoriser : règles/méthodes. Entraînement : variantes originales ; deux références d’annales maths héritées, consultation du PDF seulement, prérequis non confirmés donc pas de séance d’annale automatique. Réparer : photo locale, blocage déclaré, moteur guidé maths existant ou autoévaluation locale en physique/philo. Pas de notation de copie. Philo : dissertation ou explication d’un passage fourni par l’élève, autoévaluation sans note. Assistante : réponses prédéfinies filtrées par le contexte, ton taquin facultatif, pas de LLM.
## Contrat et tests
chapter-lock.mjs : confirmContext valide matière/chapitre/point/session/méthode ; lockedPlan exige un contexte confirmé et un mode ; gradePractice ne crée aucune preuve de maîtrise ; coach est local. 28 + 17 + 23 assertions exécutées dans un runtime JS isolé. Consultation récente enregistrée localement : une vérification différée dans les 24 h est traitée comme aidée (règle prudente, à calibrer). Ce contrôle UI/persistance n’a pas encore été testé sur appareil.
## Validation physique à réaliser
iPhone ET Android : lancer, thème, caméra/refus/galerie, extrait, choisir vitesse (aucune accélération ni chimie dans la séance), quatre modes séparés, changer de matière, philo rédigée sans note, aide contextuelle, réparation maths complète, sauvegarde/reprise, consultation récente avant rappel, vérifier annale non lancée, mode avion après chargement, textes agrandis. 5 élèves seulement après validation technique et confidentialité. Pas de commercialisation ni données identifiantes. Anciennes données isolées.
## Sources
https://eduscol.education.gouv.fr/5817/programmes-et-ressources-en-mathematiques-voie-gt
https://eduscol.education.gouv.fr/5829/programmes-et-ressources-en-physique-chimie-voie-gt
https://eduscol.education.gouv.fr/5826/programmes-et-ressources-en-philosophie-voie-gt
