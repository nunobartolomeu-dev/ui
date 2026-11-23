#!/bin/sh
# shellcheck disable=SC2086  # $U is deliberately word-split docker options
# Generic QA for any personal repo: secrets, known CVEs, and the zero-config linters for whatever languages it has.
# Usage: scripts/qa.sh [repo-dir]   (default .; lives in the kit, ~/personal/scripts/qa.sh is a wrapper)   (all tools in Docker; nothing installed on the host)
# Exits non-zero if any step fails, but runs every step. Project-specific checks (builds, tests) live in each
# repo's own scripts/check.sh, which should call this first.
set -u
cd "${1:-.}" || exit 2
U="-u $(id -u):$(id -g) -e HOME=/tmp -v $PWD:/w -w /w"
fail=0
step() { printf '\n== %s\n' "$1"; }
run() { "$@" || { fail=1; echo "!! FAILED: $*" | cut -c1-160; }; }
has() { git ls-files | grep -Eq "$1"; }

step "gitleaks (history + working tree)"
run docker run --rm $U zricethezav/gitleaks:v8.30.1 git --no-banner --redact .
run docker run --rm $U zricethezav/gitleaks:v8.30.1 dir --no-banner --redact .

# Gradle needs dependency locking (gradle.lockfile) to be scannable; osv-scanner errors out on a bare build.gradle.
if has 'build\.gradle(\.kts)?$' && ! has 'gradle\.lockfile$'; then echo "note: Gradle build without gradle.lockfile: CVEs not scanned (enable dependencyLocking)"; fi
if has '(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|requirements[^/]*\.txt|pyproject\.toml|poetry\.lock|pom\.xml|gradle\.lockfile|go\.mod|Cargo\.lock)$'; then
  step "osv-scanner (known CVEs in lockfiles/manifests)"
  if [ -f osv-scanner.toml ]; then cfg="--config osv-scanner.toml"; else cfg=""; fi
  run docker run --rm $U ghcr.io/google/osv-scanner:v2.3.8 scan source -r $cfg .
fi

if has '\.sh$'; then
  step "shellcheck"
  run sh -c "git ls-files -z '*.sh' | xargs -0 docker run --rm $U koalaman/shellcheck:v0.11.0"
fi
if has '\.py$'; then
  step "ruff (Python)"
  run docker run --rm $U ghcr.io/astral-sh/ruff:0.8.6 check .
fi
if has '\.(js|mjs|ts|tsx|jsx)$'; then
  step "biome lint (JS/TS)"
  # tracked files only, so node_modules/dist are never linted
  run sh -c "git ls-files -z '*.js' '*.mjs' '*.ts' '*.tsx' '*.jsx' ':!:*.d.ts' | xargs -0 docker run --rm $U node:22.23.3-bookworm npx -y @biomejs/biome@1.9.4 lint --max-diagnostics=50"
fi
if has '\.kts?$'; then
  step "ktlint (Kotlin)"
  run docker run --rm $U eclipse-temurin:21-jre sh -c \
    'cd /tmp && curl -sSLO https://github.com/pinterest/ktlint/releases/download/1.5.0/ktlint && chmod +x ktlint && cd /w && /tmp/ktlint --relative "**/*.kt" "**/*.kts" "!**/build/**"'
fi
if has '\.go$'; then
  step "go vet"
  for m in $(git ls-files '*go.mod'); do run docker run --rm $U -e GOCACHE=/tmp/gc -e GOPATH=/tmp/gp -w "/w/$(dirname "$m")" golang:1.26 go vet ./...; done
fi

printf '\n== QA %s\n' "$([ $fail = 0 ] && echo PASSED || echo FAILED)"
exit $fail
