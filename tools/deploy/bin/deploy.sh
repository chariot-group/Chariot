#!/usr/bin/env bash
# Chariot server-side deployment script (issue #1661, step A1).
#
# One environment = one directory under $CHARIOT_DEPLOY_ROOT:
#   <root>/<env>/
#     .lock                          flock target, one deployment at a time per environment
#     shared/<service>.env           secrets and settings, never part of a release
#     services/<service>/releases/<sha>/compose.yml (+ files shipped with it)
#     manifests/<n>                  full set of "service=sha" lines that ran together
#     current -> manifests/<n>       the manifest that runs now (source of truth)
#     history.log                    audit trail
#
# Commands:
#   init <env>                               create the environment layout (admin only, not allowed by deploy-gate)
#   deploy <env>                             read a bundle (tar) on stdin and deploy the services it contains
#   status <env>                             print the current manifest
#   history <env>                            list the kept manifests, current one marked
#   rollback <env> [n]                       switch back to manifest n (default: the one before current)
#   rollback-service <env> <service> <sha> --force
#                                            move a single service to a kept release (warns: untested combination)
#
# Bundle layout (built by tools/deploy/bin/build-bundle.sh):
#   manifest                 "service=sha" lines, only the services to deploy
#   services/<service>/compose.yml (+ any file the service needs next to it)
#
# Exit codes: 0 ok, 1 deployment failed and was rolled back, 2 rollback failed too,
#             3 lock not acquired, 64 usage error.

set -Eeuo pipefail
umask 027

readonly ROOT="${CHARIOT_DEPLOY_ROOT:-/opt/chariot}"
readonly DOCKER_BIN="${DOCKER:-docker}"
readonly WAIT_TIMEOUT="${DEPLOY_WAIT_TIMEOUT:-300}"
readonly LOCK_TIMEOUT="${DEPLOY_LOCK_TIMEOUT:-600}"
readonly KEEP_MANIFESTS="${DEPLOY_KEEP_MANIFESTS:-10}"

readonly RE_ENV='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SERVICE='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SHA='^[0-9a-f]{7,40}$'
readonly RE_NUM='^[0-9]{1,9}$'

log() { printf '[deploy] %s\n' "$*" >&2; }
die() {
  local code="$1"
  shift
  printf '[deploy] ERROR: %s\n' "$*" >&2
  exit "$code"
}
usage() { die 64 "usage: deploy.sh {init|deploy|status|history|rollback|rollback-service} <env> [args]"; }

ENV_NAME=""
ENV_DIR=""
TMP_DIR=""

cleanup() { if [[ -n "$TMP_DIR" && -d "$TMP_DIR" ]]; then rm -rf "$TMP_DIR"; fi; }
trap cleanup EXIT

select_env() {
  ENV_NAME="$1"
  [[ "$ENV_NAME" =~ $RE_ENV ]] || die 64 "invalid environment name: $ENV_NAME"
  ENV_DIR="$ROOT/$ENV_NAME"
}

require_env() {
  [[ -d "$ENV_DIR/manifests" ]] || die 64 "environment not initialised: $ENV_NAME (run: deploy.sh init $ENV_NAME)"
}

acquire_lock() {
  exec 9>"$ENV_DIR/.lock"
  if ! flock -w "$LOCK_TIMEOUT" 9; then
    die 3 "another deployment holds the $ENV_NAME lock (waited ${LOCK_TIMEOUT}s)"
  fi
}

audit() { printf '%s %s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${SUDO_USER:-${USER:-$(id -un)}}" "$*" >>"$ENV_DIR/history.log"; }

# --- manifests ------------------------------------------------------------

current_number() {
  if [[ -L "$ENV_DIR/current" ]]; then
    basename "$(readlink "$ENV_DIR/current")"
  else
    echo ""
  fi
}

current_file() {
  local n
  n="$(current_number)"
  if [[ -n "$n" ]]; then echo "$ENV_DIR/manifests/$n"; else echo ""; fi
}

manifest_numbers() {
  local file name
  for file in "$ENV_DIR"/manifests/*; do
    name="${file##*/}"
    [[ -f "$file" && "$name" =~ $RE_NUM ]] && echo "$name"
  done | sort -n
}

next_number() {
  local last
  last="$(manifest_numbers | tail -n 1)"
  echo $((${last:-0} + 1))
}

# Prints the sha of a service in a manifest file, empty when absent.
manifest_sha() {
  local file="$1" service="$2"
  [[ -n "$file" && -f "$file" ]] || return 0
  grep -E "^${service}=" "$file" | head -n 1 | cut -d= -f2 || true
}

