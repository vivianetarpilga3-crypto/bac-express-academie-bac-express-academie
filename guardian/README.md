# Guardian — surveillance indépendante de toute conversation Claude

Principe : **programmes déterministes d'abord, IA seulement sur anomalie.** Rien ici ne
déploie, n'écrit en production ni ne dépense sans accord.

| Contrôle | Où | Quand | Coût |
|---|---|---|---|
| Disponibilité, temps de réponse, page d'erreur servie en 200, contrat JSON d'API | `probe.mjs` + `targets.json` via `infinity-guardian.yml` | toutes les heures (+ manuel) | ≈ 1 min facturée par exécution, gratuit sur dépôt public |
| Incident : ouverture/mise à jour d'un ticket `guardian-incident` | `infinity-guardian.yml` | à chaque échec | 0 |
| Parcours de fumée distant en lecture seule (GET/HEAD uniquement, contexte vierge, onglets, manifeste, commit servi) | `scripts/qa/e2e-remote.cjs` via le job `remote-smoke` d'`infinity-guardian.yml` | 1×/jour (06:17 UTC) + manuel, **seulement si** la variable de dépôt `INFINITY_PREVIEW_URL` existe | ≈ 4 min |
| Secrets dans les fichiers suivis (clés privées, jetons GitHub/npm/Render/Anthropic/OpenAI/AWS/Google/Slack/Stripe, `EXPO_TOKEN=…`, `.env` versionné) ; sortie masquée | `secrets-scan.mjs` + `secrets-allowlist.json` | chaque push (`infinity-ci.yml`) | 0 |
| Hygiène des dépendances : lockfile, registre npm officiel + empreintes, une seule copie de react-native, versions cohérentes avec `expo/bundledNativeModules.json` (hors réseau) | `deps-check.mjs` | chaque push | 0 |
| Non-régression : moteur, maths (audit du catalogue), transfert, design system | `npm test` via `infinity-ci.yml` | chaque push sur `feature/project-infinity` | 2 à 3 min mesurées (voir `infinity/COSTS.md`) |
| Parcours E2E complet dans Chromium + captures | `scripts/qa/e2e-journey.cjs` | idem | inclus |
| Budget de taille des bundles web/android/ios | `bundle-budget.mjs` | idem | inclus |
| Garde-fou de coûts et de sécurité des workflows (timeouts, runners Linux, fréquence, déploiements interdits, actions `infinity-*` épinglées par SHA, budget en borne haute ; `--measured` = estimation à partir des durées réelles) | `cost-guard.mjs` | idem (échoue si dépassement) | 0 |
| Dépendances, vulnérabilités, compatibilité SDK Expo | `infinity-weekly.yml` | lundi 04:23 UTC | ≈ 8 min |
| Autotest de Guardian (chaque mode de panne simulé) | `selftest.mjs` | CI + `infinity/verify.sh` | 0 |

## Limites connues (à ne pas masquer)
- Les déclenchements `schedule` de GitHub ne tournent **que sur la branche par défaut**
  (`main`) et peuvent être retardés : tant que `infinity-guardian.yml` n'est pas fusionné
  sur `main`, seule l'exécution manuelle (`workflow_dispatch`) est possible. Ce n'est pas
  une surveillance 24/7 garantie.
- Besoin d'alerte en moins de 5 minutes → service externe dédié (ex. une offre gratuite
  d'un service de supervision HTTP) pointant sur les mêmes URL : à décider, non configuré.
- `secrets-scan` ne lit que les fichiers suivis par git (pas l'historique en continu ; un
  passage ponctuel sur les 200 commits de l'historique, le 2026-12-08, n'a rien trouvé) et
  ne reconnaît que des formats connus : il ne remplace pas la protection « secret scanning »
  de GitHub ni la vigilance en revue.
- `deps-check` a besoin de `node_modules/expo` (après `npm ci`) pour la cohérence SDK.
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
node guardian/cost-guard.mjs .github/workflows --budget 1500 --measured guardian/measurements/actions-runs-2026-12-08.json
node guardian/bundle-budget.mjs v2/apps/mobile/dist-infinity-check
node guardian/secrets-scan.mjs            # 0 = propre, 1 = secret détecté (RUNBOOK)
node guardian/deps-check.mjs v2/apps/mobile
node v2/apps/mobile/scripts/qa/e2e-remote.cjs https://<préversion>/ [dossier-captures]
```
Activer le parcours distant : créer la variable de dépôt `INFINITY_PREVIEW_URL` (URL HTTPS
de la préversion Render) et, facultativement, `INFINITY_EXPECTED_COMMIT` (Settings →
Secrets and variables → Actions → Variables ; action humaine). Sans elle, le job est ignoré.
Exceptions au scanner : `guardian/secrets-allowlist.json`, une entrée par chemin exact avec
justification obligatoire ; jamais pour un vrai secret.
