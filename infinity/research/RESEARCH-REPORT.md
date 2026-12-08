# BAC EXPRESS : rapport de recherche concurrentielle

Date de vérification : 2026-12-08. Livrable associé : `parite-enrichi.csv` (249 lignes : 194 d'origine + 55 nouvelles, INF-195 à INF-249).

## 1. Méthode et avertissement principal

- **L'accès direct aux pages était bloqué.** Dans cette session, le réseau sortant n'autorisait pas les domaines des concurrents. WebFetch et curl ont échoué sur photomath.com, support.google.com, kartable.fr, quizlet.com, help.quizlet.com, astra-ai.co, studyfetch.com, knowunity.fr, apps.ankiweb.net, docs.ankiweb.net et apps.apple.com (erreur DNS ENOTFOUND, code 000).
- **Méthode de repli 1 : le moteur de recherche (WebSearch).** Je l'ai limité aux domaines officiels (centres d'aide, sites des éditeurs, fiches App Store et Google Play). Le moteur renvoie l'URL de la page et des extraits de son texte. Le statut « Source vérifiée » veut donc dire : un extrait indexé de la page officielle citée confirme la fonctionnalité. **Je n'ai pas lu ces pages en entier dans un navigateur.**
- **Méthode de repli 2 : le dépôt GitHub d'Anki.** Pour Anki, j'ai lu en entier les sources Markdown du manuel officiel (dépôt `ankitects/anki-manual`, le même contenu que docs.ankiweb.net), via raw.githubusercontent.com, qui était accessible. Ce sont les seules pages lues intégralement.
- **Seuls les liens réellement consultés sont cités.** Pour Anki, ce sont les URL raw GitHub. Pour les autres, ce sont les URL renvoyées par le moteur pour les extraits utilisés.
- **Pour lire directement les pages,** il faut autoriser ces domaines dans les réglages réseau de l'environnement, puis relancer l'audit des lignes « A auditer ».

## 2. Pages consultées et constats

### Photomath (extraits du centre d'aide Google et de l'App Store)
- support.google.com/photomath/answer/14328660 (présentation) : les étapes de résolution symbolique, générées automatiquement, sont gratuites.
- …/answer/14333327 (scanner et modifier) : un seul problème par cadre. L'écriture manuscrite doit être lisible. Le problème reconnu peut être corrigé avec l'icône crayon.
- …/answer/14335006 : il existe un clavier mathématique pour la saisie manuelle.
- …/answer/14332812 : le parcours est « Afficher la solution », puis choix parmi plusieurs méthodes, puis étapes détaillées. Un formulaire demande si la solution a été utile.
- …/answer/14328427 (contenus pris en charge) :
  - graphes de nombreuses familles de fonctions (racines, extrema, asymptotes) ;
  - limites, dérivées, primitives, intégrales, aire sous la courbe ;
  - équations différentielles, Taylor, séries, matrices ;
  - géométrie de base.
- …/answer/14334647 (contenus non pris en charge) : analyse de données, statistiques et probabilités, inéquations trigonométriques.
- …/answer/14330572 et …/answer/14334648 (Plus, payant) :
  - plus de 400 tutoriels animés, avec voix off ;
  - solutions de manuels, par titre ou ISBN ;
  - indices et étapes de troisième niveau ;
  - solutions personnalisées pour les problèmes rédigés et la géométrie.
- …/answer/14328126 : interface disponible en 32 langues.
- apps.apple.com/us/app/photomath/id919087726 :
  - graphes interactifs, vidéos, méthodes multiples, calculatrice scientifique avancée ;
  - domaines couverts, dont « Sequences » ;
  - animations sur certaines étapes.

### Kartable (extraits du site, du support et de l'App Store)
- kartable.fr et /premium :
  - plus de 100 000 contenus : cours, exercices, quiz, QCM, fiches, annales ;
  - en gratuit, 10 contenus seulement ;
  - Premium : accès illimité, corrections détaillées, fiches PDF, évaluation instantanée, suivi parental.
