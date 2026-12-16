#!/usr/bin/env bash
# Forced command for the CI deployment key (issue #1661, step A1).
#
# authorized_keys of the chariot-cd user:
#   restrict,command="/opt/chariot/bin/deploy-gate" ssh-ed25519 AAAA... chariot-cd
#
# The client's command line arrives in SSH_ORIGINAL_COMMAND. It is split on spaces
# (never evaluated by a shell) and only these forms are passed to deploy.sh:
#   deploy <env>
#   status <env>
#   history <env>
#   rollback <env> [n]
#   rollback-service <env> <service> <sha> --force
# Anything else is refused with exit code 64. `init` is never allowed here.

set -Eeuo pipefail

readonly DEPLOY_BIN="${DEPLOY_BIN:-/opt/chariot/bin/deploy}"
readonly RE_ENV='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SERVICE='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SHA='^[0-9a-f]{7,40}$'
readonly RE_NUM='^[0-9]{1,9}$'

refuse() {
  printf '[deploy-gate] refused: %s\n' "$1" >&2
  exit 64
}

raw="${SSH_ORIGINAL_COMMAND:-}"
[[ -n "$raw" ]] || refuse "no command (interactive sessions are not allowed)"
[[ ${#raw} -le 200 ]] || refuse "command too long"
[[ "$raw" =~ ^[a-z0-9\ -]+$ ]] || refuse "unexpected characters"

read -r -a argv <<<"$raw"
cmd="${argv[0]:-}"
env_name="${argv[1]:-}"
[[ "$env_name" =~ $RE_ENV ]] || refuse "invalid environment"

case "$cmd" in
deploy | status | history)
  [[ ${#argv[@]} -eq 2 ]] || refuse "$cmd takes only the environment"
  ;;
rollback)
  [[ ${#argv[@]} -eq 2 || (${#argv[@]} -eq 3 && "${argv[2]}" =~ $RE_NUM) ]] ||
    refuse "usage: rollback <env> [n]"
  ;;
rollback-service)
  [[ ${#argv[@]} -eq 5 && "${argv[2]}" =~ $RE_SERVICE && "${argv[3]}" =~ $RE_SHA && "${argv[4]}" == "--force" ]] ||
    refuse "usage: rollback-service <env> <service> <sha> --force"
  ;;
*)
  refuse "unknown command"
  ;;
esac

exec "$DEPLOY_BIN" "${argv[@]}"
