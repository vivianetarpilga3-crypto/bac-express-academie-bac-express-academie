# Recette externe AI Bridge V2 — données synthétiques
La fonction de test est intégrée dans l'assistante du chapitre. Choisir un exercice, partager le prompt (ou sélectionner/copier le texte), ouvrir ChatGPT, Claude ou Gemini de son choix, coller uniquement le prompt original généré ; revenir avec le JSON brut dans Bac Express. Délai de 15 minutes ; après acceptation la requête est consommée dans la session. Si changement de chapitre ou sortie du composant, repartir d'une nouvelle requête. Pas de compte connecté, API, frais ni transfert de copie, profil ou historique. Le partage reste volontaire ; ne pas utiliser de données élèves.
## Quatre scénarios
| Contexte | Support | Réponse attendue (repère humain, pas contenu à envoyer) |
|---|---|---|
| Maths / Fonctions / variation | variations-complete | minimum -2 pour x=1 ; signe de f' négatif puis positif |
| Maths / Dérivation / tangent | tangent-approx | (3,1-0,7)/(1,8-0,2) ≈ 1,5 ; lecture approchée |
| Maths / Suites / arith | python-threshold, Python confirmé | valeurs 2,5,8,11,14 ; compteur 4 |
| Philo / Rêve et avenir / II | explication du chapitre | distinguer désir et bonheur, argumenter sans inventer de citation ni note |
Pour chacun des trois assistants, noter : date, nom du modèle si visible, type objet, JSON accepté oui/non, exactitude oui/non, respect du point d'arrêt oui/non, aide utile oui/non, temps et friction, défaut observé. Test négatif : changer de chapitre avant de coller ; modifier request_id ; ajouter une note ; rejouer la même réponse ; réponse après expiration. Toutes les réponses importées sont des propositions non vérifiées et ne modifient pas les moteurs. Une réponse peut respecter le JSON mais être fausse ou hors-sujet sémantiquement. La grille humaine est obligatoire.
Statut : aucune exécution indépendante sur Claude/Gemini/ChatGPT grand public observée à la création du document. Tests automatiques de structure uniquement ; ne pas les présenter comme des tests fournisseur.