- support.kartable.fr (article « Combien coûte l'abonnement ») : 14,99 € par mois, 9,99 € par mois sur une année scolaire, 7,99 € par mois sur deux ans.
- /terminale/mathematiques/specialite :
  - 4 thèmes et 17 leçons ;
  - cours rédigés par des enseignants de l'Éducation nationale, conformes au programme en vigueur.
- /terminale/mathematiques/revisions-du-bac : fiches bac, exercices type bac, méthodologie.
- Fiche App Store id825500330 :
  - 19 matières, 11 niveaux ;
  - évaluation des lacunes, puis parcours personnalisé ;
  - téléchargement hors ligne en Premium ;
  - chatbot IA « Alfa » réservé aux abonnés (refonte 8.0.0).

### Quizlet (extraits du centre d'aide et du site)
- help.quizlet.com, article « Studying on Quizlet » :
  - Learn est adaptatif et passe par Plus ; le nombre de séries est limité en gratuit ;
  - les modes Write et Spell sont intégrés aux options de Learn ;
  - un seul test d'entraînement par set en gratuit ;
  - jeux Match et Blocks ; Gravity n'existe plus.
- Articles d'aide sur la création :
  - images personnelles : Plus ; la galerie gratuite n'est disponible que sur le web ;
  - audio personnalisé : Plus ;
  - sets de schémas : Plus, au moins 2 points ;
  - création d'un set par scan de document ;
  - QCM ; export ; impression ; étiquettes ; dossiers ; partage des sets publics ;
  - classes réservées aux enseignants.
- Hors ligne (article « Studying offline ») :
  - uniquement dans les apps mobiles ;
  - 8 sets récents enregistrés automatiquement ;
  - progression synchronisée au retour en ligne ;
  - fonction présentée comme réservée aux abonnés.
- quizlet.com/features/test : choix des formats (QCM, vrai/faux…) et minuteur optionnel.
- quizlet.com/features/ai-flashcard-generator et article d'aide Magic Notes/Study Guides : notes ou PDF transformés en plan et cartes.
- quizlet.com/upgrade et article d'aide « Subscribing » :
  - Plus à environ 2,99 $ par mois, avec quotas (20 séries de Learn par mois, 3 tests) ;
  - Plus Unlimited.
- quizlet.com/blog/meet-q-chat : le tuteur IA Q-Chat a été arrêté en juin 2025.
- Quizlet Live (articles d'aide sur les modes équipes et individuel) et Blast : jeux collectifs lancés depuis le web.

### Astra AI (fiche App Store et extraits d'astra-ai.co)
- apps.apple.com/us/app/astra-ai-study-exam-prep/id6751030141 :
  - tuteur IA maths, physique, chimie ;
  - modes « Exam Prep », « Solver » (photo) et « Socratic » ;
  - leçons alignées sur le programme du pays ;
  - abonnement Plus mensuel ou annuel.
- astra-ai.co/exam-prep/ :
  - entrées : date d'examen, note visée ; import de notes, PDF, anciens sujets, photos, vidéos, liens ;
  - sorties : plan d'étude, cartes, quiz, podcasts, exercices ;
  - réponse à l'oral ou test écrit en fin de plan ;
  - parents et enseignants peuvent téléverser des supports.
- astra-ai.co/en-IN/ib-math/ : examens blancs et oraux dans les offres payantes.
- FAQ de la page d'accueil : rapports de progression hebdomadaires pour les parents.

### StudyFetch (extraits du site et de la documentation)
- /features/sparke et /features/sparky :
  - tuteur IA, par chat ou à la voix ;
  - quiz, cartes et notes générés automatiquement ;
  - enregistrement de cours avec transcription ;
  - centre de répétition espacée.
- /docs/tutorial-doc-format/chatfeature : choix des supports, historique, personnalités, scénarios.
- /docs/docs/6a542e364aad29a96f070b20 : 2 téléversements au total en gratuit, illimité en Premium.
- /section/live-ai-note-taker-for-lectures : nombre d'enregistrements par mois limité en gratuit.
- /cheat-sheet-maker : fiche d'une page à partir de PDF, diapositives, Google Docs, photos ou YouTube.
- /features/audio-recap : récapitulatif audio de 6 à 45 minutes.
- /explainer-video : vidéo animée générée.
- /essay-grader : correction d'une rédaction selon une grille.
- /features/arcade : jeux.
- /enterprise/institution : intégration LTI 1.3 (Canvas, Blackboard, Schoology, D2L, Google Classroom).
- /changelog/weekly-2026-09-21 : import du calendrier Canvas.
- /docs/components/introduction : API de composants.
- La page d'accueil annonce des citations vers les documents d'origine.
- **/docs/assistant n'a pas été trouvée** par le moteur. Les pages du tutoriel chat et de la FAQ ont servi à la place.

### Knowunity (extraits du site, du centre d'aide et des stores)
- knowunity.fr : « coach scolaire IA » (Knowie).
- /ai/studio : sources (PDF, photos, liens, YouTube) transformées en fiches, quiz, résumés ; questions sur ses documents.
- /ai/exam-prep : examens blancs IA au format réel et prédiction de note.
- knowunity.com/help/…/study-plans-and-the-timetable : plans découpés en sessions datées ; emploi du temps (ajout, scan, partage).
- /help/parents :
  - le tableau parent montre durée, fréquence, scores et journal ;
  - il ne montre ni les chats ni les fichiers téléversés ;
  - relance possible par WhatsApp.
- /pro-plan :
  - « contenu certifié qualité » dans les deux offres ;
  - Pro environ 49,99 € par an sur le site.
- /help/subscriptions-and-billing : résiliation via la boutique d'achat.
- /about/safety : prévention, modération, escalade.
- Article d'aide sur le signalement : tout utilisateur peut signaler, et l'auteur est notifié si une sanction est prise.
- App Store et Google Play :
  - bibliothèque communautaire ;
  - ligue XP hebdomadaire (30 élèves, de Bronze à Or) ;
  - révision vocale dans le plan ;
  - suivi de maîtrise par chapitre.
- La fiche Google Play cible surtout GCSE/A Level.

### Anki (manuel lu intégralement via GitHub, plus extraits d'apps.ankiweb.net)
- Fichiers lus : deck-options.md, studying.md, editing.md, stats.md, leeches.md, filtered-decks.md, math.md, syncing.md, backups.md, exporting.md, importing, searching.md, media.md, templates/generation.md, getting-started.md, background.md.
- **FSRS :** rétention visée de 90 % par défaut, bouton « Optimize » ; la charge de travail monte vite au-delà de 90 %.
- **Réglages des paquets :** Easy Days, limites quotidiennes, étapes d'apprentissage et de réapprentissage.
- **Cartes difficiles :** sangsues (seuil de 8 oublis, suspension), enfouissement des cartes sœurs, « fuzz » sur les intervalles.
- **Types de cartes :** cloze, Image Occlusion, MathJax/LaTeX.
- **Statistiques :** stabilité, difficulté, tableau de rétention réelle.
- **Retard :** reprise après une pause sans repartir de zéro.
- **Données :** sauvegardes automatiques ; synchro AnkiWeb avec suppression des données après 6 mois d'inactivité.
- **Prix (apps.ankiweb.net) :** ordinateur et AnkiDroid gratuits, AnkiMobile payant.

## 3. Pages inaccessibles et non trouvées
- **Accès direct impossible** (blocage réseau de la session) : les 13 URL de départ fournies.
- **Alex (« Espiga/Alex »)** : la fiche App Store id6805045670 n'a pas pu être ouverte. Deux recherches n'ont trouvé aucune app « Alex apprends des langues » avec cet identifiant. Les lignes INF-132 à INF-144 sont donc « Non confirmé ».
- **TikTok** : non accessible et non consulté.
- **studyfetch.com/docs/assistant** : page introuvable via le moteur.

## 4. Synthèse par concurrent

| Concurrent | Forces constatées | Modèle gratuit / premium constaté | Lacunes exploitables par BAC EXPRESS |
|---|---|---|---|
| Photomath | Scan d'énoncés et de manuscrits, étapes de résolution, graphes, analyse jusqu'aux équations différentielles | Étapes symboliques gratuites ; Plus pour tutoriels, indices, manuels, problèmes rédigés | Solution donnée immédiatement ; probabilités et statistiques non prises en charge ; pas de cours ; aucune physique-chimie ni philosophie |
| Kartable | Programme officiel, cours écrits par des enseignants, annales, méthodologie | 10 contenus gratuits ; Premium de 7,99 à 14,99 € par mois (corrections, PDF, hors ligne, suivi parental, IA Alfa) | Gratuit très limité ; corrections accessibles sans tentative préalable ; pas de preuve de maîtrise différée constatée |
| Quizlet | Cartes, Learn adaptatif, tests configurables, jeux, hors ligne mobile | Plus avec quotas (Learn, tests) ; images, audio et schémas payants | Pas de cours ; contenu communautaire non vérifié ; mélange possible ; tuteur IA arrêté |
| Astra AI | Tuteur socratique, plan jusqu'à la date d'examen, imports multiples, oraux | Gratuit limité ; Plus mensuel ou annuel ; oraux et examens blancs payants | Le mode solveur donne la réponse ; alignement sur le bac français non vérifié |
| StudyFetch | Tout est généré à partir des documents de l'élève, avec citations ; correction de rédaction selon une grille ; intégrations LMS | 2 téléversements en gratuit ; Premium illimité | Pas de cours de référence ; contenu généré non relu ; orienté université et États-Unis |
| Knowunity | Communauté, studio IA, plans datés, examens blancs, tableau parent respectueux | Fonctions de base gratuites ; Pro environ 50 € par an | Contenu communautaire de qualité variable ; ligue XP (pression sociale) ; fiches store tournées vers GCSE |
| Anki | FSRS, contrôle fin, cloze, Image Occlusion, LaTeX, statistiques, sangsues | Ordinateur, web et Android gratuits ; iOS payant | Complexe pour un lycéen ; aucun contenu fourni ; auto-évaluation déclarative |
| Alex | Non vérifié | Non vérifié | — |

## 5. Top 15 des priorités pour BAC EXPRESS
Ces priorités respectent la philosophie du produit : cours d'abord, point d'arrêt, zéro mélange de chapitres, preuves différées, pas de solution avant réflexion.

1. **Verrou « cours d'abord » (Course Lock + Point Engine).** Aucun exercice, carte, annale ni réponse du tuteur au-delà du dernier point étudié. C'est la lacune commune à Photomath, Quizlet, StudyFetch et Astra.
2. **Indices progressifs gratuits à trois niveaux** avant toute correction. Chez Photomath, c'est payant.
3. **Corrections verrouillées tant qu'aucune tentative n'est soumise.** Chez Kartable, Premium donne la correction directement.
4. **Planificateur FSRS sans réglage**, avec rétention visée de 90 % et charge plafonnée selon la date du bac (Anki, Easy Days).
5. **Preuve de maîtrise différée** (réussite à J+3 et J+10), au lieu du score instantané de Quizlet ou Knowunity.
6. **Sangsue vers Error Repair.** Après des échecs répétés, retour à la section de cours plutôt que suspension (Anki).
7. **Séances mono-chapitre**, un paquet par chapitre, sans mélange (contraste avec les paquets filtrés et le contenu communautaire).
8. **Vérification de l'équivalence symbolique** des réponses, avec saisie LaTeX et clavier Terminale.
9. **Couvrir les manques de Photomath :** tableaux de signes et de variations à remplir, arbres de probabilités.
10. **Physique-chimie et philosophie de Terminale.** Ces matières ne sont couvertes par aucun outil de calcul, et seulement en partie par Kartable.
11. **Correction de dissertation de philosophie sur grille**, sans jamais rédiger à la place de l'élève (contraste avec le correcteur de StudyFetch).
12. **Hors ligne gratuit pour le chapitre en cours**, avec synchronisation sans perte (payant chez Quizlet et Kartable).
13. **Guardian :** tableau parent sans accès aux messages (bonne pratique Knowunity), centré sur les preuves de maîtrise.
14. **Contenu relu par des enseignants et traçable.** Provenance par paragraphe et critères de validation publiés (Kartable, Knowunity, StudyFetch).
15. **Mode Stress Zéro par défaut :** ni minuteur, ni classement public (contraste avec la ligue XP de Knowunity), plus Rescue pour reprendre après un retard (Anki, « Falling Behind »).

## 6. Limitations
- **Aucune page concurrente n'a été lue en entier, sauf le manuel d'Anki.** Les extraits du moteur peuvent être tronqués, datés ou mal résumés. Plusieurs extraits signalaient eux-mêmes des contradictions : prix Kartable (13,99 ou 14,99 €), accès payant ou non à Learn chez Quizlet, nom du tuteur StudyFetch (Spark.E ou Sparky).
- **Prix et quotas** relevés à titre indicatif. Ils varient selon les pays et les stores.
- **Pas de test réel des apps** (aucun compte, aucun appareil). Le parcours décrit est celui des pages, pas celui observé.
- **Les 19 lignes BAC EXPRESS (INF-176 à 194) restent « A auditer ».** Ce sont des fonctions internes, sans source externe. J'ai seulement rempli un critère d'acceptation proposé.
- **Bilan des statuts :**
  - « Source vérifiée » : 169 lignes, dont 114 d'origine et les 55 nouvelles ;
  - « Non confirmé » : 34 lignes, dont les 13 lignes Alex ;
  - « A auditer » : 46 lignes.
- **Champs non touchés :** les colonnes dependances et cout n'ont pas été remplies.
- **Les liens url_a_consulter d'origine n'ont pas été modifiés.**
- **Critères génériques :** pour les lignes « hors cible » ou « non prioritaire », le critère d'acceptation est une décision de revue produit écrite.

## Phase II : complément du 2026-12-08 (branche `infinity/p2-research`)

### Méthode
- **Accès direct testé de nouveau avec curl.** Toutes les URL de référence et presque tous les miroirs (web.archive.org, play.google.com, fr.wikipedia.org) sont refusés par le proxy de la session, avec une erreur 403 « no rule or network setting allows this host ». Le détail et la procédure de déblocage sont dans `NETWORK.md`.
- **Seuls les accès suivants fonctionnent :**
  - raw.githubusercontent.com ;
  - api.github.com ;
  - le moteur WebSearch.
- **Aucune page concurrente n'a été lue en entier pendant cette phase.** Les constats ci-dessous reposent sur les extraits indexés renvoyés par WebSearch, limité aux domaines officiels.

### Constats nouveaux (extraits indexés)
- **Alex / Espiga (id6805045670) : application non identifiée.**
  - Deux recherches (identifiant, nom, « Espiga ») n'ont trouvé que d'autres applications de langues.
  - La fiche App Store n'a pas pu être ouverte (proxy 403 ; WebFetch ENOTFOUND).
  - Les lignes INF-132 à INF-144 restent « Non confirmé ».
- **Astra AI**
  - Démarrage gratuit sans carte bancaire, avec une limite quotidienne.
  - Plus rend illimités le tuteur, les examens blancs et les podcasts. Le prix n'apparaît que dans l'application.
  - Pages de préparation par examen : le premier thème est gratuit, les autres sont débloqués par une offre supérieure.
  - Le mode Socratique procède par questions et indices ; le mode Solver donne les étapes.
  - Aucun extrait ne confirme un tuteur vocal : INF-080 passe en « Non confirmé ».
- **StudyFetch**
  - La documentation du chat (Spark.E) décrit :
    - la dictée et l'image jointe ;
    - la navigation web et la recherche d'articles académiques avec liens ;
    - le renvoi à l'emplacement exact dans les supports ;
    - les personnalités et les scénarios ;
    - l'aide « discuter de cette question » dans les tests.
  - La page /tools liste notamment :
    - un générateur de tests d'entraînement (INF-117 passe en « Source vérifiée ») ;
    - un générateur de plan d'étude ;
    - des mini-apps et des vidéos récapitulatives courtes.
  - Selon les extraits, l'usage de base est gratuit.
- **Knowunity**
  - Gratuit : lecture des notes, chat IA, cartes et quiz, série, avec une limite quotidienne d'usage IA (« énergie »).
  - Pro : bien plus d'usage, pas de publicité, note d'étude illustrée, correction de tests et meilleures notes.
  - Max n'est plus vendu aux nouveaux abonnés.
  - Le tableau blanc IA est expliqué à voix haute. Les articles d'aide se contredisent sur sa limite en gratuit : 1 ou 2 questions sur 5 jours.
  - En gratuit, les explications de correction d'examen sont verrouillées.

### Registre
- **11 lignes concurrentes ajoutées** (INF-267 à 277), toutes Documentées avec un critère testable.
- **43 exigences de Phase II ajoutées** (INF-278 à 320) :
  - FSRS en production, cartes issues des erreurs, réponse libre, transferts de physique-chimie, unités, Live Copy, export des données, reprise exacte, AutoPilot ;
  - 17 objets du laboratoire ;
  - 9 supports du Studio, avec provenance ;
  - 4 lignes de design ;
  - 4 lignes Guardian.
- **Nouvelles colonnes :** `verification_source`, `etat` (7 états), `preuve_etat` et `source_complementaire`. Les définitions et la synthèse sont dans `infinity/REGISTRE.md`, la validation dans `validate_registry.py`.

### Limites
- Extraits indexés seulement. Plusieurs se contredisent (limites du tableau blanc, nom du tuteur StudyFetch).
- Aucun test réel des applications.
- TikTok n'a pas été consulté.
