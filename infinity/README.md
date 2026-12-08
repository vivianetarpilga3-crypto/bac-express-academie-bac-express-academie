# Installation prudente
1. Ouvrir Claude Code sur le dépôt existant et fournir le cahier des charges complet.
2. Comparer les branches corrective et multipages; créer une nouvelle branche depuis le commit choisi et garder la référence de départ.
3. Examiner ces fichiers avant de les intégrer. Fusionner le contenu de CLAUDE-INFINITY.md dans CLAUDE.md sans effacer les instructions existantes. Copier les définitions .claude/agents uniquement si elles n'écrasent pas des fichiers existants. Placer infinity/ et le workflow à la racine du dépôt.
4. Exécuter `bash infinity/verify.sh` depuis le dépôt après validation de la configuration npm. Ce script n'installe rien si le lockfile attendu manque. Adapter le script au gestionnaire de paquets réel, après audit.
5. Le workflow Guardian est manuel par défaut : il vérifie uniquement la disponibilité HTTP. Après validation, proposer une cadence et un service externe si un contrôle toutes les cinq minutes est indispensable. Les workflows GitHub planifiés nécessitent la branche par défaut et peuvent être retardés; pas de garantie de surveillance 24/7.
6. Le registre est une base de travail: exigences extraites des briefs, non des résultats de tests. Ajouter liens précis, dates, coût, critères individuels et état vérifié après audit. Les sources indiquées sont des points de départ, pas une preuve de chaque ligne.

Ce kit ne contient pas une réécriture complète de l'application ni des services déployés. Aucun accès, clé ou secret n'est inclus.
