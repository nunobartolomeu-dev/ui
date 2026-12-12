#!/bin/sh
# Copy the Compose Multiplatform kit (package com.bonavulpes.ui) into an app.  Usage: scripts/vendor-compose.sh <dest-dir> [fonts-dir] [res-dir]
# <dest-dir> is the package folder, e.g. shared/src/commonMain/kotlin/com/bonavulpes/ui. [fonts-dir] (optional) also gets Fredoka.ttf
# (a compose resources `font/` folder, so the app can pass it to BvTheme(fonts = ...)).
set -eu
[ $# -ge 1 ] || { echo "usage: $0 <dest-dir> [fonts-dir] [res-dir]"; exit 1; }
here="$(dirname "$0")/../compose"
mkdir -p "$1"
cp "$here"/src/com/bonavulpes/ui/*.kt "$1/"
if [ $# -ge 2 ]; then mkdir -p "$2"; cp "$here/fonts/Fredoka.ttf" "$2/fredoka.ttf"; fi
# [res-dir] (optional, e.g. app/src/main/res) gets the generated Android XML theme Theme.Bv (values/ and values-night/bv_theme.xml)
if [ $# -ge 3 ]; then mkdir -p "$3/values" "$3/values-night"; cp "$here/res/values/bv_theme.xml" "$3/values/"; cp "$here/res/values-night/bv_theme.xml" "$3/values-night/"; fi
echo "vendored Bona Vulpes UI for Compose ($(cat "$(dirname "$0")/../VERSION")) into $1"
