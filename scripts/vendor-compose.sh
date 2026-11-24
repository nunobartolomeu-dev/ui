#!/bin/sh
# Copy the Compose Multiplatform kit (package com.bonavulpes.ui) into an app.  Usage: scripts/vendor-compose.sh <dest-dir> [fonts-dir]
# <dest-dir> is the package folder, e.g. shared/src/commonMain/kotlin/com/bonavulpes/ui. [fonts-dir] (optional) also gets Fredoka.ttf
# (a compose resources `font/` folder, so the app can pass it to BvTheme(fonts = ...)).
set -eu
[ $# -ge 1 ] || { echo "usage: $0 <dest-dir> [fonts-dir]"; exit 1; }
here="$(dirname "$0")/../compose"
mkdir -p "$1"
cp "$here"/src/com/bonavulpes/ui/*.kt "$1/"
if [ $# -ge 2 ]; then mkdir -p "$2"; cp "$here/fonts/Fredoka.ttf" "$2/fredoka.ttf"; fi
echo "vendored Bona Vulpes UI for Compose ($(cat "$(dirname "$0")/../VERSION")) into $1"
