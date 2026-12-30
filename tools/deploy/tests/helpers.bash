# Shared setup for the tools/deploy bats tests. Docker is replaced by a fake that
# records every call and fails for the shas listed in $FAKE_DOCKER_FAIL.

BIN_DIR="$(cd "$BATS_TEST_DIRNAME/../bin" && pwd)"

setup_env() {
  export CHARIOT_DEPLOY_ROOT="$BATS_TEST_TMPDIR/root"
  export DOCKER="$BATS_TEST_TMPDIR/fake-docker"
  export DOCKER_LOG="$BATS_TEST_TMPDIR/docker.log"
  export FAKE_DOCKER_FAIL=""
  export FAKE_DOCKER_UNSET=""
  export FAKE_DOCKER_INVALID=""
  export DEPLOY_LOCK_TIMEOUT=2
  export FAKE_STATE="$BATS_TEST_TMPDIR/state"
  mkdir -p "$FAKE_STATE"
  unset SSH_ORIGINAL_COMMAND
  : >"$DOCKER_LOG"

  cat >"$DOCKER" <<'FAKE'
#!/usr/bin/env bash
# "config" is not logged: it warns about FAKE_DOCKER_UNSET ("<service>:<variable>") and fails for FAKE_DOCKER_INVALID tags.
# Logs "<up|down> <service-dir-name>@<tag>" and fails when the tag is listed in FAKE_DOCKER_FAIL.
#
# Service with a database (see db_service): FAKE_VERSIONS ("<tag>:<version>") gives the version of each image; the
# database is a file holding "<version> <content>", migrated by "up". Also logged: "stop", "hidden-up" (with the
# maintenance file), "run", "save", "restore". FAKE_CONFIGURE_FAIL and FAKE_OPEN_FAIL list tags; FAKE_SAVE_FAIL and
# FAKE_RESTORE_FAIL are flags.
version_of() { for v in ${FAKE_VERSIONS:-}; do [[ "${v%%:*}" == "$1" ]] && echo "${v#*:}"; done; return 0; }
# Images on the server: "<repository>:<tag>" lines of $FAKE_STATE/images. FAKE_IMAGE_IN_USE lists tags docker keeps.
if [[ "$1 $2" == "image ls" ]]; then sed -n "s|^${*: -1}:||p" "$FAKE_STATE/images" 2>/dev/null; exit 0; fi
if [[ "$1 $2" == "image rm" ]]; then
  [[ " ${FAKE_IMAGE_IN_USE:-} " == *" ${3##*:} "* ]] && exit 1
  grep -vxF "$3" "$FAKE_STATE/images" >"$FAKE_STATE/images.new"
  mv "$FAKE_STATE/images.new" "$FAKE_STATE/images"
  exit 0
fi
if [[ "$1" == image ]]; then image="${*: -1}"; version_of "${image##*:}"; exit 0; fi
if [[ "$1" == inspect ]]; then cat "$FAKE_STATE/container"; exit 0; fi
action=""
dir=""
prev=""
for arg in "$@"; do
  [[ "$prev" == "--project-directory" ]] && dir="$arg"
  [[ "$arg" == up || "$arg" == down || "$arg" == config || "$arg" == pull || "$arg" == stop || "$arg" == ps || "$arg" == run || "$arg" == exec || "$arg" == logs ]] && [[ -z "$action" ]] && action="$arg"
  prev="$arg"
done
service="$(basename "$(dirname "$(dirname "$dir")")")"
[[ "$action" == config && "$*" == *--images* ]] && { echo "postgres:16"; echo "example/$service:$CHARIOT_IMAGE_TAG"; exit 0; }
case "$action" in
ps) [[ -f "$FAKE_STATE/container" ]] && echo cid; exit 0 ;;
pull) [[ " ${FAKE_PULL_FAIL:-} " == *" $CHARIOT_IMAGE_TAG "* ]] && exit 1; exit 0 ;;
logs) exit 0 ;;
stop) echo "stop $service@$CHARIOT_IMAGE_TAG" >>"$DOCKER_LOG"; exit 0 ;;
run)
  echo "run $service@$CHARIOT_IMAGE_TAG" >>"$DOCKER_LOG"
  [[ " ${FAKE_CONFIGURE_FAIL:-} " == *" $CHARIOT_IMAGE_TAG "* ]] && exit 1
  exit 0 ;;
