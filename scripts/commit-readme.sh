#!/usr/bin/env bash
set -euo pipefail

git add README.md assets
if git diff --cached --quiet; then
  exit 0
fi
git -c user.name="github-actions[bot]" \
  -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit -m "update README.md"
git push
