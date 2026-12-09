#!/usr/bin/env bash
# Chaîne de vérification complète de PROJECT INFINITY (aucun déploiement).
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT/v2/apps/mobile"
if [ -f package-lock.json ]; then npm ci --no-audit --no-fund
else echo 'Pas de lockfile : installation non reproductible (npm install).' >&2; npm install --no-audit --no-fund; fi
npm test
node "$ROOT/guardian/selftest.mjs"
(cd "$ROOT" && node guardian/secrets-scan.mjs && node guardian/deps-check.mjs && node guardian/cost-guard.mjs)
python3 -I "$ROOT/infinity/research/validate_registry.py"
npx expo install --check || echo 'expo install --check : vérification hors ligne non fiable' >&2
OUT="${INFINITY_OUT:-dist-infinity-check}"
for p in web android ios; do CI=1 npx expo export --platform "$p" --output-dir "$OUT/$p"; done
node "$ROOT/guardian/bundle-budget.mjs" "$OUT"
echo 'verify.sh : OK'
