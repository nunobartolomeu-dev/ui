# shellcheck shell=sh
# Sourced by every script that starts Playwright containers: one browser gate at a time on this machine, across worktrees.
# A second check waits for the first (flock on ~/.cache/ui-gate.lock) instead of running in parallel. check-local.sh takes the
# lock once and exports GATE_LOCKED=1 so the scripts it calls do not wait for themselves.
if [ -z "${GATE_LOCKED:-}" ]; then
  mkdir -p "$HOME/.cache"
  exec 9> "$HOME/.cache/ui-gate.lock"
  if ! flock -n 9; then echo "waiting for the gate lock (another check is running)"; flock 9; fi
  export GATE_LOCKED=1
fi
