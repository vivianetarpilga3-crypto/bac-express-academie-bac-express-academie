# BAC EXPRESS — PROJECT INFINITY

Source : https://bac-express-mobile-011-correctif.onrender.com/
Dépôt : https://github.com/vivianetarpilga3-crypto/bac-express-academie-bac-express-academie
Base demandée : ef80d69b1d870741b3fecc5faec02424a94aa442 (fix/mobile-0.11-rescue-preview-privacy)
Autre base à comparer : f12b565c4e1bb05a35d1d02a500d7c0953596be3 (fix/mobile-0.11-multi-course-photos).
Application : v2/apps/mobile. Expo 54, React Native 0.81.5, React 19.1, expo-sqlite, ts-fsrs 5.4.1 confirmés dans package.json de la base demandée.

## Contrat permanent
- Lire les instructions préexistantes, inventorier le code et comparer les branches avant de changer quoi que ce soit. Travailler dans une branche dédiée, jamais sur une branche stable. Ne pas écraser les données, secrets ou configurations Render existantes. Aucun déploiement, achat ou migration destructive sans validation explicite.
- Prendre le cahier des charges complet fourni par Ismaël comme périmètre cible. Le registre infinity/parite.csv est un inventaire initial d'exigences, pas une preuve de parité ou de vérification concurrentielle. Éclater, enrichir et sourcer chaque exigence; aucune suppression silencieuse.
- Priorité : cours d'abord, point d'arrêt, zéro mélange. Course Lock, Rescue, AutoPilot, Error Repair, Proof of Mastery, Gap Radar, Time Travel, Learning Profile, Live Copy, Coach, Point Engine, Stress Zéro.
- Mobile natif et web : conserver Expo si les preuves techniques le permettent. Préférer les composants réellement fonctionnels aux maquettes. Quatre onglets : Aujourd'hui, Rescue, Agent, Progression. Accès contextuel aux autres outils.
- Cognitive Luxury : #080B14, #141B2D, #C5FA42, #9575FF, #F5F7FA ; minimalisme pour les cours, éditorial pour les introductions, bento pour le tableau de bord, brutalisme ponctuel. Accessibilité, contraste, réduction du mouvement, commandes tactiles, aucune surcharge.
- Ne pas déclarer une notion maîtrisée sur une seule réponse : autonomie, transfert, réévaluation différée. Correction vérifiable et sourcée, pas de notes promises. Source illisible = demander confirmation.
- Confidentialité dès la conception : authentification, autorisation côté serveur, isolation des utilisateurs, minimisation, suppression/export, protection des mineurs et consentement pour enregistrement. Aucun secret dans le code ou les logs. Limiter les dépenses et les appels IA.

## Exécution
1. Audit et preuves de référence : git status, branches, comparaison des commits, scripts et dépendances, tests de référence, captures de chaque parcours. Consigner ce qui échoue avant intervention.
2. Déléguer aux 16 sous-agents selon leur spécialité; travailler en parallèle uniquement sur des périmètres indépendants. Les agents d'audit ne modifient pas le projet. Un seul responsable intègre les changements.
3. Commencer par un parcours vertical réellement fonctionnel : import multipage → point d'arrêt → cours → exercice → correction → exercice de transfert → rappel différé → sauvegarde et reprise. Puis enrichir les autres modules sans abandonner le registre.
4. À chaque lot : test unitaire, intégration, test de parcours, preuve visuelle et contrôle pédagogique. Vérifier mathématiques, réseau dégradé, confidentialité, accessibilité et reprise. Ne pas confondre test déclaré et exécuté.
5. Produire des PR petites et réversibles, sans fusion ou publication automatique. Proposer une préversion isolée et documenter les builds Expo web, iOS et Android.
6. Guardian : contrôles déterministes de disponibilité, tests planifiés et CI ; l'IA intervient sur anomalies. Définir alertes, budget, escalade et retour arrière. Les définitions de sous-agents ne sont pas un service permanent.

## Livrable de chaque lot
SHA, fichiers modifiés, décisions, commandes et résultats réels, captures, état du registre, limitations, coûts, prochaine étape. Ne jamais présenter une maquette, un test non exécuté ou un service non déployé comme opérationnel.
