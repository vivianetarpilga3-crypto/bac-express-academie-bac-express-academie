# Guardian — surveillance indépendante de toute conversation Claude

Principe : **programmes déterministes d'abord, IA seulement sur anomalie.** Rien ici ne
déploie, n'écrit en production ni ne dépense sans accord.

| Contrôle | Où | Quand | Coût |
|---|---|---|---|
| Disponibilité, temps de réponse, page d'erreur servie en 200, contrat JSON d'API | `probe.mjs` + `targets.json` via `infinity-guardian.yml` | toutes les heures (+ manuel) | ≈ 1 min facturée par exécution, gratuit sur dépôt public |
| Incident : ouverture/mise à jour d'un ticket `guardian-incident` | `infinity-guardian.yml` | à chaque échec | 0 |
| Non-régression : moteur, maths (audit du catalogue), transfert, design system | `npm test` via `infinity-ci.yml` | chaque push sur `feature/project-infinity` | ≈ 10 min |
| Parcours E2E complet dans Chromium + captures | `scripts/qa/e2e-journey.cjs` | idem | inclus |
| Budget de taille des bundles web/android/ios | `bundle-budget.mjs` | idem | inclus |
| Garde-fou de coûts et de sécurité des workflows | `cost-guard.mjs` | idem (échoue si dépassement) | 0 |
| Dépendances, vulnérabilités, compatibilité SDK Expo | `infinity-weekly.yml` | lundi 04:23 UTC | ≈ 8 min |
| Autotest de Guardian (chaque mode de panne simulé) | `selftest.mjs` | CI + `infinity/verify.sh` | 0 |

## Limites connues (à ne pas masquer)
- Les déclenchements `schedule` de GitHub ne tournent **que sur la branche par défaut**
  (`main`) et peuvent être retardés : tant que `infinity-guardian.yml` n'est pas fusionné
  sur `main`, seule l'exécution manuelle (`workflow_dispatch`) est possible. Ce n'est pas
  une surveillance 24/7 garantie.
- Besoin d'alerte en moins de 5 minutes → service externe dédié (ex. une offre gratuite
  d'un service de supervision HTTP) pointant sur les mêmes URL : à décider, non configuré.
- Les instances Render gratuites peuvent s'endormir : `warnMs` signale la lenteur au réveil,
  seul `maxMs` (60 s) déclenche un incident.

## Analyse intelligente des anomalies
Le ticket d'incident contient le rapport structuré. L'analyse par un agent (sous-agent
`guardian` dans Claude Code, ou une action Claude Code GitHub déclenchée par le libellé
`guardian-incident`) n'est **pas activée** : elle demande une clé API en secret du dépôt
et a un coût par analyse. À activer seulement après accord sur un budget.

Commandes locales :
```sh
node guardian/selftest.mjs
node guardian/probe.mjs guardian/targets.json
node guardian/cost-guard.mjs .github/workflows --budget 1500
node guardian/bundle-budget.mjs v2/apps/mobile/dist-infinity-check
```
