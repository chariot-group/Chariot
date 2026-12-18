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
  unset SSH_ORIGINAL_COMMAND
  : >"$DOCKER_LOG"

  cat >"$DOCKER" <<'FAKE'
#!/usr/bin/env bash
# "config" is not logged: it warns about FAKE_DOCKER_UNSET ("<service>:<variable>") and fails for FAKE_DOCKER_INVALID tags.
# Logs "<up|down> <service-dir-name>@<tag>" and fails when the tag is listed in FAKE_DOCKER_FAIL.
action=""
dir=""
prev=""
for arg in "$@"; do
  [[ "$prev" == "--project-directory" ]] && dir="$arg"
  [[ "$arg" == up || "$arg" == down || "$arg" == config ]] && action="$arg"
  prev="$arg"
done
service="$(basename "$(dirname "$(dirname "$dir")")")"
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

docker_calls() { cut -d' ' -f1,2 "$DOCKER_LOG"; }
