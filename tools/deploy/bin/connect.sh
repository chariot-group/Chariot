#!/usr/bin/env bash
# Installs the deployment key on a CI runner and waits until the server answers over SSH (issue #1661).
#
# usage: connect.sh <env>
# environment: SSH_KEY, KNOWN_HOSTS, HOST
#
# Run before anything is sent to the server: trying again is safe here, not in the middle of a deployment.
# Exit codes: 0 the server answers, 255 unreachable or connection refused by the server, 64 usage error.

set -Eeuo pipefail

readonly ATTEMPTS="${CONNECT_ATTEMPTS:-6}"
readonly PAUSE="${CONNECT_PAUSE:-10}"

[[ $# -eq 1 && -n "${SSH_KEY:-}" && -n "${KNOWN_HOSTS:-}" && -n "${HOST:-}" ]] || {
  echo "usage: SSH_KEY=… KNOWN_HOSTS=… HOST=… connect.sh <env>" >&2
  exit 64
}

install -d -m 700 ~/.ssh
(umask 077 && printf '%s\n' "$SSH_KEY" >~/.ssh/deploy_key)
printf '%s\n' "$KNOWN_HOSTS" >~/.ssh/known_hosts

for ((i = 1; i <= ATTEMPTS; i++)); do
  rc=0
  out="$(ssh -i ~/.ssh/deploy_key -o BatchMode=yes -o ConnectTimeout=10 "deploy@${HOST}" status "$1" 2>&1 >/dev/null)" || rc=$?
  # Any other code comes from the server itself: it answers (1 = nothing deployed yet).
  [[ "$rc" -ne 255 ]] && exit 0
  echo "attempt ${i}/${ATTEMPTS}: ${out}" >&2
  # A wrong key or host stays wrong.
  [[ "$out" == *"Permission denied"* || "$out" == *"Host key verification failed"* ]] && break
  [[ "$i" -eq "$ATTEMPTS" ]] || sleep "$PAUSE"
done
echo "::error::cannot connect to the server over SSH, nothing was sent to it"
exit 255
