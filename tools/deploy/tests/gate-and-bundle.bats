#!/usr/bin/env bats
# tools/deploy/bin/deploy-gate.sh and build-bundle.sh (issue #1661, step A1)

load helpers

setup() {
  setup_env
  # deploy.sh is replaced by a stub that prints the arguments it receives.
  export DEPLOY_BIN="$BATS_TEST_TMPDIR/deploy-stub"
  printf '#!/usr/bin/env bash\necho "called: $*"\n' >"$DEPLOY_BIN"
  chmod +x "$DEPLOY_BIN"
}

gate() { SSH_ORIGINAL_COMMAND="$1" run "$BIN_DIR/deploy-gate.sh"; }

# --- deploy-gate ----------------------------------------------------------

@test "gate passes the allowed commands to deploy.sh unchanged" {
  gate "deploy integ"
  [ "$status" -eq 0 ]
  [ "$output" = "called: deploy integ" ]
  gate "status prod"
  [ "$output" = "called: status prod" ]
  gate "rollback integ 12"
  [ "$output" = "called: rollback integ 12" ]
  gate "rollback-service integ gateway 0a1b2c3 --force"
  [ "$output" = "called: rollback-service integ gateway 0a1b2c3 --force" ]
}

@test "gate refuses interactive sessions, init and unknown commands" {
  gate ""
  [ "$status" -eq 64 ]
  gate "init integ"
  [ "$status" -eq 64 ]
  gate "bash"
  [ "$status" -eq 64 ]
}

@test "gate refuses shell injection attempts without running anything" {
  for cmd in "status integ; rm -rf /" 'status $(id)' "status integ && id" "status integ | sh" "status ../integ"; do
    gate "$cmd"
    [ "$status" -eq 64 ]
    [[ "$output" != *called* ]]
  done
}

@test "gate refuses wrong arity and invalid arguments" {
  gate "deploy integ extra"
  [ "$status" -eq 64 ]
  gate "rollback integ abc"
  [ "$status" -eq 64 ]
  gate "rollback-service integ gateway 0a1b2c3"
  [ "$status" -eq 64 ]
  gate "rollback-service integ gateway nothex1 --force"
  [ "$status" -eq 64 ]
}

# --- build-bundle ---------------------------------------------------------

@test "bundle ships the compose file as compose.yml with the requested extra paths" {
  mkdir -p "$BATS_TEST_TMPDIR/src/keycloak"
  echo realm >"$BATS_TEST_TMPDIR/src/keycloak/realm.json"
  echo script >"$BATS_TEST_TMPDIR/src/config.sh"
  run "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" \
    "sso=0a1b2c3:$BATS_TEST_TMPDIR/src/compose.integ.yml,keycloak,config.sh" \
    "gateway=aaaaaaa:$BATS_TEST_TMPDIR/src/compose.integ.yml"
  [ "$status" -eq 0 ]
  run tar -tf "$BATS_TEST_TMPDIR/b.tar"
  [[ "$output" == *"services/sso/compose.yml"* ]]
  [[ "$output" == *"services/sso/keycloak/realm.json"* ]]
  [[ "$output" == *"services/sso/config.sh"* ]]
  [[ "$output" == *"services/gateway/compose.yml"* ]]
  run tar -xOf "$BATS_TEST_TMPDIR/b.tar" manifest
  [ "$output" = "$(printf 'sso=0a1b2c3\ngateway=aaaaaaa')" ]
}

@test "bundle refuses secrets, escaping paths, invalid shas and duplicates" {
  touch "$BATS_TEST_TMPDIR/src/.env"
  compose="$BATS_TEST_TMPDIR/src/compose.integ.yml"
  run "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" "sso=0a1b2c3:$compose,.env"
  [ "$status" -eq 64 ]
  run "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" "sso=0a1b2c3:$compose,../secret"
  [ "$status" -eq 64 ]
  run "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" "sso=latest:$compose"
  [ "$status" -eq 64 ]
  run "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" "sso=0a1b2c3:$compose" "sso=aaaaaaa:$compose"
  [ "$status" -eq 64 ]
  run "$BIN_DIR/build-bundle.sh" "$BATS_TEST_TMPDIR/b.tar" "sso=0a1b2c3:/nope/compose.yml"
  [ "$status" -eq 64 ]
}
