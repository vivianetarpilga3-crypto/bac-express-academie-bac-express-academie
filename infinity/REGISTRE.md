# Registre fonctionnel BAC EXPRESS : états de cycle de vie

Fichier de données : `infinity/parite.csv`. Validation et synthèse :
`python3 -I infinity/research/validate_registry.py [--synthese | --write-registre] [--base <commit>]`.
Évaluation du 2026-12-08, faite en lisant le code de la branche `infinity/p2-research` au commit `56d2a74`
(`v2/**`, `guardian/**`, `.github/**`). `npm test` exécuté ce jour-là : 22 suites sur 22 vertes.
`guardian/selftest.mjs` : 17 assertions vertes.

## Colonnes
- Les 15 colonnes d'origine sont conservées. Leur texte est inchangé pour INF-001 à INF-266, et le script le vérifie.
- **`statut` (ancienne colonne, remplacée).** Elle mélangeait deux notions : la vérification de la source et l'avancement.
  - Elle n'est plus mise à jour.
  - Elle est vide pour les lignes ajoutées à partir de la Phase II (INF-267 et suivantes).
- **`verification_source`** : fiabilité de la source concurrente. Valeurs possibles : `Source vérifiée`, `Non confirmé`, `A auditer`. Elle est vide pour les lignes internes BAC EXPRESS.
  - Pour INF-001 à 266, elle reprend l'ancien `statut`.
  - Elle n'a changé que pour INF-080 et INF-117, à la suite de la recherche de la Phase II (voir `source_complementaire`).
- **`etat`** : l'un des 7 états définis ci-dessous.
- **`preuve_etat`** : fichiers de code, de test ou documents qui justifient l'état.
- **`source_complementaire`** : sources consultées pendant la Phase II, avec leur date.

## Les 7 états (définitions strictes, à ne pas confondre)
| État | Définition | Preuve exigée |
|---|---|---|
| Recensée | Fonctionnalité identifiée seulement | aucune |
| Documentée | Spécification ou critère d'acceptation écrit et testable | colonne `critere_acceptation` remplie |
| En développement | Code partiel dans la branche : une partie du critère n'est pas couverte | fichiers de code, et ce qui manque |
| Implémentée | Code complet dans la branche, sans test automatisé qui le couvre | fichiers de code |
| Testée | Un test automatisé couvre le critère, a été exécuté et est vert | fichier de test cité, date et commit de l'exécution |
| Déployée | Présente dans une préversion accessible publiquement | URL publique et SHA déployé |
| Validée sur appareil réel | Recette humaine documentée sur iPhone ou Android | compte rendu : appareil, OS, date, testeur, résultat |

État actuel des déploiements :
- **Déployée** : aucune ligne. La préversion Render INFINITY n'existe pas. La préversion privée sur claude.ai, visible seulement par l'auteur, n'est pas publique et ne compte pas.
- **Validée sur appareil réel** : aucune ligne, faute de recette humaine documentée à ce jour.

