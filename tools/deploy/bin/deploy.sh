#!/usr/bin/env bash
# Chariot server-side deployment script (issue #1661, step A1).
#
# One environment = one directory under $CHARIOT_DEPLOY_ROOT:
#   <root>/<env>/
#     .lock                          flock target, one deployment at a time per environment
#     shared/<service>.env           secrets and settings, never part of a release
#     services/<service>/releases/<sha>/compose.yml (+ files shipped with it)
#     manifests/<n>                  full set of "service=sha" lines that ran together, with the number of the
#                                    manifest it replaced ("# previous=<n>")
#     current -> manifests/<n>       the manifest that runs now (source of truth)
#     history.log                    audit trail
#     migration.log                  docker output of the last database migration
#     backups/<service>/<date>_<version>.dump
#                                    database saved before a version change, see deploy.conf below
#
# Commands:
#   init <env>                               create the environment layout (admin only, not allowed by deploy-gate)
#   deploy <env>                             read a bundle (tar) on stdin and deploy the services it contains.
#                                            A service already at this sha is applied again, so that it takes the
#                                            changes of its shared/<service>.env
#   status <env>                             print the current manifest
#   history <env>                            list the kept manifests, current one marked
#   rollback <env> [n] [--restore-database]  switch back to manifest n (default: the one that current replaced).
#                                            --restore-database (admin only, not allowed by deploy-gate) is needed
#                                            to go back to an older database version: what was written since is lost
#   rollback-service <env> <service> <sha> --force
#                                            move a single service to a kept release (warns: untested combination)
#
# Bundle layout (built by tools/deploy/bin/build-bundle.sh):
#   manifest                 "service=sha" lines, only the services to deploy
#   services/<service>/compose.yml (+ any file the service needs next to it)
#
# A service whose new version migrates its database in a way the previous one cannot read (Keycloak) ships a
# deploy.conf next to its compose file, with "app", "database" (a Postgres service) and "configure" (one-shot
# service started once the app is healthy), and a compose.maintenance.yml that cuts the app from its users.
# When the version of the app image changes: stop the app, save the database, start the new version without
# users, configure it, then open it. Any failure restores the database and the previous release.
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
readonly KEEP_BACKUPS="${DEPLOY_KEEP_BACKUPS:-3}"
readonly VERSION_LABEL="org.opencontainers.image.version"

readonly RE_ENV='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SERVICE='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SHA='^[0-9a-f]{7,40}$'
readonly RE_NUM='^[0-9]{1,9}$'
readonly RE_VERSION='^[0-9][0-9A-Za-z.-]{0,31}$'

LOG_FD=2
# Never fails: a closed connection must not stop a database migration halfway.
log() { printf '[deploy] %s\n' "$*" >&"$LOG_FD" || true; }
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
MAINTENANCE=0         # 1: compose() adds compose.maintenance.yml
RESTORE_DATABASE=0    # 1: going back to an older database version is allowed
DATABASE_BROKEN=0     # 1: the database could not be restored, the previous release must not start on it
declare -A MIGRATIONS=() # service -> "<old version> <new version>", filled by prepare_transition
declare -A REAPPLY=()    # service -> 1: applied again although its sha does not change, filled by cmd_deploy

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

