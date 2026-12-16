#!/usr/bin/env bash
# Builds a deployment bundle for deploy.sh (issue #1661, step A1).
#
# usage: build-bundle.sh <out.tar> <spec> [<spec> ...]
#   spec = <service>=<sha>:<compose-file>[,<extra-path>...]
#
# The compose file is shipped as services/<service>/compose.yml. Extra paths
# (files or directories, relative to the compose file's directory) are shipped
# next to it, e.g. the sso realm or config script:
#   sso=0a1b2c3:services/sso/compose.integ.yml,keycloak,keycloak-config.sh
# The bundle is sent on the deploy command's stdin:
#   ssh chariot-cd@host deploy <env> < out.tar

set -Eeuo pipefail
# macOS tar would add AppleDouble "._*" entries for extended attributes.
export COPYFILE_DISABLE=1

readonly RE_SERVICE='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SHA='^[0-9a-f]{7,40}$'

die() {
  printf '[build-bundle] ERROR: %s\n' "$*" >&2
  exit 64
}

[[ $# -ge 2 ]] || die "usage: build-bundle.sh <out.tar> <service>=<sha>:<compose-file>[,<extra>...] [...]"

out="$1"
shift
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/services"
: >"$work/manifest"

for spec in "$@"; do
  [[ "$spec" == *=*:* ]] || die "invalid spec: $spec"
  service="${spec%%=*}"
  rest="${spec#*=}"
  sha="${rest%%:*}"
  IFS=',' read -r -a paths <<<"${rest#*:}"
  compose="${paths[0]:-}"

  [[ "$service" =~ $RE_SERVICE ]] || die "invalid service name: $service"
  [[ "$sha" =~ $RE_SHA ]] || die "invalid sha: $sha"
  [[ -f "$compose" ]] || die "compose file not found: $compose"
  [[ ! -e "$work/services/$service" ]] || die "service listed twice: $service"

  src="$(dirname "$compose")"
  dest="$work/services/$service"
  mkdir -p "$dest"
  cp "$compose" "$dest/compose.yml"
  for extra in "${paths[@]:1}"; do
    [[ "$extra" != /* && "$extra" != *..* ]] || die "extra path must stay inside the service directory: $extra"
    [[ -e "$src/$extra" ]] || die "extra path not found: $src/$extra"
    [[ "$(basename "$extra")" != .env* ]] || die "secrets are never shipped: $extra"
    mkdir -p "$(dirname "$dest/$extra")"
    cp -RL "$src/$extra" "$dest/$extra"
  done
  echo "$service=$sha" >>"$work/manifest"
done

tar -C "$work" -cf "$out" manifest services
printf '[build-bundle] %s:\n' "$out" >&2
sed 's/^/  /' "$work/manifest" >&2
