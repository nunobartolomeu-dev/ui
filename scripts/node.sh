#!/bin/sh
# Run a command in the pinned Node image (Docker only, nothing on the host), in the project root.
# Usage: scripts/node.sh npm ci | scripts/node.sh npx vitest run | ... ; DOCKER_ARGS adds docker options (e.g. ports).
# shellcheck disable=SC2086  # DOCKER_ARGS is deliberately word-split
set -eu
cd "$(dirname "$0")/.."
. ./project.env
exec docker run --rm ${DOCKER_ARGS:-} -u "$(id -u):$(id -g)" -e HOME=/tmp -e npm_config_update_notifier=false \
  -e CLOUDFLARE_API_TOKEN -e CLOUDFLARE_ACCOUNT_ID -v "$PWD:/w" -w /w "$NODE_IMAGE" "$@"