## Règles de passage
1. **Recensée → Documentée** : l'agent research ou pedagogy rédige un critère d'acceptation testable. La revue croisée suit `infinity/AGENTS.md`.
2. **Documentée → En développement ou Implémentée** : l'agent de développement propriétaire du périmètre fait le changement. La preuve est le chemin du code dans la branche.
3. **→ Testée** : seulement par l'agent qa ou l'orchestrateur, après une exécution réelle et verte d'un test qui couvre le critère, et non une partie de celui-ci. La preuve cite le fichier de test, la commande, la date et le SHA. Un test écrit mais pas exécuté ne compte pas.
4. **→ Déployée** : seulement par l'agent release-manager ou l'orchestrateur, avec l'accord explicite du propriétaire pour tout service. La preuve donne l'URL publique, le SHA servi et la sonde Guardian verte sur cette URL.
5. **→ Validée sur appareil réel** : seulement par un humain (l'auteur ou un testeur). Le compte rendu dans `infinity/reviews/` précise l'appareil, l'OS, la date, le parcours suivi et le résultat. Un agent ne peut pas attribuer cet état.
6. **Régression** : un test rouge ou un code retiré fait redescendre la ligne à l'état réellement prouvé.
7. **Aucune suppression** : on n'efface jamais une ligne. Pour écarter une fonctionnalité, on rédige une décision écrite dans `preuve_etat` ou dans une revue, et la ligne reste dans le registre.

## Principes d'évaluation appliqués
- **Fonctionnalité concurrente sans équivalent dans `v2/`** : état Documentée, puisque toutes ont un critère.
- **Critère qui n'est que trivialement respecté** parce que la fonctionnalité n'existe pas (par exemple « aucun classement public » sans aucun classement) : la ligne reste Documentée et n'est pas comptée comme Implémentée.
- **Testée** ne s'applique que si le test couvre le critère lui-même. Sinon, la ligne est En développement, et `preuve_etat` dit ce qui manque.
- **Le parcours E2E Chromium** (`e2e-journey.cjs`) n'a pas été relancé dans cette session. Il n'est donc jamais cité comme preuve de l'état Testée.
- **Lignes de la Phase II (INF-278 à INF-320)** : elles sont Documentées par défaut. Dix-neuf d'entre elles s'appuient sur du code déjà présent : FSRS en mode shadow, `equivalent()`, unités, raisonnement ligne à ligne, reprise de séance, AutoPilot, objets du laboratoire, polices, transitions, micro-interactions, Guardian. Pour ces lignes, l'état réel est indiqué afin de ne pas sous-déclarer ce qui existe.

## Synthèse par référence et par état (générée par le script)
<!-- SYNTHESE:DEBUT -->
| Référence | Rec. | Doc. | Dév. | Impl. | Test. | Dépl. | App. | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Photomath | 0 | 24 | 7 | 1 | 1 | 0 | 0 | 33 |
| Kartable | 0 | 21 | 3 | 0 | 5 | 0 | 0 | 29 |
| Quizlet | 0 | 37 | 2 | 0 | 1 | 0 | 0 | 40 |
| Astra AI | 0 | 23 | 2 | 0 | 2 | 0 | 0 | 27 |
| StudyFetch | 0 | 36 | 1 | 0 | 1 | 0 | 0 | 38 |
| Espiga/Alex | 0 | 13 | 0 | 0 | 0 | 0 | 0 | 13 |
| Knowunity | 0 | 26 | 1 | 1 | 0 | 0 | 0 | 28 |
| Anki | 0 | 30 | 1 | 0 | 2 | 0 | 0 | 33 |
| BAC EXPRESS | 5 | 4 | 11 | 4 | 12 | 0 | 0 | 36 |
| BAC EXPRESS (Phase II) | 0 | 24 | 16 | 2 | 1 | 0 | 0 | 43 |
| **Total** | **5** | **238** | **44** | **8** | **25** | **0** | **0** | **320** |

Légende : Rec. = Recensée, Doc. = Documentée, Dév. = En développement, Impl. = Implémentée, Test. = Testée, Dépl. = Déployée, App. = Validée sur appareil réel.

### Fonctionnalités concurrentes sans équivalent BAC EXPRESS (Recensée ou Documentée)

Aucune n'est abandonnée : chacune reste suivie dans le registre avec son critère d'acceptation (spécifier, ou écarter par une décision écrite).

- **Photomath** (24) : INF-001 Scan imprimé ; INF-002 Scan manuscrit ; INF-004 Reconnaissance de formules ; INF-005 Clavier scientifique ; INF-006 Calculatrice ; INF-007 Solveur symbolique ; INF-008 Résolution pas à pas ; INF-009 Méthodes alternatives ; INF-011 Problèmes rédigés ; INF-016 Arbres de probabilités ; INF-017 Géométrie dynamique ; INF-018 Suites ; INF-019 Intégrales ; INF-020 Équations différentielles ; INF-021 Tutoriels animés ; INF-022 Explications vocales ; INF-025 Simulations physiques ; INF-026 Circuits ; INF-027 Chimie ; INF-212 Retour « Cette solution était-elle utile ? » pour signaler une étape… ; INF-213 Solutions de manuels par titre ou ISBN (Plus) ; INF-214 Liste publique des contenus non pris en charge (stats/probas) ; INF-215 Cœur gratuit (étapes symboliques); Plus payant pour tutoriels, manuel… ; INF-216 Matrices, limites, polynômes de Taylor, séries couverts
- **Kartable** (21) : INF-029 Niveaux ; INF-030 Matières ; INF-033 Définitions ; INF-034 Propriétés ; INF-035 Démonstrations ; INF-036 Formules ; INF-037 Exemples ; INF-038 Méthodes ; INF-039 Fiches ; INF-040 Exercices progressifs ; INF-043 Sujets bac ; INF-044 Méthodologie ; INF-045 Prérequis ; INF-046 Favoris ; INF-048 Recherche ; INF-050 Téléchargement ; INF-051 Validation pédagogique ; INF-230 Assistant IA « Alfa » réservé aux abonnés ; INF-231 Tableau de suivi parental (Premium) ; INF-233 10 contenus gratuits à l’inscription; Premium illimité ; INF-234 Tarifs Premium mensuel / année scolaire / 2 ans
- **Quizlet** (37) : INF-052 Flashcards manuelles ; INF-053 Flashcards IA ; INF-054 Cartes texte ; INF-055 Cartes images ; INF-056 Cartes audio ; INF-057 Schémas ; INF-058 Cartes à trous ; INF-059 Masquage image ; INF-060 QCM ; INF-061 Vrai faux ; INF-062 Questions ouvertes ; INF-063 Dictée ; INF-064 Orthographe ; INF-065 Tests personnalisés ; INF-066 Tests chronométrés ; INF-067 Apprentissage adaptatif ; INF-068 Jeux association ; INF-069 Jeux rapidité ; INF-070 Jeux blocs ; INF-071 Jeux mémoire ; INF-072 Activités collectives ; INF-073 Dossiers ; INF-074 Partage ; INF-075 Fiches automatiques ; INF-076 Résumés ; INF-077 Podcasts ; INF-217 Création d’un set par scan de document (mobile) ; INF-218 Export des sets en texte ; INF-219 Impression des sets ; INF-220 Étiquettes pour organiser les contenus ; INF-223 Progression hors ligne synchronisée au retour en ligne ; INF-224 Plus: quotas (tests, solutions, rounds Learn) et Plus Unlimited ; INF-225 Classes réservées aux enseignants; élèves utilisent dossiers et tags ; INF-226 Devoirs assignés par l’enseignant ; INF-227 Contenu conservé après fin d’abonnement (fonctions premium retirées à… ; INF-228 Tuteur IA Q-Chat arrêté (juin 2025) ; INF-229 Magic Notes: formats docx pdf pptx et limite de longueur
- **Astra AI** (23) : INF-080 Assistant vocal ; INF-082 Aide devoirs ; INF-083 Import notes ; INF-084 Import PDF ; INF-085 Import photos ; INF-086 Import présentations ; INF-087 Import examens ; INF-088 Objectifs ; INF-089 Dates examens ; INF-091 Parcours personnalisé ; INF-092 Leçons interactives ; INF-093 Podcasts ; INF-094 Vidéos ; INF-095 Examens oraux ; INF-096 Examens écrits ; INF-097 Évaluation orale ; INF-099 Difficulté adaptative ; INF-100 Rapports ; INF-101 Espace enseignant ; INF-102 Espace parent ; INF-235 Abonnement Plus mensuel et annuel (achats intégrés) ; INF-276 Démarrage gratuit sans carte avec limite quotidienne ; Plus débloque… ; INF-277 Préparations par examen : premier thème gratuit, autres thèmes débloq…
- **StudyFetch** (36) : INF-103 Import audio ; INF-104 Import vidéo ; INF-105 Liens autorisés ; INF-106 Enregistrement avec autorisation ; INF-107 Transcription ; INF-108 Prise de notes ; INF-109 Questions sur documents ; INF-110 Provenance précise ; INF-111 Cartes conceptuelles ; INF-112 Schémas ; INF-113 Génération cours ; INF-114 Fiches ; INF-115 Résumés ; INF-117 Exercices ; INF-118 Examens ; INF-119 Podcasts interactifs ; INF-120 Vidéos pédagogiques ; INF-121 Jeux générés ; INF-122 Dossiers ; INF-123 Bibliothèque ; INF-125 Correction devoirs ; INF-126 Barème ; INF-127 Dissertation ; INF-128 Comparaison tentatives ; INF-129 Impression ; INF-130 Export ; INF-131 Intégrations scolaires ; INF-236 Gratuit limité à 2 téléversements au total ; INF-237 Personnalités de tuteur et pratique par scénarios ; INF-238 Import calendrier Canvas (classes et échéances) ; INF-239 Quiz prêts à assigner avec corrigés pour enseignants ; INF-240 API de composants (cartes, tests, audio, visuels, chat) ; INF-272 Assistant Spark.E : dictée, image jointe, navigation web, recherche d… ; INF-273 Aide « discuter de cette question » dans les quiz et tests, explicati… ; INF-274 Générateur de plan d'étude ; INF-275 Mini-apps créatives et vidéos récapitulatives au format court
- **Espiga/Alex** (13) : INF-132 Clavier bilingue ; INF-133 Traduction ; INF-134 Conjugaison ; INF-135 Vocabulaire personnel ; INF-136 Mini leçons ; INF-137 Test de niveau ; INF-138 Défis ; INF-139 Widgets ; INF-140 Notifications ; INF-141 Partage système ; INF-142 Actions rapides ; INF-143 Synchronisation ; INF-144 Hors connexion
- **Knowunity** (26) : INF-145 Bibliothèque communautaire ; INF-146 Fiches partagées ; INF-147 Collaboration ; INF-148 Groupes ; INF-149 Classes virtuelles ; INF-150 Emploi du temps ; INF-151 Calendrier ; INF-152 Objectifs ; INF-153 Coach ; INF-154 Révisions vocales ; INF-155 Défis ; INF-156 Signalements ; INF-157 Modération ; INF-158 Validation ; INF-241 Tableau parent: durée, fréquence, scores de quiz, sans contenu des ch… ; INF-242 Relance parent via WhatsApp si inactivité ; INF-243 Examens blancs IA au format réel + prédiction de note ; INF-244 Import PDF/photos/liens/YouTube > fiches, quiz, résumés ; INF-247 Pro annuel; résiliation via la boutique d’achat ; INF-248 Notification in-app et e-mail si un contenu signalé est sanctionné ; INF-249 Leaderboard hebdomadaire sur le web ; INF-267 Tableau blanc IA : l'assistant explique à voix haute en dessinant ; t… ; INF-268 Note d'étude illustrée générée depuis le chat (réservée à Pro) ; INF-269 Correction d'examens : résultat visible en gratuit, explications rése… ; INF-270 Formule gratuite : série (streak) conservée, limite quotidienne d'usa… ; INF-271 Formule Max fermée aux nouveaux abonnés (abonnés existants conservés)
- **Anki** (30) : INF-160 Dates de rappel ; INF-161 Rétention ; INF-162 Difficulté ; INF-163 Cartes à trous ; INF-164 Masquage images ; INF-165 Multimédia ; INF-166 Modèles ; INF-167 Étiquettes ; INF-169 Statistiques ; INF-170 Synchronisation ; INF-171 Import ; INF-172 Export ; INF-173 Hors connexion ; INF-174 Intervalles adaptatifs ; INF-175 Réactivation ; INF-195 Détection des « sangsues » (cartes oubliées ≥ 8 fois) avec suspension ; INF-196 Easy Days: réduire la charge certains jours de la semaine ; INF-198 Limites quotidiennes de nouvelles cartes et de révisions ; INF-199 Étapes d’apprentissage et de réapprentissage (minutes) ; INF-200 Enfouissement des cartes sœurs (siblings) le même jour ; INF-201 Rendu MathJax et LaTeX pour les formules ; INF-202 Sauvegardes automatiques locales et restauration ; INF-203 Avertissement de doublon sur le premier champ ; INF-204 Quatre boutons de réponse (À revoir, Difficile, Correct, Facile) avec… ; INF-205 Simulateur et aide à la décision pour la rétention (charge estimée) ; INF-206 Tableau de rétention réelle (cartes jeunes/matures) ; INF-207 Fuzz aléatoire sur les intervalles ; INF-208 Recherche avancée et recherches sauvegardées ; INF-209 AnkiWeb gratuit; AnkiDroid gratuit; AnkiMobile iOS payant (achat uniq… ; INF-210 Suppression des données AnkiWeb après 6 mois sans synchro
<!-- SYNTHESE:FIN -->
