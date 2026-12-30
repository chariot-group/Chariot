#!/usr/bin/env bats
# tools/deploy/bin/deploy.sh (issue #1661, step A1)

load helpers

setup() { setup_env; }

# --- nominal --------------------------------------------------------------

@test "first deployment starts every service at its sha and records manifest 1" {
  run deploy_services gateway=aaaaaaa session=bbbbbbb
  [ "$status" -eq 0 ]
  run docker_calls
  [ "$output" = "$(printf 'up gateway@aaaaaaa\nup session@bbbbbbb')" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$status" -eq 0 ]
  [ "$output" = "$(printf 'manifest=1\ngateway=aaaaaaa\nsession=bbbbbbb')" ]
}

@test "deployment only restarts the services whose sha changes and keeps the others in the manifest" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  : >"$DOCKER_LOG"
  run deploy_services gateway=ccccccc
  [ "$status" -eq 0 ]
  run docker_calls
  [ "$output" = "up gateway@ccccccc" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$output" = "$(printf 'manifest=2\ngateway=ccccccc\nsession=bbbbbbb')" ]
}

@test "redeploying the current sha applies the service again, to take its new env file, without a new manifest" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  : >"$DOCKER_LOG"
  run deploy_services gateway=aaaaaaa
  [ "$status" -eq 0 ]
  [ "$(docker_calls)" = "up gateway@aaaaaaa" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$output" = "$(printf 'manifest=1\ngateway=aaaaaaa\nsession=bbbbbbb')" ]
}

@test "a service that fails when applied again needs a manual action: there is no previous env file" {
  deploy_services gateway=aaaaaaa
  : >"$DOCKER_LOG"
  FAKE_DOCKER_FAIL="aaaaaaa" run deploy_services gateway=aaaaaaa
  [ "$status" -eq 2 ]
  [[ "$output" == *"fix this file, then deploy again"* ]]
  [ "$(docker_calls)" = "up gateway@aaaaaaa" ]
}

@test "a service applied again is left alone when another one fails and is rolled back" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  : >"$DOCKER_LOG"
  FAKE_DOCKER_FAIL="ccccccc" run deploy_services gateway=aaaaaaa session=ccccccc
  [ "$status" -eq 1 ]
  [ "$(docker_calls)" = "$(printf 'up gateway@aaaaaaa\nup session@ccccccc\nup session@bbbbbbb')" ]
}

@test "the shared env file is passed to compose and never stored in the release" {
  echo "SECRET=1" >"$CHARIOT_DEPLOY_ROOT/test/shared/gateway.env"
  deploy_services gateway=aaaaaaa
  grep -q -- "--env-file $CHARIOT_DEPLOY_ROOT/test/shared/gateway.env" "$DOCKER_LOG"
  [ -f "$CHARIOT_DEPLOY_ROOT/test/services/gateway/releases/aaaaaaa/compose.yml" ]
  [ ! -e "$CHARIOT_DEPLOY_ROOT/test/services/gateway/releases/aaaaaaa/.env" ]
}

@test "history lists the kept manifests and marks the current one" {
  deploy_services gateway=aaaaaaa
  deploy_services gateway=ccccccc
  run "$BIN_DIR/deploy.sh" history test
  [ "$status" -eq 0 ]
  [[ "${lines[0]}" == "  1" ]]
  [[ "${lines[2]}" == "* 2" ]]
}

@test "init opens the shared env files to the deploy group only" {
  run stat -c '%a' "$CHARIOT_DEPLOY_ROOT/test/shared"
  [ "$output" = "2770" ]
}

# --- checks before any change ---------------------------------------------

@test "a variable missing from the shared env file refuses the whole deployment before any change" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  : >"$DOCKER_LOG"
  FAKE_DOCKER_UNSET="session:DATABASE_URL session:REDIS_URL" run deploy_services gateway=ccccccc session=ddddddd
  [ "$status" -eq 1 ]
  [[ "$output" == *"session: missing from shared/session.env: DATABASE_URL REDIS_URL"* ]]
  [ ! -s "$DOCKER_LOG" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$output" = "$(printf 'manifest=1\ngateway=aaaaaaa\nsession=bbbbbbb')" ]
}

