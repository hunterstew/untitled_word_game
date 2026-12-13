#!/usr/bin/env bash
# Poll origin and fast-forward while you leave `npm run dev` running in
# another terminal. Vite picks up file changes after each pull (HMR / refresh).
#
# Usage (from repo root, on the feature branch):
#   chmod +x scripts/dev-pull.sh
#   ./scripts/dev-pull.sh
#
# Optional: INTERVAL=5 ./scripts/dev-pull.sh

set -euo pipefail
INTERVAL="${INTERVAL:-15}"
branch="$(git rev-parse --abbrev-ref HEAD)"

echo "Auto-pulling origin/${branch} every ${INTERVAL}s (Ctrl+C to stop)."
while true; do
  git fetch origin "$branch" --quiet
  local_sha="$(git rev-parse HEAD)"
  remote_sha="$(git rev-parse "origin/${branch}")"
  if [[ "$local_sha" != "$remote_sha" ]]; then
    echo "[$(date +%H:%M:%S)] new commits — pulling…"
    git pull --ff-only origin "$branch"
    echo "[$(date +%H:%M:%S)] up to date at $(git rev-parse --short HEAD)"
  fi
  sleep "$INTERVAL"
done