# Number of the manifest that ran before this one. It is not always the number just below: after a rollback from
# 2 to 1, manifest 3 replaces 1. Manifests written before this was recorded fall back to the number below.
previous_number() {
  local n="$1" recorded
  recorded="$(grep -E '^# previous=[0-9]*$' "$ENV_DIR/manifests/$n" | head -n 1)" || true
  if [[ -n "$recorded" ]]; then
    echo "${recorded#*=}"
  else
    manifest_numbers | awk -v c="$n" '$1 < c' | tail -n 1
  fi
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
  [[ "$MAINTENANCE" == 1 ]] && args+=(-f "$dir/compose.maintenance.yml")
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

# Starts a service at a sha, waits for it to be healthy, then configures it when it needs to be.
compose_up() {
  has_release "$1" "$2" || {
    log "release $1@$2 is not on this server"
    return 1
  }
  log "starting $1@$2"
  stop_app "$1" "$2"
  compose "$1" "$2" up -d --pull missing --quiet-pull --remove-orphans --wait --wait-timeout "$WAIT_TIMEOUT" || return 1
  configure "$1" "$2" || return 1
  record_version "$1" "$2"
}

compose_down() {
  has_release "$1" "$2" || return 0
  log "stopping $1@$2"
  compose "$1" "$2" down --remove-orphans
}

# --- database migrations (deploy.conf) ------------------------------------

conf_value() {
  local file
  file="$(release_dir "$1" "$2")/deploy.conf"
  [[ -f "$file" ]] || return 0
  grep -E "^$3=[a-z][a-z0-9-]*$" "$file" | head -n 1 | cut -d= -f2 || true
}

# Runs the one-shot configuration service of a release, if it has one.
configure() {
  local job
  job="$(conf_value "$1" "$2" configure)"
  [[ -n "$job" ]] || return 0
  log "configuring $1@$2"
  compose "$1" "$2" run --rm --no-deps -T "$job" </dev/null >&2 || {
    log "$1@$2: $job failed"
    return 1
  }
}

# Stops the app cleanly before it is replaced: compose kills it almost at once when it recreates a container, and
# a killed Keycloak stays listed as a cluster member that the next one waits for during 20 to 40 seconds.
stop_app() {
  local app
  app="$(conf_value "$1" "$2" app)"
  [[ -z "$app" ]] || compose "$1" "$2" stop "$app" || log "could not stop $app, replacing it anyway"
}

version_file() { echo "$ENV_DIR/services/$1/database-version"; }

# Version of the app image of a release (already on this server).
image_version() {
  local image
  image="$(compose "$1" "$2" config --images 2>/dev/null | grep -E ":$2$" | head -n 1)" || true
  [[ -n "$image" ]] || return 0
  "$DOCKER_BIN" image inspect -f "{{index .Config.Labels \"$VERSION_LABEL\"}}" "$image" 2>/dev/null || true
}

# Version of the app container, running or stopped. The compose project is the same for every release.
container_version() {
  local id
  id="$(compose "$1" "$2" ps -aq "$3" 2>/dev/null | head -n 1)" || true
  [[ -n "$id" ]] || return 0
  "$DOCKER_BIN" inspect -f "{{index .Config.Labels \"$VERSION_LABEL\"}}" "$id" 2>/dev/null || true
}

record_version() {
  [[ -n "$(conf_value "$1" "$2" app)" ]] || return 0
  image_version "$1" "$2" >"$(version_file "$1")"
}

older_than() { [[ "$1" != "$2" && "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -n 1)" == "$1" ]]; }

# Newest backup of a service taken at a version, empty when there is none.
latest_backup() {
  local file last=""
  for file in "$ENV_DIR/backups/$1"/*_"$2".dump; do [[ -f "$file" ]] && last="$file"; done
  echo "$last"
}

# Fills MIGRATIONS for a service, or explains why it cannot move to this release. Touches nothing but the
# image, pulled now so that the app is stopped for as short as possible.
prepare_service() {
  local service="$1" sha="$2" app new old running
  app="$(conf_value "$service" "$sha" app)"
  [[ -n "$app" ]] || return 0
  compose "$service" "$sha" pull --quiet --policy missing "$app" || {
    log "$service@$sha: cannot pull the image"
    return 1
  }
  new="$(image_version "$service" "$sha")"
  [[ "$new" =~ $RE_VERSION ]] || {
    log "$service@$sha: the image has no $VERSION_LABEL label"
    return 1
  }
  running="$(container_version "$service" "$sha" "$app")"
  old="$running"
  if [[ -f "$(version_file "$service")" ]]; then
    old="$(<"$(version_file "$service")")"
    if [[ -n "$running" && "$running" != "$old" ]]; then
      log "$service runs version $running but its database was last known at $old: a migration was interrupted." \
        "Restore $(latest_backup "$service" "$old") by hand first (docs/technical/deployment.md)"
      return 1
    fi
  fi
  [[ -z "$old" || "$old" == "$new" ]] && return 0
  if older_than "$new" "$old"; then
    if [[ "$RESTORE_DATABASE" != 1 ]]; then
      log "$service: going from version $old back to $new needs the backup of its database, and everything written since" \
        "(accounts, passwords) would be lost. An administrator can do it on the server: rollback $ENV_NAME <n> --restore-database"
      return 1
    fi
    [[ -n "$(latest_backup "$service" "$new")" ]] || {
      log "$service: no backup of its database at version $new"
      return 1
    }
  fi
  [[ -f "$(release_dir "$service" "$sha")/compose.maintenance.yml" && -n "$(conf_value "$service" "$sha" database)" ]] || {
    log "$service@$sha: a version change needs compose.maintenance.yml and \"database\" in deploy.conf"
    return 1
  }
  if [[ ${#MIGRATIONS[@]} -gt 0 ]]; then
    log "${!MIGRATIONS[*]} and $service both change version: deploy them separately"
    return 1
  fi
  MIGRATIONS["$service"]="$old $new"
  log "$service goes from version $old to $new: its database will be saved first"
}

# A service to start when going from one sha to another.
to_start() { [[ "$2" != "$3" || -n "${REAPPLY[$1]:-}" ]]; }

# Checks every service to start between two manifests.
prepare_transition() {
  local from="$1" to="$2" service sha ok=1
  MIGRATIONS=()
  for service in $(manifest_services "$to"); do
    sha="$(manifest_sha "$to" "$service")"
    to_start "$service" "$(manifest_sha "$from" "$service")" "$sha" || continue
    prepare_service "$service" "$sha" || ok=0
  done
  [[ "$ok" == 1 ]]
}

# Writes the database to a file, through a temporary name: a backup that exists is complete.
save_database() {
  local service="$1" sha="$2" file="$3" db
  db="$(conf_value "$service" "$sha" database)"
  # shellcheck disable=SC2016 # expanded in the container
  compose "$service" "$sha" exec -T "$db" sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' \
    </dev/null >"$file.part" || { rm -f "$file.part"; return 1; }
  compose "$service" "$sha" exec -T "$db" pg_restore -l <"$file.part" | grep -c 'TABLE DATA' >/dev/null ||
    { rm -f "$file.part"; return 1; }
  mv "$file.part" "$file"
}

# Replaces the database with a backup. The app must be stopped.
restore_database() {
  local service="$1" sha="$2" file="$3" db
  db="$(conf_value "$service" "$sha" database)"
  log "restoring the database of $service from $file"
  # shellcheck disable=SC2016 # expanded in the container
  compose "$service" "$sha" exec -T "$db" sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres \
      -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE)" -c "CREATE DATABASE \"$POSTGRES_DB\"" &&
    pg_restore --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <"$file"
}

# Same as compose_up for a service in MIGRATIONS. On failure the database is back to its previous state and the
# app is stopped: the caller starts the previous release.
migrate_up() {
  local service="$1" sha="$2" app old new dir backup source="" n
  read -r old new <<<"${MIGRATIONS[$service]}"
  app="$(conf_value "$service" "$sha" app)"
  dir="$ENV_DIR/backups/$service"
  mkdir -p "$dir"
  backup="$dir/$(date -u +%Y%m%dT%H%M%SZ)_$old.dump"
  if older_than "$new" "$old"; then source="$(latest_backup "$service" "$new")"; fi

  detach_output
  log "stopping $service $old and saving its database"
  if ! compose "$service" "$sha" stop "$app" || ! save_database "$service" "$sha" "$backup"; then
    show_migration_log
    log "could not save the database of $service, nothing was changed"
    return 1
  fi
  log "database saved in $backup"

  if { [[ -z "$source" ]] || restore_database "$service" "$sha" "$source"; } &&
    migrate_hidden "$service" "$sha" "$app" &&
    log "opening $service $new to its users" && stop_app "$service" "$sha" &&
    compose "$service" "$sha" up -d --remove-orphans --wait --wait-timeout "$WAIT_TIMEOUT"; then
    record_version "$service" "$sha"
    audit "migration $service $old -> $new ok backup=${backup##*/}"
    # shellcheck disable=SC2012 # names are built above
    n="$(ls -1 "$dir" | head -n "-$KEEP_BACKUPS")"
    while IFS= read -r backup; do [[ -n "$backup" ]] && rm -f "$dir/$backup"; done <<<"$n"
    return 0
  fi

  log "$service $new failed, nobody could use it: putting its database back"
  compose "$service" "$sha" logs --no-color --tail 40 "$app" >&2 || true
  show_migration_log
  compose "$service" "$sha" stop "$app" || true
  if restore_database "$service" "$sha" "$backup"; then
    audit "migration $service $old -> $new failed, database restored from ${backup##*/}"
    return 1
  fi
  DATABASE_BROKEN=1
  audit "migration $service $old -> $new failed, DATABASE NOT RESTORED backup=${backup##*/}"
  show_migration_log
  log "could not restore the database of $service: the backup is $backup"
  return 1
}

