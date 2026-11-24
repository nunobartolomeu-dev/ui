#!/bin/sh
# Render the Compose components (light + dark) to PNG: compiles compose/src in a throwaway JVM project (Docker, bicharada's
# android image + its Gradle cache volume) and draws them headless. Usage: scripts/compose-preview.sh [out-dir]
set -eu
cd "$(dirname "$0")/.."
out=${1:-$HOME/snap/firefox/common/bvshots/compose}
mkdir -p "$out" "$HOME/.cache/bvcompose"
rm -rf "$HOME/.cache/bvcompose/w"; mkdir -p "$HOME/.cache/bvcompose/w"
cp -r compose/src compose/fonts compose/preview "$HOME/.cache/bvcompose/w/"
B=${BICHARADA:-$HOME/personal/bicharada}
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/gradle/home -e GRADLE_USER_HOME=/gradle \
  -v bicharada_bicharada-gradle:/gradle -v "$HOME/.cache/bvcompose/w:/p" -v "$B/gradle:/g/gradle:ro" -v "$B/gradlew:/g/gradlew:ro" -v "$out:/out" \
  bicharada-android sh -c 'cd /p/preview && /g/gradlew --no-daemon -q -p /p/preview render -Pout=/out'
