#!/usr/bin/env bash
# Runs one deploy.sh command on the server from a CI runner (issue #1661, .github/workflows/server-command.yml).
#
# usage: run-on-server.sh <command> <env> [args]      e.g. run-on-server.sh deploy integ
# environment:
#   SSH_KEY, KNOWN_HOSTS, HOST   see connect.sh
#   BUNDLE                       file sent on stdin (deploy only)
#   LAST                         "true" when no other runner will try after this one
#   GITHUB_OUTPUT, GITHUB_STEP_SUMMARY
#
# Some runners cannot reach the server, depending on their address. Output unreachable=true means that the command was
# never started and that another runner can try. Once a deployment or a rollback was sent, it is never sent again.
# Outputs: unreachable, rc (exit code of the command, or "unreachable" from the last runner), output (status only).

set -Eeuo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
cmd="${1:?command}" env_name="${2:?environment}"
out="$(mktemp)"
trap 'rm -f "$out"' EXIT

output() { echo "$1" >>"$GITHUB_OUTPUT"; }
summary() { echo "$1" >>"$GITHUB_STEP_SUMMARY"; }
remote() { ssh -i ~/.ssh/deploy_key -o BatchMode=yes -o ConnectTimeout=10 "deploy@${HOST}" "$@"; }

unreachable() {
  output "unreachable=true"
  if [[ "${LAST:-false}" == true ]]; then
    output "rc=unreachable"
    summary "❌ The server could not be reached from any runner: \`$cmd $env_name\` was not started."
    exit 1
  fi
  echo "::warning::this runner cannot reach the server, trying from another one"
  exit 0
}

"$here/connect.sh" "$env_name" || unreachable

rc=0
if [[ "$cmd" == deploy ]]; then
  remote "$@" <"$BUNDLE" || rc=$?
else
  remote "$@" </dev/null >"$out" || rc=$?
  cat "$out"
fi

if [[ "$cmd" == status ]]; then
  # Read-only: a lost connection can be tried again. 1 = nothing deployed yet, for the caller to handle.
  [[ "$rc" -ne 255 ]] || unreachable
  {
    echo "rc=$rc"
    echo "output<<END_OF_STATUS"
    cat "$out"
    echo "END_OF_STATUS"
  } >>"$GITHUB_OUTPUT"
  [[ "$rc" -le 1 ]] || exit "$rc"
  exit 0
fi

output "rc=$rc"
summary "### \`$*\`"
if [[ "$cmd" != history ]]; then
  case "$rc" in
    0) summary "✅ Done." ;;
    1) summary "❌ Failed: the environment is still on the previous manifest (services put back, or refused before any change: see the job log)." ;;
    2) summary "🚨 Failed and the previous manifest could not be put back: manual action required on the server." ;;
    3) summary "⏳ Another deployment held the ${env_name} lock." ;;
    255) summary "🚨 Connection lost on the way: check the state of ${env_name} on the server." ;;
    *) summary "❌ Refused or failed (exit ${rc}), see the job log." ;;
  esac
fi
summary '```'
remote history "$env_name" </dev/null >>"$GITHUB_STEP_SUMMARY" || true
summary '```'
exit "$rc"