manifest_services() {
  local file="$1"
  [[ -n "$file" && -f "$file" ]] || return 0
  grep -E '^[a-z][a-z0-9-]*=' "$file" | cut -d= -f1 || true
}

# Validates "service=sha" lines (comments and blank lines allowed).
validate_manifest() {
  local file="$1" line service sha
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" || "$line" == \#* ]] && continue
    service="${line%%=*}"
    sha="${line#*=}"
    [[ "$line" == *=* && "$service" =~ $RE_SERVICE && "$sha" =~ $RE_SHA ]] ||
      die 64 "invalid manifest line: $line"
  done <"$file"
}

# Writes base manifest overlaid with "service=sha" overrides into $out.
write_manifest() {
  local base="$1" overrides="$2" out="$3" service sha
  {
    printf '# written %s by %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${SUDO_USER:-${USER:-$(id -un)}}"
    {
      for service in $(manifest_services "$base"); do
        if [[ -z "$(manifest_sha "$overrides" "$service")" ]]; then
          echo "$service=$(manifest_sha "$base" "$service")"
        fi
      done
      grep -E '^[a-z][a-z0-9-]*=' "$overrides" || true
    } | sort
  } >"$out"
}

# --- services -------------------------------------------------------------

release_dir() { echo "$ENV_DIR/services/$1/releases/$2"; }

# Runs "docker compose <args>" for a release, with its shared env file and image tag.
compose() {
  local service="$1" sha="$2" dir env_file
  shift 2
  dir="$(release_dir "$service" "$sha")"
  env_file="$ENV_DIR/shared/$service.env"
  local args=(compose --project-directory "$dir" -f "$dir/compose.yml")
  [[ -f "$env_file" ]] && args+=(--env-file "$env_file")
  CHARIOT_IMAGE_TAG="$sha" CHARIOT_RELEASE="$sha" "$DOCKER_BIN" "${args[@]}" "$@"
}

has_release() { [[ -f "$(release_dir "$1" "$2")/compose.yml" ]]; }

# Refuses a release whose compose file is invalid or uses a variable missing from shared/<service>.env:
# compose would otherwise replace it with an empty string and start a misconfigured service.
check_release() {
  local service="$1" sha="$2" out rc=0
  out="$(compose "$service" "$sha" config --quiet 2>&1)" || rc=$?
  if [[ "$rc" != 0 ]]; then
    log "$service@$sha: invalid compose file: $out"
    return 1
  fi
  out="$(grep -oE '[A-Za-z_][A-Za-z0-9_]*[\\]*" variable is not set' <<<"$out" | sed -E 's/[^A-Za-z0-9_].*//' | sort -u | paste -sd ' ' -)" || true
  [[ -z "$out" ]] && return 0
  log "$service: missing from shared/$service.env: $out"
  return 1
}

# Starts a service at a sha and waits for it to be healthy.
compose_up() {
  has_release "$1" "$2" || {
    log "release $1@$2 is not on this server"
    return 1
  }
  log "starting $1@$2"
  compose "$1" "$2" up -d --pull missing --quiet-pull --remove-orphans --wait --wait-timeout "$WAIT_TIMEOUT"
}

compose_down() {
  has_release "$1" "$2" || return 0
  log "stopping $1@$2"
  compose "$1" "$2" down --remove-orphans
}

# Moves the environment from manifest $from to manifest $to, service by service.
# Only services whose sha differs are touched. On failure, every touched service
# is put back to $from; returns 1 when that worked, 2 when it did not.
apply_transition() {
  local from="$1" to="$2" service old new
  local -a touched=()
  local failed=""

  for service in $(manifest_services "$to"); do
    old="$(manifest_sha "$from" "$service")"
    new="$(manifest_sha "$to" "$service")"
    [[ "$old" == "$new" ]] && continue
    touched+=("$service")
    if ! compose_up "$service" "$new"; then
      failed="$service@$new"
      break
    fi
  done

  if [[ -z "$failed" ]]; then
    # Services absent from the target manifest (e.g. rollback to before they existed) are stopped.
    for service in $(manifest_services "$from"); do
      [[ -n "$(manifest_sha "$to" "$service")" ]] && continue
      compose_down "$service" "$(manifest_sha "$from" "$service")" || log "could not stop $service"
    done
    return 0
  fi

  log "$failed failed, putting back the previous manifest for: ${touched[*]}"
  local rollback_ok=1
  for service in "${touched[@]}"; do
    old="$(manifest_sha "$from" "$service")"
    new="$(manifest_sha "$to" "$service")"
    if [[ -n "$old" ]]; then
      compose_up "$service" "$old" || {
        log "could not restore $service@$old"
        rollback_ok=0
      }
    else
      compose_down "$service" "$new" || rollback_ok=0
    fi
  done
  [[ "$rollback_ok" == 1 ]] && return 1
  return 2
}

