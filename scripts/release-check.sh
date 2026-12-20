#!/usr/bin/env bash
set -euo pipefail

readonly PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

fail() {
  local message=$1
  echo "release-check: $message" >&2
  exit 1
}

run_step() {
  local step_name=$1
  shift
  echo "release-check: $step_name"
  "$@" || fail "step failed: $step_name"
}

cd "$PROJECT_ROOT"

if [[ ! -x node_modules/.bin/tsc ]]; then
  run_step "npm install" npm install
fi

run_step "orca plugin types" orca plugin types .
run_step "tsc --noEmit" node_modules/.bin/tsc --noEmit
run_step "orca plugin test" orca plugin test .
run_step "orca plugin check" orca plugin check .

echo "release-check: all checks passed"
