#!/bin/sh
# Copy bv.css (+ bv.js + bv.mjs + bv.d.ts + fonts/) into another project (extensions can't load remote CSS).
# Usage: scripts/vendor.sh [--template <name>] [--mock] <dest-dir>
#   --template <name>  also copy one page template (dashboard|table|board|form|detail|states): <name>.html + <name>.js + bv-mock.js, with the kit files
#                      beside them; the page loads ./bv.css ./bv.js ./bv-mock.js, and keeps only its own entry in the nav (edit the nav for your app).
#   --only <a,b,...>   copy only these kit files (names as in bv.version, plus the directories fonts, flags and logos, and app-conventions.py); bv.version then lists only what was copied.
#                      For apps whose sync script trims the copy (no bv.js, no tokens...): vendor what you keep instead of deleting afterwards.
#   --mock             also copy bv-mock.js (deterministic demo data), without a template
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"; kit="$here"
# Which build this is: the kit's commit, `-dirty` when anything handed out (or its sources) is not committed, `unknown` outside git.
# A dirty copy is refused; BV_ALLOW_DIRTY=1 hands it out anyway (to try a change in an app), stamped -dirty.
commit=unknown
if [ "$(git -C "$kit" rev-parse --show-toplevel 2>/dev/null || true)" = "$(cd "$kit" && pwd -P)" ] && commit=$(git -C "$kit" rev-parse --short=8 HEAD 2>/dev/null); then
  [ -z "$(git -C "$kit" status --porcelain -- VERSION src site/v1 site/templates scripts/app-conventions.py)" ] || commit="$commit-dirty"
else
  commit=unknown
fi
tpl=""; mock=0; only=""
while [ $# -gt 1 ]; do
  case "$1" in
    --template) tpl="$2"; mock=1; shift 2 ;;
    --mock) mock=1; shift ;;
    --only) only="$2"; shift 2 ;;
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
want() { [ -n "$only" ] || return 0; case ",$only," in *",$1,"*) return 0 ;; esac; return 1; }
case "$commit" in
  *-dirty) [ "${BV_ALLOW_DIRTY:-}" = 1 ] || { echo "vendor: the kit has uncommitted changes ($commit); commit them first, or BV_ALLOW_DIRTY=1 to try them out"; exit 1; } ;;
esac
mkdir -p "$1"
copied=""
for f in bv.css bv-tokens.css bv-scoped.css bv.js bv.mjs bv.d.ts bv-data.js bv-data.mjs bv-data.d.ts format.d.ts charts.d.ts; do
  if want "$f"; then cp "$src/$f" "$1/"; copied="$copied $f"; fi
done
if want app-conventions.py; then cp "$kit/scripts/app-conventions.py" "$1/"; fi
if want fonts; then mkdir -p "$1/fonts"; cp "$src"/fonts/* "$1/fonts/"; fi
if want flags; then mkdir -p "$1/flags"; cp "$src"/flags/* "$1/flags/"; fi
if want logos; then mkdir -p "$1/logos"; cp "$src"/logos/* "$1/logos/"; fi
# bv.version: kit version + commit + sha256 of every vendored kit file; scripts/app-conventions.py checks the files against it, kit-audit shows how far behind the app is.
# shellcheck disable=SC2086  # $copied is a word list on purpose
( cd "$1" && { echo "version $(cat "$kit/VERSION")"; echo "commit $commit"; [ -z "$copied" ] || sha256sum $copied; } > bv.version )
[ "$mock" -eq 0 ] || cp "$src/bv-mock.js" "$1/"
if [ -n "$tpl" ]; then
  cp "$here/site/templates/$tpl.js" "$1/"
  # the page sits beside the kit files; sibling templates are not copied, so their nav entries (and the empty "More" menu) go
  sed -E -e 's#\.\./v1/##g' -e 's#\?v=[0-9a-f]+##g' -e '/data-tpl="/{/data-tpl="'"$tpl"'"/!d}' -e '/<div class="bv-app__nav-more">/d' -e '/^    <\/div>$/d' -e '/data-bv-more/d' -e 's#href="dashboard.html"#href="/"#' \
    "$here/site/templates/$tpl.html" > "$1/$tpl.html"
fi
echo "vendored${only:+ (only $only):}$copied$([ "$mock" -eq 0 ] || echo ' + bv-mock.js')$([ -z "$tpl" ] || echo " + template $tpl") ($(cat "$here/VERSION")) into $1"