exec)
  case "$*" in
  *pg_dump*) echo "save $service" >>"$DOCKER_LOG"; [[ -n "${FAKE_SAVE_FAIL:-}" ]] && exit 1; cat "$FAKE_STATE/db" ;;
  *"pg_restore -l"*) sed 's/^/TABLE DATA /' ;;
  *) echo "restore $service" >>"$DOCKER_LOG"; [[ -n "${FAKE_RESTORE_FAIL:-}" ]] && exit 1; cat >"$FAKE_STATE/db" ;;
  esac
  exit 0 ;;
esac
if [[ "$action" == up && -f "$dir/deploy.conf" ]]; then
  [[ "$*" == *compose.maintenance.yml* ]] && action="hidden-up"
  echo "$action $service@$CHARIOT_IMAGE_TAG" >>"$DOCKER_LOG"
  version="$(version_of "$CHARIOT_IMAGE_TAG")"
  echo "$version" >"$FAKE_STATE/container"
  read -r db content <"$FAKE_STATE/db"
  # An older version cannot read the database of a newer one.
  [[ "$db" != "$version" && "$(printf '%s\n' "$db" "$version" | sort -V | head -n 1)" == "$version" ]] && exit 1
  echo "$version $content" >"$FAKE_STATE/db"
  [[ " $FAKE_DOCKER_FAIL " == *" $CHARIOT_IMAGE_TAG "* ]] && exit 1
  [[ "$action" == up && " ${FAKE_OPEN_FAIL:-} " == *" $CHARIOT_IMAGE_TAG "* ]] && exit 1
  exit 0
fi
if [[ "$action" == config ]]; then
  for pair in $FAKE_DOCKER_UNSET; do
    [[ "${pair%%:*}" == "$service" ]] &&
      echo "time=\"now\" level=warning msg=\"The \\\"${pair#*:}\\\" variable is not set. Defaulting to a blank string.\"" >&2
  done
  [[ " $FAKE_DOCKER_INVALID " == *" $CHARIOT_IMAGE_TAG "* ]] && { echo "yaml: broken" >&2; exit 15; }
  exit 0
fi
echo "$action $service@$CHARIOT_IMAGE_TAG $*" >>"$DOCKER_LOG"
for bad in $FAKE_DOCKER_FAIL; do
  [[ "$action" == up && "$CHARIOT_IMAGE_TAG" == "$bad" ]] && exit 1
done
exit 0
FAKE
  chmod +x "$DOCKER"

  mkdir -p "$BATS_TEST_TMPDIR/src"
  printf 'services:\n  app:\n    image: example/app:${CHARIOT_IMAGE_TAG}\n' >"$BATS_TEST_TMPDIR/src/compose.integ.yml"

  "$BIN_DIR/deploy.sh" init test >/dev/null 2>&1
}

# bundle <out> <service>=<sha> [...]: builds a bundle with the test compose file for each service.
bundle() {
  local out="$1" spec
  shift
  local specs=()
  for spec in "$@"; do specs+=("$spec:$BATS_TEST_TMPDIR/src/compose.integ.yml"); done
  "$BIN_DIR/build-bundle.sh" "$out" "${specs[@]}" 2>/dev/null
}

# deploy_services <service>=<sha> [...]: builds and deploys a bundle.
deploy_services() {
  bundle "$BATS_TEST_TMPDIR/b.tar" "$@"
  "$BIN_DIR/deploy.sh" deploy test <"$BATS_TEST_TMPDIR/b.tar"
}

# db_service: the "sso" service of the next bundles has a database migrated by its version.
db_service() {
  local src="$BATS_TEST_TMPDIR/sso"
  mkdir -p "$src"
  cp "$BATS_TEST_TMPDIR/src/compose.integ.yml" "$src/compose.integ.yml"
  echo "services: {}" >"$src/compose.maintenance.yml"
  printf '# comment\napp=app\ndatabase=db\nconfigure=job\n' >"$src/deploy.conf"
  echo "0 accounts" >"$FAKE_STATE/db"
  export FAKE_VERSIONS="aaaaaaa:26.4.7 bbbbbbb:26.4.7 ccccccc:26.8.3 ddddddd:26.10.0"
}

# deploy_sso <sha> [<service>=<sha> ...]
deploy_sso() {
  local sha="$1" spec
  shift
  local specs=("sso=$sha:$BATS_TEST_TMPDIR/sso/compose.integ.yml,compose.maintenance.yml,deploy.conf")
  for spec in "$@"; do specs+=("$spec:$BATS_TEST_TMPDIR/src/compose.integ.yml"); done
  "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" "${specs[@]}" 2>/dev/null
  "$BIN_DIR/deploy.sh" deploy test <"$BATS_TEST_TMPDIR/b.tar"
}

docker_calls() { cut -d' ' -f1,2 "$DOCKER_LOG"; }
