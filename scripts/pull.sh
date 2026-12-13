#!/usr/bin/env bash
# One-shot fast-forward pull that won't get stuck on local package-lock drift.
#
# Usage (from repo root):
#   ./scripts/pull.sh
#   npm run pull

set -euo pipefail
branch="$(git rev-parse --abbrev-ref HEAD)"

if ! git diff --quiet -- package-lock.json 2>/dev/null \
  || ! git diff --quiet --cached -- package-lock.json 2>/dev/null; then
  echo "Discarding local package-lock.json drift…"
  git restore --worktree --staged -- package-lock.json 2>/dev/null \
    || git checkout -- package-lock.json
fi

git pull --ff-only origin "$branch"
echo "Up to date at $(git rev-parse --short HEAD)"

if git diff --name-only HEAD@{1} HEAD 2>/dev/null | grep -qx 'package-lock.json'; then
  echo "Lockfile changed remotely — run: npm ci"
fi