@test "an invalid compose file refuses the deployment before any change" {
  FAKE_DOCKER_INVALID="ccccccc" run deploy_services gateway=ccccccc
  [ "$status" -eq 1 ]
  [[ "$output" == *"invalid compose file"* ]]
  [ ! -s "$DOCKER_LOG" ]
}

# --- automatic rollback ---------------------------------------------------

@test "a failing service rolls back every service of the deployment to the previous manifest" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  : >"$DOCKER_LOG"
  export FAKE_DOCKER_FAIL="ddddddd"
  run deploy_services gateway=ccccccc session=ddddddd
  [ "$status" -eq 1 ]
  run docker_calls
  [ "$output" = "$(printf 'up gateway@ccccccc\nup session@ddddddd\nup gateway@aaaaaaa\nup session@bbbbbbb')" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$output" = "$(printf 'manifest=1\ngateway=aaaaaaa\nsession=bbbbbbb')" ]
  [ ! -e "$CHARIOT_DEPLOY_ROOT/test/manifests/2" ]
  grep -q "rolled back to manifest=1" "$CHARIOT_DEPLOY_ROOT/test/history.log"
}

@test "a failing first deployment stops the new service and leaves nothing deployed" {
  export FAKE_DOCKER_FAIL="aaaaaaa"
  run deploy_services gateway=aaaaaaa
  [ "$status" -eq 1 ]
  run docker_calls
  [ "$output" = "$(printf 'up gateway@aaaaaaa\ndown gateway@aaaaaaa')" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$status" -eq 1 ]
}

@test "exit code 2 when the previous release cannot be restored either" {
  deploy_services gateway=aaaaaaa
  export FAKE_DOCKER_FAIL="aaaaaaa ccccccc"
  run deploy_services gateway=ccccccc
  [ "$status" -eq 2 ]
  [[ "$output" == *"manual action required"* ]]
  grep -q "ROLLBACK FAILED" "$CHARIOT_DEPLOY_ROOT/test/history.log"
}

# --- manual rollback ------------------------------------------------------

@test "rollback without argument goes back to the previous manifest, touching only what differs" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  deploy_services gateway=ccccccc
  : >"$DOCKER_LOG"
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 0 ]
  run docker_calls
  [ "$output" = "up gateway@aaaaaaa" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "${lines[0]}" = "manifest=1" ]
}

@test "rollback without argument skips the broken version that a first rollback left behind" {
  deploy_services gateway=aaaaaaa
  deploy_services gateway=bbbbbbb
  "$BIN_DIR/deploy.sh" rollback test
  deploy_services gateway=ccccccc
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 0 ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$output" = "$(printf 'manifest=1\ngateway=aaaaaaa')" ]
  # Manifest 1 replaced nothing: there is nothing further back.
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 64 ]
}

