#!/usr/bin/env bash
# Build command for a SEPARATE Render static site "bac-express-infinity-preview".
# It never touches the existing services, which keep their own pinned-commit commands.
# Protection, equivalent to theirs:
#   - refuses any branch other than feature/project-infinity;
#   - if INFINITY_EXPECTED_COMMIT is set (full or short SHA), refuses any other commit.
# Render sets RENDER_GIT_BRANCH and RENDER_GIT_COMMIT. Publish directory: v2/apps/mobile/dist-infinity
set -euo pipefail
BRANCH="${RENDER_GIT_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}"
COMMIT="${RENDER_GIT_COMMIT:-$(git rev-parse HEAD)}"
if [ "$BRANCH" != "feature/project-infinity" ]; then
  echo "Refus : branche '$BRANCH' (attendu feature/project-infinity)." >&2; exit 1
fi
if [ -n "${INFINITY_EXPECTED_COMMIT:-}" ] && [ "${COMMIT#"$INFINITY_EXPECTED_COMMIT"}" = "$COMMIT" ]; then
  echo "Refus : commit $COMMIT ≠ commit épinglé $INFINITY_EXPECTED_COMMIT." >&2; exit 1
fi
cd "$(dirname "$0")/.."
npm ci --no-audit --no-fund
npm test
CI=1 npx expo export --platform web --output-dir dist-infinity
printf '{"branch":"%s","commit":"%s","builtAt":"%s"}\n' "$BRANCH" "$COMMIT" "$(date -u +%FT%TZ)" > dist-infinity/version.json
echo "Préversion construite pour $COMMIT"
