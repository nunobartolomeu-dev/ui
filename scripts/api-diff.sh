#!/bin/sh
# scripts/api-diff.mjs in the pinned Node image. A worktree's git directory lies outside the project, so it is mounted too.
set -eu
cd "$(dirname "$0")/.."
git=$(cd "$(git rev-parse --git-common-dir)" && pwd)
DOCKER_ARGS="${DOCKER_ARGS:-} -v $git:$git:ro" exec scripts/node.sh node scripts/api-diff.mjs "$@"
