#!/bin/sh
# Compile the Glance widget module (compose/widget) and render light + dark PNGs: Glance -> RemoteViews -> Android views
# under Robolectric (Docker, bicharada's android image + Gradle cache volume). Usage: scripts/widget-preview.sh [out-dir]
# Rounded corners are not drawn in the PNGs; they show on a device (Android 12+).
set -eu
cd "$(dirname "$0")/.."
out=${1:-$HOME/.cache/ui-widget-shots}
w=$HOME/.cache/bvcompose/widget
mkdir -p "$out" "$HOME/.cache/bvcompose"
rm -rf "$w"; mkdir -p "$w/src/com/bonavulpes/ui"
cp -r compose/widget "$w/widget"; cp -r compose/res "$w/res"; cp compose/src/com/bonavulpes/ui/BvTokens.kt "$w/src/com/bonavulpes/ui/"
B=${BICHARADA:-$HOME/personal/bicharada}
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/gradle/home -e GRADLE_USER_HOME=/gradle -e ANDROID_HOME=/opt/android-sdk \
  -v bicharada_bicharada-gradle:/gradle -v "$w:/p" -v "$B/gradle:/g/gradle:ro" -v "$B/gradlew:/g/gradlew:ro" -v "$out:/out" \
  bicharada-android sh -c 'cd /p/widget && /g/gradlew --no-daemon -q -p /p/widget testDebugUnitTest -Pout=/out'
ls "$out"
