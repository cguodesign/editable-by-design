#!/usr/bin/env bash
#
# sync-gallery.sh — republish the site's content onto the gh-pages branch.
#
# The site lives on `gh-pages` and fetches its Markdown at runtime:
#   /              → DATA_STRUCTURE_AS_PROTOCOL*.md   (the essay)
#   /pattern.html  → UI_PATTERNS_GALLERY*.md          (gallery + one pattern)
# Those four .md are the source of truth on `main`; this script copies the
# current `main` versions onto `gh-pages` and pushes, so the live site at
# chong.works/editable-by-design reflects your edits.
#
# Usage: edit the .md on `main`, commit them, then from the repo root run:
#     ./sync-gallery.sh
#
set -euo pipefail

FILES="UI_PATTERNS_GALLERY.md UI_PATTERNS_GALLERY_EN.md \
DATA_STRUCTURE_AS_PROTOCOL.md DATA_STRUCTURE_AS_PROTOCOL_EN.md"

# must be clean so branch switches don't clobber anything
if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree not clean — commit or stash first." >&2
  exit 1
fi

START="$(git rev-parse --abbrev-ref HEAD)"
git checkout gh-pages
git checkout main -- $FILES

if git diff --cached --quiet; then
  echo "gh-pages already matches main — nothing to publish."
else
  git commit -m "sync site content from main"
  git push origin gh-pages
  echo "Published updated content to gh-pages."
fi

git checkout "$START"