# From here the operation goes to its end, even if the connection that started it is lost: docker would stop on
# its first message, so its output goes to a file. log() keeps writing to the connection.
detach_output() {
  trap '' HUP INT TERM PIPE
  exec 3>&2 2>"$ENV_DIR/migration.log"
  LOG_FD=3
}
show_migration_log() { tail -n 60 "$ENV_DIR/migration.log" >&3 || true; }

# Starts the new version out of reach of its users: it migrates the database and gets its configuration.
migrate_hidden() {
  local rc=0
  log "starting $1@$2 without users to migrate its database"
  MAINTENANCE=1
  { compose "$1" "$2" up -d --wait --wait-timeout "$WAIT_TIMEOUT" "$3" && configure "$1" "$2"; } || rc=1
  MAINTENANCE=0
  return "$rc"
}

start_service() {
  if [[ -n "${MIGRATIONS[$1]:-}" ]]; then migrate_up "$1" "$2"; else compose_up "$1" "$2"; fi
}

# Moves the environment from manifest $from to manifest $to, service by service.
# Only services whose sha differs, or listed in REAPPLY, are touched. On failure, every touched service
# is put back to $from; returns 1 when that worked, 2 when it did not.
# A service applied again has no previous state to go back to: its old env file is not kept.
apply_transition() {
  local from="$1" to="$2" service old new
  local -a touched=() order=()
  local failed=""

  # A migrated service goes last: once it is open to its users, nothing can send it back.
  for service in $(manifest_services "$to"); do [[ -n "${MIGRATIONS[$service]:-}" ]] || order+=("$service"); done
  order+=("${!MIGRATIONS[@]}")

  for service in "${order[@]}"; do
    old="$(manifest_sha "$from" "$service")"
    new="$(manifest_sha "$to" "$service")"
    to_start "$service" "$old" "$new" || continue
    touched+=("$service")
    if ! start_service "$service" "$new"; then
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
    if [[ "$DATABASE_BROKEN" == 1 && -n "${MIGRATIONS[$service]:-}" ]]; then
      rollback_ok=0
    elif [[ "$old" == "$new" ]]; then
      [[ "$service@$new" == "$failed" ]] || continue
      log "$service@$old does not start with the current shared/$service.env: fix this file, then deploy again"
      rollback_ok=0
    elif [[ -n "$old" ]]; then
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

# Removes the images of a service that no kept manifest references. $2 is its deployed release, which names the
# image repository: one per service and environment, so the other environment of the server is never touched.
# Only sha tags are removed. Never fails: docker refuses to remove an image in use, and a full disk is not a
# reason to report a successful deployment as failed.
prune_images() {
  local service="$1" sha="$2" image repository tag
  image="$(compose "$service" "$sha" config --images 2>/dev/null | grep -E ":$sha$" | head -n 1)" || true
  [[ -n "$image" ]] || return 0
  repository="${image%:*}"
  while IFS= read -r tag; do
    [[ "$tag" =~ $RE_SHA && -z "${referenced["$service@$tag"]:-}" ]] || continue
    if "$DOCKER_BIN" image rm "$repository:$tag" >/dev/null 2>&1; then
      log "removed old image $repository:$tag"
    else
      log "could not remove old image $repository:$tag"
    fi
  done < <("$DOCKER_BIN" image ls --format '{{.Tag}}' "$repository" 2>/dev/null)
}

# Keeps the last $KEEP_MANIFESTS manifests (with current and the one it replaced), and the releases and images
# they reference.
prune() {
  local keep_from n cur previous file service sha dir i
  local -a all
  cur="$(current_number)"
  previous="$(previous_number "$cur")"
  mapfile -t all < <(manifest_numbers)
  keep_from=$((${#all[@]} - KEEP_MANIFESTS))
  for ((i = 0; i < keep_from; i++)); do
    n="${all[$i]}"
    [[ "$n" == "$cur" || "$n" == "$previous" ]] && continue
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
  for service in $(manifest_services "$(current_file)"); do
    prune_images "$service" "$(manifest_sha "$(current_file)" "$service")"
  done
}

# Runs the transition from current to manifest file $candidate and records the result.
# $label describes the operation for logs and audit.
commit_transition() {
  local candidate="$1" label="$2" from n rc=0
  from="$(current_file)"
  n="$(next_number)"
  { echo "# previous=$(current_number)"; cat "$candidate"; } >"$ENV_DIR/manifests/$n"
  apply_transition "$from" "$ENV_DIR/manifests/$n" || rc=$?
  if [[ "$rc" == 0 ]]; then
    # Same services at the same shas: a new manifest would make "rollback" go back to the same state.
    if [[ -n "$from" ]] && diff -q <(grep -v '^#' "$from") <(grep -v '^#' "$ENV_DIR/manifests/$n") >/dev/null; then
      rm -f "$ENV_DIR/manifests/$n"
      n="$(current_number)"
    fi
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
    [[ "$(manifest_sha "$(current_file)" "$service")" != "$sha" ]] || REAPPLY["$service"]=1
  done
  write_manifest "$(current_file)" "$TMP_DIR/x/manifest" "$TMP_DIR/candidate"
  if [[ "$valid" == 0 ]] || ! prepare_transition "$(current_file)" "$TMP_DIR/candidate"; then
    audit "deploy refused before any change"
    die 1 "deploy refused, no service was touched on $ENV_NAME"
  fi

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
  local target="" cur arg
  for arg in "$@"; do
    if [[ "$arg" == --restore-database ]]; then RESTORE_DATABASE=1; else target="$arg"; fi
  done
  [[ "$RESTORE_DATABASE" == 1 && -n "${SSH_ORIGINAL_COMMAND:-}" ]] &&
    die 64 "--restore-database is not allowed over the deployment key"
  acquire_lock
  cur="$(current_number)"
  [[ -n "$cur" ]] || die 64 "nothing deployed yet on $ENV_NAME"
  if [[ -z "$target" ]]; then
    target="$(previous_number "$cur")"
    [[ -n "$target" ]] || die 64 "no manifest before $cur"
  fi
  [[ "$target" =~ $RE_NUM ]] || die 64 "invalid manifest number: $target"
  [[ -f "$ENV_DIR/manifests/$target" ]] || die 64 "manifest $target is not kept on this server"
  [[ "$target" != "$cur" ]] || die 64 "manifest $target is already current"

  prepare_transition "$(current_file)" "$ENV_DIR/manifests/$target" ||
    die 1 "rollback refused, no service was touched on $ENV_NAME"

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
  prepare_transition "$(current_file)" "$TMP_DIR/candidate" ||
    die 1 "rollback refused, no service was touched on $ENV_NAME"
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
  rollback) [[ $# -le 2 ]] || usage; cmd_rollback "$@" ;;
  rollback-service) [[ $# -eq 3 ]] || usage; cmd_rollback_service "$@" ;;
  *) usage ;;
  esac
}

main "$@"
