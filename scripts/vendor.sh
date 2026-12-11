#!/bin/sh
# Copy bv.css (+ bv.js + bv.mjs + bv.d.ts + fonts/) into another project (extensions can't load remote CSS).
# Usage: scripts/vendor.sh [--template <name>] [--mock] <dest-dir>
#   --template <name>  also copy one page template (dashboard|table|board|form|detail|states): <name>.html + <name>.js + bv-mock.js, with the kit files
#                      beside them; the page loads ./bv.css ./bv.js ./bv-mock.js, and keeps only its own entry in the nav (edit the nav for your app).
#   --mock             also copy bv-mock.js (deterministic demo data), without a template
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"; kit="$here"
tpl=""; mock=0
while [ $# -gt 1 ]; do
  case "$1" in
    --template) tpl="$2"; mock=1; shift 2 ;;
    --mock) mock=1; shift ;;
    *) break ;;
  esac
done
[ $# -eq 1 ] || { echo "usage: $0 [--template <name>] [--mock] <dest-dir>"; exit 1; }
src="$here/site/v1"
if [ -n "$tpl" ]; then
  if [ ! -f "$here/site/templates/$tpl.html" ]; then
    have=""; for f in "$here"/site/templates/*.html; do b=${f##*/}; have="$have ${b%.html}"; done
    echo "no template '$tpl' (have:$have)"; exit 1
  fi
fi
mkdir -p "$1/fonts" "$1/flags"
cp "$src/bv.css" "$src/bv-tokens.css" "$src/bv-scoped.css" "$src/bv.js" "$src/bv.mjs" "$src/bv.d.ts" "$src/bv-data.js" "$src/bv-data.mjs" "$src/bv-data.d.ts" "$src/format.d.ts" "$src/charts.d.ts" "$1/"
cp "$kit/scripts/app-conventions.py" "$1/"
cp "$src"/fonts/* "$1/fonts/"
cp "$src"/flags/* "$1/flags/"
# bv.version: kit version + sha256 of every vendored kit file; scripts/app-conventions.py checks the files against it, kit-audit shows how far behind the app is.
( cd "$1" && { echo "version $(cat "$kit/VERSION")"; sha256sum bv.css bv-tokens.css bv-scoped.css bv.js bv.mjs bv.d.ts bv-data.js bv-data.mjs bv-data.d.ts format.d.ts charts.d.ts; } > bv.version )
[ "$mock" -eq 0 ] || cp "$src/bv-mock.js" "$1/"
if [ -n "$tpl" ]; then
  cp "$here/site/templates/$tpl.js" "$1/"
  # the page sits beside the kit files; sibling templates are not copied, so their nav entries (and the empty "More" menu) go
  sed -E -e 's#\.\./v1/##g' -e 's#\?v=[0-9a-f]+##g' -e '/data-tpl="/{/data-tpl="'"$tpl"'"/!d}' -e '/<div class="bv-app__nav-more">/d' -e '/^    <\/div>$/d' -e '/data-bv-more/d' -e 's#href="dashboard.html"#href="/"#' \
    "$here/site/templates/$tpl.html" > "$1/$tpl.html"
fi
echo "vendored bv.css + bv-tokens.css + bv-scoped.css + bv.js + bv.mjs + bv.d.ts + bv-data.* + app-conventions.py + fonts + flags$([ "$mock" -eq 0 ] || echo ' + bv-mock.js')$([ -z "$tpl" ] || echo " + template $tpl") ($(cat "$here/VERSION")) into $1"
