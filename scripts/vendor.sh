#!/bin/sh
# Copy bv.css (+ bv.js) into another project (extensions can't load remote CSS).  Usage: scripts/vendor.sh <dest-dir>
set -eu
[ $# -eq 1 ] || { echo "usage: $0 <dest-dir>"; exit 1; }
src="$(dirname "$0")/../site/v1"
mkdir -p "$1"
cp "$src/bv.css" "$src/bv.js" "$1/"
echo "vendored bv.css + bv.js ($(cat "$(dirname "$0")/../VERSION")) into $1"