point_current_to() {
  ln -sfn "manifests/$1" "$ENV_DIR/current.tmp"
  mv -f "$ENV_DIR/current.tmp" "$ENV_DIR/current"
}

# Keeps the last $KEEP_MANIFESTS manifests (and current) and the releases they reference.
prune() {
  local keep_from n cur file service sha dir i
  local -a all
  cur="$(current_number)"
  mapfile -t all < <(manifest_numbers)
  keep_from=$((${#all[@]} - KEEP_MANIFESTS))
  for ((i = 0; i < keep_from; i++)); do
    n="${all[$i]}"
    [[ "$n" == "$cur" ]] && continue
    rm -f "$ENV_DIR/manifests/$n"
  done

  declare -A referenced=()
  for file in "$ENV_DIR"/manifests/*; do
    [[ -f "$file" ]] || continue
    for service in $(manifest_services "$file"); do
      referenced["$service@$(manifest_sha "$file" "$service")"]=1
    done
  done
  for dir in "$ENV_DIR"/services/*/releases/*; do
    [[ -d "$dir" ]] || continue
    sha="$(basename "$dir")"
    service="$(basename "$(dirname "$(dirname "$dir")")")"
    [[ -n "${referenced["$service@$sha"]:-}" ]] || rm -rf "$dir"
  done
}

# Runs the transition from current to manifest file $candidate and records the result.
# $label describes the operation for logs and audit.
commit_transition() {
  local candidate="$1" label="$2" from n rc=0
  from="$(current_file)"
  n="$(next_number)"
  cp "$candidate" "$ENV_DIR/manifests/$n"
  apply_transition "$from" "$ENV_DIR/manifests/$n" || rc=$?
  if [[ "$rc" == 0 ]]; then
    point_current_to "$n"
    audit "$label ok manifest=$n"
    log "$label ok, current manifest is $n"
    prune
    return 0
  fi
  rm -f "$ENV_DIR/manifests/$n"
  if [[ "$rc" == 1 ]]; then
    audit "$label failed, rolled back to manifest=$(current_number)"
    die 1 "$label failed, environment rolled back to manifest $(current_number)"
  fi
  audit "$label failed, ROLLBACK FAILED"
  die 2 "$label failed and the rollback failed too: manual action required on $ENV_NAME"
}

# --- tar safety -----------------------------------------------------------

check_bundle_entries() {
  local tarball="$1" entry
  while IFS= read -r entry; do
    case "$entry" in
    /* | *..* | *$'\\'*) die 64 "unsafe path in bundle: $entry" ;;
    esac
  done < <(tar -tf "$tarball")
  # Only regular files and directories are accepted (no links, devices, fifos).
  if tar -tvf "$tarball" | grep -qvE '^[-d]'; then
    die 64 "bundle contains links or special files"
  fi
}

# --- commands -------------------------------------------------------------

cmd_init() {
  [[ -n "${SSH_ORIGINAL_COMMAND:-}" ]] && die 64 "init is not allowed over the deployment key"
  mkdir -p "$ENV_DIR/manifests" "$ENV_DIR/services" "$ENV_DIR/shared"
  touch "$ENV_DIR/history.log"
  # Administrators (members of the deploy group) edit the env files; setgid keeps them readable by deploy.
  chmod 2770 "$ENV_DIR/shared"
  log "environment $ENV_NAME ready in $ENV_DIR"
}

cmd_deploy() {
  require_env
  TMP_DIR="$(mktemp -d)"
  cat >"$TMP_DIR/bundle.tar"
  check_bundle_entries "$TMP_DIR/bundle.tar"
  mkdir "$TMP_DIR/x"
  tar -xf "$TMP_DIR/bundle.tar" -C "$TMP_DIR/x" --no-same-owner --no-same-permissions
  [[ -f "$TMP_DIR/x/manifest" ]] || die 64 "bundle has no manifest"
  validate_manifest "$TMP_DIR/x/manifest"
  [[ -n "$(manifest_services "$TMP_DIR/x/manifest")" ]] || die 64 "bundle manifest lists no service"

  acquire_lock

  local service sha target valid=1
  for service in $(manifest_services "$TMP_DIR/x/manifest"); do
    sha="$(manifest_sha "$TMP_DIR/x/manifest" "$service")"
    [[ -f "$TMP_DIR/x/services/$service/compose.yml" ]] ||
      die 64 "bundle has no services/$service/compose.yml"
    target="$(release_dir "$service" "$sha")"
    rm -rf "$target"
    mkdir -p "$(dirname "$target")"
    cp -R "$TMP_DIR/x/services/$service" "$target"
    check_release "$service" "$sha" || valid=0
  done
  if [[ "$valid" == 0 ]]; then
    audit "deploy refused before any change"
    die 1 "deploy refused, no service was touched on $ENV_NAME"
  fi

  write_manifest "$(current_file)" "$TMP_DIR/x/manifest" "$TMP_DIR/candidate"
  commit_transition "$TMP_DIR/candidate" "deploy $(grep -E '^[a-z]' "$TMP_DIR/x/manifest" | sort | paste -sd ' ' -)"
}

cmd_status() {
  require_env
  local file
  file="$(current_file)"
  [[ -n "$file" ]] || die 1 "nothing deployed yet on $ENV_NAME"
  echo "manifest=$(current_number)"
  grep -E '^[a-z]' "$file"
}

cmd_history() {
  require_env
  local cur n
  cur="$(current_number)"
  for n in $(manifest_numbers); do
    if [[ "$n" == "$cur" ]]; then printf '* %s\n' "$n"; else printf '  %s\n' "$n"; fi
    sed -e '/^#/d' -e 's/^/    /' "$ENV_DIR/manifests/$n"
  done
}

cmd_rollback() {
  require_env
  local target="${1:-}" cur
  acquire_lock
  cur="$(current_number)"
  [[ -n "$cur" ]] || die 64 "nothing deployed yet on $ENV_NAME"
  if [[ -z "$target" ]]; then
    target="$(manifest_numbers | awk -v c="$cur" '$1 < c' | tail -n 1)"
    [[ -n "$target" ]] || die 64 "no manifest before $cur"
  fi
  [[ "$target" =~ $RE_NUM ]] || die 64 "invalid manifest number: $target"
  [[ -f "$ENV_DIR/manifests/$target" ]] || die 64 "manifest $target is not kept on this server"
  [[ "$target" != "$cur" ]] || die 64 "manifest $target is already current"

  local rc=0
  apply_transition "$(current_file)" "$ENV_DIR/manifests/$target" || rc=$?
  if [[ "$rc" == 0 ]]; then
    point_current_to "$target"
    audit "rollback $cur -> $target ok"
    log "rollback ok, current manifest is $target"
    return 0
  fi
  if [[ "$rc" == 1 ]]; then
    audit "rollback $cur -> $target failed, stayed on $cur"
    die 1 "rollback to $target failed, environment kept on manifest $cur"
  fi
  audit "rollback $cur -> $target failed, RESTORE FAILED"
  die 2 "rollback to $target failed and $cur could not be restored: manual action required on $ENV_NAME"
}

cmd_rollback_service() {
  require_env
  local service="${1:-}" sha="${2:-}" force="${3:-}"
  [[ "$service" =~ $RE_SERVICE && "$sha" =~ $RE_SHA ]] || usage
  [[ "$force" == "--force" ]] ||
    die 64 "rolling back a single service runs a combination never tested together; add --force to confirm"
  has_release "$service" "$sha" || die 64 "release $service@$sha is not kept on this server"
  acquire_lock
  [[ -n "$(current_file)" ]] || die 64 "nothing deployed yet on $ENV_NAME"
  log "WARNING: $service@$sha with the other services of manifest $(current_number) was never tested together"
  TMP_DIR="$(mktemp -d)"
  echo "$service=$sha" >"$TMP_DIR/override"
  write_manifest "$(current_file)" "$TMP_DIR/override" "$TMP_DIR/candidate"
  commit_transition "$TMP_DIR/candidate" "rollback-service $service=$sha (forced)"
}

main() {
  [[ $# -ge 2 ]] || usage
  local cmd="$1"
  select_env "$2"
  shift 2
  case "$cmd" in
  init) [[ $# -eq 0 ]] || usage; cmd_init ;;
  deploy) [[ $# -eq 0 ]] || usage; cmd_deploy ;;
  status) [[ $# -eq 0 ]] || usage; cmd_status ;;
  history) [[ $# -eq 0 ]] || usage; cmd_history ;;
  rollback) [[ $# -le 1 ]] || usage; cmd_rollback "$@" ;;
  rollback-service) [[ $# -eq 3 ]] || usage; cmd_rollback_service "$@" ;;
  *) usage ;;
  esac
}

main "$@"
