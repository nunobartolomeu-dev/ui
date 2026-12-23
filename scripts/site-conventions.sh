#!/bin/sh
# The demo site (site/) follows the same rules as the apps, at zero findings, plus a few stricter ones (scripts/site-rules.py says which).
# The self-test plants one violation of each kind in a copy and fails if any goes unnoticed, so the check itself cannot rot.
set -eu
cd "$(dirname "$0")/.."
python3 -I scripts/site-rules.py
out=$(python3 -I scripts/site-rules.py --self-test) || { echo "$out"; exit 1; }
echo "$out" | tail -1
