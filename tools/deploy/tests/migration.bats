#!/usr/bin/env bats
# tools/deploy/bin/deploy.sh: services whose version migrates their database (issue #1661, step A11)

load helpers

setup() {
  setup_env
  db_service
  deploy_sso aaaaaaa
  : >"$DOCKER_LOG"
}

status_lines() { "$BIN_DIR/deploy.sh" status test | paste -sd ' ' -; }
backups() { ls "$CHARIOT_DEPLOY_ROOT/test/backups/sso" 2>/dev/null | sed 's/^[^_]*_//' | paste -sd ' ' -; }
log_is() { [ "$(docker_calls)" = "$(printf '%s\n' "$@")" ]; }

# --- nominal --------------------------------------------------------------

@test "same version: started then configured, the database is not touched" {
  run deploy_sso bbbbbbb
  [ "$status" -eq 0 ]
  log_is "stop sso@bbbbbbb" "up sso@bbbbbbb" "run sso@bbbbbbb"
  [ -z "$(backups)" ]
}

@test "new version: database saved, migrated and configured without users, then opened" {
  run deploy_sso ccccccc
  [ "$status" -eq 0 ]
  log_is "stop sso@ccccccc" "save sso" "hidden-up sso@ccccccc" "run sso@ccccccc" "stop sso@ccccccc" "up sso@ccccccc"
  [ "$(backups)" = "26.4.7.dump" ]
  [ "$(cat "$FAKE_STATE/db")" = "26.8.3 accounts" ]
  [ "$(status_lines)" = "manifest=2 sso=ccccccc" ]
  grep -q "migration sso 26.4.7 -> 26.8.3 ok" "$CHARIOT_DEPLOY_ROOT/test/history.log"
}

@test "a migrated service goes last, after the services that could still fail" {
  run deploy_sso ccccccc web=ccccccc
  [ "$status" -eq 0 ]
  [ "$(docker_calls | head -n 2)" = "$(printf 'up web@ccccccc\nstop sso@ccccccc')" ]
}

@test "versions are compared as versions: 26.10 is newer than 26.8" {
  deploy_sso ccccccc
  run deploy_sso ddddddd
  [ "$status" -eq 0 ]
  [ "$(cat "$FAKE_STATE/db")" = "26.10.0 accounts" ]
}

@test "only the last backups are kept" {
  export DEPLOY_KEEP_BACKUPS=1
  deploy_sso ccccccc
  deploy_sso ddddddd
  [ "$(backups)" = "26.8.3.dump" ]
}

# --- failures -------------------------------------------------------------

@test "a failing migration restores the database and the previous release" {
  export FAKE_DOCKER_FAIL="ccccccc"
  run deploy_sso ccccccc
  [ "$status" -eq 1 ]
  log_is "stop sso@ccccccc" "save sso" "hidden-up sso@ccccccc" "stop sso@ccccccc" "restore sso" "stop sso@aaaaaaa" "up sso@aaaaaaa" "run sso@aaaaaaa"
  [ "$(cat "$FAKE_STATE/db")" = "26.4.7 accounts" ]
  [ "$(status_lines)" = "manifest=1 sso=aaaaaaa" ]
}

@test "a configuration refused by the new version restores the database before anyone could use it" {
  export FAKE_CONFIGURE_FAIL="ccccccc"
  run deploy_sso ccccccc
  [ "$status" -eq 1 ]
  ! docker_calls | grep -qx "up sso@ccccccc"
  [ "$(cat "$FAKE_STATE/db")" = "26.4.7 accounts" ]
}

@test "a new version that fails when it opens is sent back too" {
  export FAKE_OPEN_FAIL="ccccccc"
  run deploy_sso ccccccc
  [ "$status" -eq 1 ]
  [ "$(cat "$FAKE_STATE/db")" = "26.4.7 accounts" ]
  [ "$(status_lines)" = "manifest=1 sso=aaaaaaa" ]
}

