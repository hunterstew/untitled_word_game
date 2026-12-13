#!/usr/bin/env bash
# Poll origin and fast-forward while you leave `npm run dev` running in
# another terminal. Vite picks up file changes after each pull (HMR / refresh).
#
# Usage (from repo root, on the feature branch):
#   chmod +x scripts/dev-pull.sh
#   ./scripts/dev-pull.sh
#
# Optional: INTERVAL=5 ./scripts/dev-pull.sh
#
# Before each pull, discards local package-lock.json drift (common after
# `npm install` on another OS/npm version) so git won't refuse to overwrite it.

set -euo pipefail
INTERVAL="${INTERVAL:-15}"
branch="$(git rev-parse --abbrev-ref HEAD)"

restore_lock_drift() {
  # Unstaged and/or staged local edits to the lockfile only — keep other work.
  if ! git diff --quiet -- package-lock.json 2>/dev/null \
    || ! git diff --quiet --cached -- package-lock.json 2>/dev/null; then
    echo "[$(date +%H:%M:%S)] discarding local package-lock.json drift…"
    git restore --worktree --staged -- package-lock.json 2>/dev/null \
      || git checkout -- package-lock.json
  fi
}

echo "Auto-pulling origin/${branch} every ${INTERVAL}s (Ctrl+C to stop)."
echo "Local package-lock.json edits are auto-discarded before pull."
while true; do
  git fetch origin "$branch" --quiet
  local_sha="$(git rev-parse HEAD)"
  remote_sha="$(git rev-parse "origin/${branch}")"
  if [[ "$local_sha" != "$remote_sha" ]]; then
    echo "[$(date +%H:%M:%S)] new commits — pulling…"
    restore_lock_drift
    if ! git pull --ff-only origin "$branch"; then
      echo "[$(date +%H:%M:%S)] pull failed (other local changes?). Resolve, then retry."
    else
      echo "[$(date +%H:%M:%S)] up to date at $(git rev-parse --short HEAD)"
      if git diff --name-only HEAD@{1} HEAD 2>/dev/null | grep -qx 'package-lock.json'; then
        echo "[$(date +%H:%M:%S)] lockfile changed — run: npm ci"
      fi
    fi
  fi
  sleep "$INTERVAL"
done
