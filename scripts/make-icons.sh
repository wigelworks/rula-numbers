#!/usr/bin/env bash
# Draws the home-screen icons (public/icons) from scripts/icon.svg with ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
for s in 180 192 512; do convert -background none -density 300 scripts/icon.svg -resize ${s}x${s} public/icons/icon-$s.png; done
ls -l public/icons