@test "same version: a refused configuration puts back the previous release and its configuration" {
  export FAKE_CONFIGURE_FAIL="bbbbbbb"
  run deploy_sso bbbbbbb
  [ "$status" -eq 1 ]
  log_is "stop sso@bbbbbbb" "up sso@bbbbbbb" "run sso@bbbbbbb" "stop sso@aaaaaaa" "up sso@aaaaaaa" "run sso@aaaaaaa"
}

@test "no backup, no migration: the previous version is started again" {
  export FAKE_SAVE_FAIL=1
  run deploy_sso ccccccc
  [ "$status" -eq 1 ]
  log_is "stop sso@ccccccc" "save sso" "stop sso@aaaaaaa" "up sso@aaaaaaa" "run sso@aaaaaaa"
  [ -z "$(backups)" ]
}

@test "exit code 2 when the database cannot be restored: the previous version is not started on it" {
  export FAKE_DOCKER_FAIL="ccccccc" FAKE_RESTORE_FAIL=1
  run deploy_sso ccccccc
  [ "$status" -eq 2 ]
  ! docker_calls | grep -q "sso@aaaaaaa"
  [ "$(backups)" = "26.4.7.dump" ]
}

@test "an image that cannot be pulled refuses the deployment before any change" {
  export FAKE_PULL_FAIL="ccccccc"
  run deploy_sso ccccccc web=ccccccc
  [ "$status" -eq 1 ]
  [ ! -s "$DOCKER_LOG" ]
}

@test "an interrupted migration is never mistaken for a working service" {
  echo "26.8.3" >"$FAKE_STATE/container"
  run deploy_sso ccccccc
  [ "$status" -eq 1 ]
  [[ "$output" == *"migration was interrupted"* ]]
  [ ! -s "$DOCKER_LOG" ]
}

# --- going back on purpose ------------------------------------------------

@test "rollback and deployment to an older version are refused before any change" {
  deploy_sso ccccccc
  : >"$DOCKER_LOG"
  run "$BIN_DIR/deploy.sh" rollback test
  [ "$status" -eq 1 ]
  [[ "$output" == *"--restore-database"* ]]
  run deploy_sso bbbbbbb
  [ "$status" -eq 1 ]
  run "$BIN_DIR/deploy.sh" rollback-service test sso aaaaaaa --force
  [ "$status" -eq 1 ]
  [ ! -s "$DOCKER_LOG" ]
  [ "$(status_lines)" = "manifest=2 sso=ccccccc" ]
}

@test "rollback --restore-database restores the backup of the older version and saves the newer one" {
  deploy_sso ccccccc
  echo "26.8.3 accounts-and-new-ones" >"$FAKE_STATE/db"
  run "$BIN_DIR/deploy.sh" rollback test --restore-database
  [ "$status" -eq 0 ]
  [ "$(cat "$FAKE_STATE/db")" = "26.4.7 accounts" ]
  [ "$(backups)" = "26.4.7.dump 26.8.3.dump" ]
  [ "$(status_lines)" = "manifest=1 sso=aaaaaaa" ]
}

@test "a failing rollback --restore-database brings back the newer database" {
  deploy_sso ccccccc
  echo "26.8.3 accounts-and-new-ones" >"$FAKE_STATE/db"
  export FAKE_DOCKER_FAIL="aaaaaaa"
  run "$BIN_DIR/deploy.sh" rollback test --restore-database
  [ "$status" -eq 1 ]
  [ "$(cat "$FAKE_STATE/db")" = "26.8.3 accounts-and-new-ones" ]
  [ "$(status_lines)" = "manifest=2 sso=ccccccc" ]
}

@test "--restore-database is refused over the deployment key" {
  deploy_sso ccccccc
  SSH_ORIGINAL_COMMAND="rollback test --restore-database" run "$BIN_DIR/deploy.sh" rollback test --restore-database
  [ "$status" -eq 64 ]
  DEPLOY_BIN="$BIN_DIR/deploy.sh" SSH_ORIGINAL_COMMAND="rollback test --restore-database" run "$BIN_DIR/deploy-gate.sh"
  [ "$status" -eq 64 ]
}
