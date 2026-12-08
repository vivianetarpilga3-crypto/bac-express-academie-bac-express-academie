# Orchestration des 16 sous-agents

Les fichiers `.claude/agents/*.md` sont des **définitions** chargées par Claude Code quand
une session s'ouvre sur ce dépôt. Un agent n'est « opérationnel » que lorsqu'il a été
lancé sur une tâche et que son livrable a été vérifié ; l'historique réel des lancements
est tenu dans `infinity/JOURNAL.md`.

## Règles
1. L'orchestrateur (session principale) découpe, délègue et **intègre seul** : un fichier
   n'a qu'un agent écrivain à la fois.
2. Travaux d'écriture parallèles uniquement sur des périmètres disjoints ; sinon worktree
   isolé (`isolation: worktree`) puis intégration par l'orchestrateur.
3. Agents d'audit (pedagogy, security, performance, accessibility, qa) : lecture seule du
   code, écriture limitée à `infinity/reviews/`.
4. Chaque livrable est revu par un autre agent (tableau ci-dessous) avant intégration.
5. Aucun agent ne déploie, ne fusionne, ne touche aux secrets ni aux branches stables.

## Périmètres et revue croisée

| Agent | Écrit dans | Revu par |
|---|---|---|
| research | `infinity/research/`, propositions de lignes du registre | innovation, pedagogy |
| design-director | `v2/apps/mobile/src/design/` | accessibility, performance |
| mobile-engineer | `App.js`, `src/*.js` (écrans) | qa, accessibility |
| backend-engineer | `v2/services/` | security |
| ai-engineer | `v2/packages/contracts/`, `v2/services/ai/` | security, mathematics |
| pedagogy | `infinity/reviews/pedagogy-*` | mathematics |
| mathematics | `v2/packages/math-engine/` | pedagogy, qa |
| data-architect | `src/storage.*`, migrations | security, qa |
| qa | tests, `infinity/reviews/qa-*` | release-manager |
| security | `infinity/reviews/security-*` | guardian |
| performance | `infinity/reviews/performance-*` | mobile-engineer |
| accessibility | `infinity/reviews/accessibility-*` | design-director |
| innovation | `infinity/innovation/` | pedagogy |
| media-studio | `src/media/` | security (consentement), accessibility |
| release-manager | `infinity-ci.yml`, scripts de préversion, `eas.json` | security, guardian |
| guardian | `guardian/`, `infinity-guardian*.yml` | security, release-manager |

## Agents de développement ≠ services de surveillance
Les agents ci-dessus sont ponctuels (coût uniquement quand on les lance). La surveillance
continue est assurée par des programmes déterministes (`guardian/`) exécutés par GitHub
Actions ; un agent n'est sollicité qu'en cas d'anomalie, à partir du rapport produit.
