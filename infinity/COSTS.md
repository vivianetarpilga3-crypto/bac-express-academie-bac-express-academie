# Coûts PROJECT INFINITY — état mesuré et scénarios (2026-12-08)

Règle : aucun service payant, build cloud ou déploiement sans accord explicite. Ce document
distingue **mesuré** (commande citée), **règle vérifiée** et **hypothèse** (à revérifier).

## 1. Faits vérifiés
- Visibilité du dépôt : `gh api repos/<dépôt> --jq '{visibility,private}'` →
  `{"visibility":"public","private":false}`. (`gh repo view` passe par GraphQL, refusé par
  le proxy de la session ; l'API REST donne la même information.)
- Minutes facturables : `gh api repos/<dépôt>/actions/runs/<id>/timing` sur 6 exécutions
  (Infinity CI ×4, stabilisation 0.11, distribution appareil à 2 jobs) → `"billable":
  {"UBUNTU":{"total_ms":0}}` pour toutes. **Coût GitHub Actions actuel : 0 €.**
- Documentation officielle de facturation (docs.github.com) : **inaccessible depuis la
  session** (DNS bloqué, proxy 403 ; dépôt `github/docs` non autorisé). Les règles de la
  section 3 marquées « hypothèse » viennent de connaissances antérieures, non revérifiées
  aujourd'hui : à confirmer sur « GitHub Actions billing » avant toute décision privée.

## 2. Durées réelles (25 exécutions terminées, export `guardian/measurements/actions-runs-2026-12-08.json`)
| Workflow | Exécutions | Médiane | p90 | Max | Borne du garde-fou |
|---|---|---|---|---|---|
| Infinity CI | 9 (2 succès, 1 échec, 6 annulées) | 2 min | 3 min | 3 min (133 s) | 25 min |
| Mobile 0.11 stabilisation | 2 | 2 min | 2 min | 2 min | 15 min |
| Mobile 0.3 checks | 9 | 1 min | 2 min | 2 min | 12 min |
| Infinity Guardian / weekly | 0 (jamais exécutés : planification seulement sur `main`) | — | — | — | 1 / 8 min (estimation) |

Détail d'une CI verte (exécution 48092337173, 1 min 58 s) : `npm ci` 10 s, tests 1 s,
selftest + garde-fou 1 s, 3 exports 48 s, parcours E2E (installation de Chromium comprise)
48 s, artefacts 1 s ; artefacts 179 kB (préversion web) + 268 kB (captures), gardés 7 jours.

**Écart « ~10 min par push » (journal du lot 1) vs ~2 min mesurées** : le chiffre du
journal était une **estimation a priori** écrite avant toute exécution réelle (installation
supposée froide, Chromium et trois exports comptés largement), et le garde-fou utilise par
construction une **borne haute** (somme des `timeout-minutes`, 25 min). La mesure est plus
basse parce que `actions/setup-node` restaure le cache npm (`cache: npm`, `npm ci` en
10 s), que les tests Node durent ~1 s, et que l'export Metro des 3 plateformes ne prend
que 48 s. Ce qu'il faut retenir : **2 à 3 min facturées par push** (arrondi à la minute
supérieure par job), et chaque exécution annulée par `concurrency` est aussi décomptée
pour le temps écoulé (6 annulées sur 9 aujourd'hui, car plusieurs pushes rapprochés).

`node guardian/cost-guard.mjs .github/workflows --measured guardian/measurements/actions-runs-2026-12-08.json`
affiche désormais les deux estimations (borne haute = critère d'échec ; mesurée = réaliste).

## 3. Scénarios mensuels
Hypothèses : 22 jours ouvrés ; 3 min/push (p90 mesuré) ; Guardian horaire 720 × 1 min
(job < 1 min arrondi à 1) ; parcours de fumée distant quotidien 30 × 4 min (s'il est
activé) ; hebdo 4,3 × 8 min (borne, non mesuré). Prix privé = **hypothèse** : offre
GitHub Free = 2 000 min/mois Linux incluses, puis ≈ 0,008 $/min (Linux 2 cœurs) ; les
runners macOS/Windows sont interdits par `cost-guard.mjs`.

| Scénario | CI | Guardian + fumée | Hebdo | Total min/mois | Dépôt public | Dépôt privé (hyp.) |
|---|---|---|---|---|---|---|
| Actuel, Guardian inactif (pas sur `main`) | 5 pushes/j → 330 | 0 | 0 | 330 | 0 € | 0 € (16 % du quota) |
| 5 pushes/j + Guardian actif + fumée | 330 | 840 | 34 | 1 204 | 0 € | 0 € (60 %) |
| 20 pushes/j (plusieurs agents) + Guardian + fumée | 1 320 | 840 | 34 | 2 194 | 0 € | ≈ 194 min × 0,008 $ ≈ **1,6 $/mois** |
| Pire cas borne haute (CI à 25 min, 20 pushes/j) | 11 000 | 840 | 34 | 11 874 | 0 € | ≈ **79 $/mois** (si dépense autorisée) |

Autres postes :
| Poste | Coût | Statut |
|---|---|---|
| Préversion Render « Static Site » (`infinity/DELIVERY.md`) | 0 € (offre statique gratuite ; quota de bande passante à vérifier dans le tableau de bord Render — hypothèse) | non créée |
| Services Render 0.11 existants | inchangés (offre gratuite, mise en veille) | non modifiés |
| EAS Build, offre gratuite | 0 € ; quota mensuel limité, file basse priorité (nombre exact à lire sur expo.dev avant lancement — hypothèse) | aucun build lancé |
| EAS payant (si quota insuffisant) | abonnement mensuel + dépassements (tarifs sur expo.dev) | **accord explicite requis** |
| Build Android local (`expo prebuild` + Gradle, workflow test 0.11) | 0 € en public ; mesuré 7 min 32 s (job `android`) | branche de test |
| Apple Developer Program | 99 $/an (déjà cité dans DELIVERY.md) | nécessaire seulement pour iPhone réel/TestFlight |
| Google Play Console | frais d'inscription unique (≈ 25 $ — hypothèse) | non nécessaire pour l'APK interne |
| API d'IA (analyse d'incident Guardian) | 0 € : non activée | accord + budget requis |

## 4. Seuils d'alerte
- **Gate CI** : `cost-guard.mjs` échoue si la borne haute planifiée dépasse **1 500 min/mois**
  (75 % du quota privé supposé) ou si un workflow utilise un runner non Linux, une
  planification < 30 min, une commande de déploiement/EAS cloud, ou une action non
  épinglée (workflows `infinity-*`). Valeur actuelle : 874 min/mois (borne).
- **Alerte humaine** : si le dépôt devient privé, ou si l'estimation mesurée dépasse
  1 500 min/mois, ou si une exécution CI dépasse 10 min (×3 la mesure) → réexaminer
  (concurrency, fréquence de Guardian, E2E seulement sur PR).
- **Tout montant > 0 €** (EAS payant, Render payant, Apple, clé d'API) : décision humaine
  préalable, jamais automatique.

## 5. Mettre à jour la mesure
```sh
gh api "repos/<owner>/<repo>/actions/runs?per_page=100&status=completed" \
  --jq '[.workflow_runs[]|{id,workflowName:.name,event,conclusion,startedAt:.run_started_at,updatedAt:.updated_at}]' \
  > guardian/measurements/actions-runs-$(date +%F).json
# ou : gh run list --limit 100 --json workflowName,startedAt,updatedAt,conclusion,event > ...
node guardian/cost-guard.mjs .github/workflows --measured guardian/measurements/actions-runs-$(date +%F).json
```
Limite : la durée d'une exécution (début → dernière mise à jour) approxime la somme des
jobs ; pour un workflow à plusieurs jobs, GitHub arrondit chaque job séparément.