@test "rollback without argument uses the number below for manifests that do not record the previous one" {
  deploy_services gateway=aaaaaaa
  deploy_services gateway=ccccccc
  sed -i '/^# previous=/d' "$CHARIOT_DEPLOY_ROOT"/test/manifests/*
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 0 ]
  run "$BIN_DIR/deploy.sh" status test
  [ "${lines[0]}" = "manifest=1" ]
}

@test "the manifest that current replaced is kept, however old" {
  export DEPLOY_KEEP_MANIFESTS=2
  deploy_services gateway=aaaaaaa
  deploy_services gateway=bbbbbbb
  "$BIN_DIR/deploy.sh" rollback test
  deploy_services gateway=ccccccc
  [ -e "$CHARIOT_DEPLOY_ROOT/test/manifests/1" ]
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 0 ]
}

@test "rollback to an explicit manifest, then a new deployment gets the next number" {
  deploy_services gateway=aaaaaaa
  deploy_services gateway=ccccccc
  deploy_services gateway=ddddddd
  run "$BIN_DIR/deploy.sh" rollback test 1
  [ "$status" -eq 0 ]
  deploy_services gateway=eeeeeee
  run "$BIN_DIR/deploy.sh" status test
  [ "${lines[0]}" = "manifest=4" ]
}

@test "rollback stops a service that did not exist in the target manifest" {
  deploy_services gateway=aaaaaaa
  deploy_services media=bbbbbbb
  : >"$DOCKER_LOG"
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 0 ]
  run docker_calls
  [ "$output" = "down media@bbbbbbb" ]
}

@test "a failing rollback keeps the current manifest" {
  deploy_services gateway=aaaaaaa
  deploy_services gateway=ccccccc
  export FAKE_DOCKER_FAIL="aaaaaaa"
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 1 ]
  run "$BIN_DIR/deploy.sh" status test
  [ "${lines[0]}" = "manifest=2" ]
}

@test "rollback refuses the current manifest, an unknown one and an empty environment" {
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 64 ]
  deploy_services gateway=aaaaaaa
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 64 ]
  run "$BIN_DIR/deploy.sh" rollback test 1
  [ "$status" -eq 64 ]
  run "$BIN_DIR/deploy.sh" rollback test 9
  [ "$status" -eq 64 ]
}

@test "rollback-service requires --force and records a new manifest with a warning" {
  deploy_services gateway=aaaaaaa session=bbbbbbb
  deploy_services gateway=ccccccc session=ddddddd
  run "$BIN_DIR/deploy.sh" rollback-service test gateway aaaaaaa
  [ "$status" -eq 64 ]
  : >"$DOCKER_LOG"
  run "$BIN_DIR/deploy.sh" rollback-service test gateway aaaaaaa --force
  [ "$status" -eq 0 ]
  [[ "$output" == *"never tested together"* ]]
  run docker_calls
  [ "$output" = "up gateway@aaaaaaa" ]
  run "$BIN_DIR/deploy.sh" status test
  [ "$output" = "$(printf 'manifest=3\ngateway=aaaaaaa\nsession=ddddddd')" ]
}

@test "rollback-service refuses a release that is not kept on the server" {
  deploy_services gateway=aaaaaaa
  run "$BIN_DIR/deploy.sh" rollback-service test gateway fffffff --force
  [ "$status" -eq 64 ]
}

# --- guards ---------------------------------------------------------------

@test "a deployment waits for the environment lock and gives up with exit 3" {
  ( flock 9; sleep 5 ) 9>"$CHARIOT_DEPLOY_ROOT/test/.lock" &
  sleep 0.3
  export DEPLOY_LOCK_TIMEOUT=1
  run deploy_services gateway=aaaaaaa
  [ "$status" -eq 3 ]
  [ ! -s "$DOCKER_LOG" ]
  kill %1 2>/dev/null || true
}

@test "an uninitialised environment and an invalid environment name are refused" {
  run "$BIN_DIR/deploy.sh" status other
  [ "$status" -eq 64 ]
  run "$BIN_DIR/deploy.sh" status ../etc
  [ "$status" -eq 64 ]
}

@test "init is refused over the deployment key" {
  SSH_ORIGINAL_COMMAND="init test" run "$BIN_DIR/deploy.sh" init fresh
  [ "$status" -eq 64 ]
  [ ! -d "$CHARIOT_DEPLOY_ROOT/fresh" ]
}

@test "a bundle with a path escaping its directory is refused" {
  mkdir -p "$BATS_TEST_TMPDIR/evil/sub"
  echo "gateway=aaaaaaa" >"$BATS_TEST_TMPDIR/evil/manifest"
  tar -C "$BATS_TEST_TMPDIR/evil/sub" -P -cf "$BATS_TEST_TMPDIR/evil.tar" ../manifest
  run "$BIN_DIR/deploy.sh" deploy test <"$BATS_TEST_TMPDIR/evil.tar"
  [ "$status" -eq 64 ]
  [[ "$output" == *"unsafe path"* ]]
}

@test "a bundle containing a symlink is refused" {
  mkdir -p "$BATS_TEST_TMPDIR/evil/services/gateway"
  echo "gateway=aaaaaaa" >"$BATS_TEST_TMPDIR/evil/manifest"
  ln -s /etc/passwd "$BATS_TEST_TMPDIR/evil/services/gateway/compose.yml"
  tar -C "$BATS_TEST_TMPDIR/evil" -cf "$BATS_TEST_TMPDIR/evil.tar" manifest services
  run "$BIN_DIR/deploy.sh" deploy test <"$BATS_TEST_TMPDIR/evil.tar"
  [ "$status" -eq 64 ]
}

@test "a bundle with an invalid manifest or a missing compose file is refused" {
  mkdir -p "$BATS_TEST_TMPDIR/bad/services"
  echo "gateway=not-a-sha" >"$BATS_TEST_TMPDIR/bad/manifest"
  tar -C "$BATS_TEST_TMPDIR/bad" -cf "$BATS_TEST_TMPDIR/bad.tar" manifest services
  run "$BIN_DIR/deploy.sh" deploy test <"$BATS_TEST_TMPDIR/bad.tar"
  [ "$status" -eq 64 ]

  echo "gateway=aaaaaaa" >"$BATS_TEST_TMPDIR/bad/manifest"
  tar -C "$BATS_TEST_TMPDIR/bad" -cf "$BATS_TEST_TMPDIR/bad.tar" manifest services
  run "$BIN_DIR/deploy.sh" deploy test <"$BATS_TEST_TMPDIR/bad.tar"
  [ "$status" -eq 64 ]
  [ ! -s "$DOCKER_LOG" ]
}

@test "old manifests and the releases only they reference are pruned" {
  export DEPLOY_KEEP_MANIFESTS=2
  deploy_services gateway=aaaaaaa session=bbbbbbb
  deploy_services gateway=ccccccc
  deploy_services gateway=ddddddd
  [ ! -e "$CHARIOT_DEPLOY_ROOT/test/manifests/1" ]
  [ ! -d "$CHARIOT_DEPLOY_ROOT/test/services/gateway/releases/aaaaaaa" ]
  [ -d "$CHARIOT_DEPLOY_ROOT/test/services/gateway/releases/ccccccc" ]
  [ -d "$CHARIOT_DEPLOY_ROOT/test/services/session/releases/bbbbbbb" ]
}

# --- old images -----------------------------------------------------------

images() { printf '%s\n' "$@" >"$FAKE_STATE/images"; }

@test "images of the releases that are no longer kept are removed, and nothing else" {
  export DEPLOY_KEEP_MANIFESTS=2
  deploy_services gateway=aaaaaaa session=bbbbbbb
  deploy_services gateway=ccccccc
  images example/gateway:aaaaaaa example/gateway:ccccccc example/gateway:ddddddd example/gateway:latest \
    example/session:bbbbbbb example/other:aaaaaaa postgres:16
  run deploy_services gateway=ddddddd
  [ "$status" -eq 0 ]
  [ "$(cat "$FAKE_STATE/images")" = "$(printf '%s\n' example/gateway:ccccccc example/gateway:ddddddd \
    example/gateway:latest example/session:bbbbbbb example/other:aaaaaaa postgres:16)" ]
}

@test "an old image that docker refuses to remove does not fail the deployment" {
  images example/gateway:aaaaaaa example/gateway:eeeeeee
  FAKE_IMAGE_IN_USE="eeeeeee" run deploy_services gateway=aaaaaaa
  [ "$status" -eq 0 ]
  [[ "$output" == *"could not remove old image example/gateway:eeeeeee"* ]]
}

@test "a failed deployment removes no image" {
  deploy_services gateway=aaaaaaa
  images example/gateway:aaaaaaa example/gateway:eeeeeee
  FAKE_DOCKER_FAIL="ccccccc" run deploy_services gateway=ccccccc
  [ "$status" -eq 1 ]
  [ "$(wc -l <"$FAKE_STATE/images")" -eq 2 ]
}
