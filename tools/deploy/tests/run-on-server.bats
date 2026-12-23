#!/usr/bin/env bats
# tools/deploy/bin/run-on-server.sh (issue #1661)

setup() {
  BIN="$(cd "$BATS_TEST_DIRNAME/../bin" && pwd)/run-on-server.sh"
  cd "$BATS_TEST_TMPDIR"
  mkdir fake home
  # Fake ssh: $FAKE_DOWN: never answers. Otherwise "status" and "history" print, other commands exit with $FAKE_RC.
  cat >fake/ssh <<'SH'
#!/usr/bin/env bash
while [[ "$1" != deploy@* ]]; do shift; done
shift
[[ -n "${FAKE_DOWN:-}" ]] && { echo "Connection refused" >&2; exit 255; }
echo "$*" >>calls
case "$1" in
status) echo "manifest=3"; echo "web=aaaaaaa"; exit "${FAKE_STATUS_RC:-0}" ;;
history) echo "* 3" ;;
deploy) cat >received; exit "${FAKE_RC:-0}" ;;
*) exit "${FAKE_RC:-0}" ;;
esac
SH
  chmod +x fake/ssh
  export PATH="$PWD/fake:$PATH" HOME="$PWD/home" CONNECT_PAUSE=0
  export SSH_KEY=k KNOWN_HOSTS=h HOST=server.invalid LAST=false BUNDLE="$PWD/bundle"
  export GITHUB_OUTPUT="$PWD/output" GITHUB_STEP_SUMMARY="$PWD/summary"
  echo content >bundle
  touch output summary
}

@test "deploy sends the bundle once and gives the exit code" {
  run "$BIN" deploy integ
  [ "$status" -eq 0 ]
  [ "$(cat received)" = content ]
  [ "$(grep -c '^deploy integ$' calls)" -eq 1 ]
  [ "$(cat output)" = "rc=0" ]
}

@test "status gives the manifest to the next jobs" {
  run "$BIN" status integ
  [ "$status" -eq 0 ]
  grep -q '^web=aaaaaaa$' output
}

@test "an environment without any deployment is not an error" {
  FAKE_STATUS_RC=1 run "$BIN" status integ
  [ "$status" -eq 0 ]
  grep -q '^rc=1$' output
}

@test "a runner that cannot reach the server leaves the turn to another one" {
  FAKE_DOWN=1 run "$BIN" deploy integ
  [ "$status" -eq 0 ]
  [ "$(cat output)" = "unreachable=true" ]
  [ ! -e received ]
}

@test "the last runner fails when the server cannot be reached" {
  FAKE_DOWN=1 LAST=true run "$BIN" deploy integ
  [ "$status" -eq 1 ]
  grep -q '^rc=unreachable$' output
}

@test "a connection lost during a deployment or a rollback never leaves the turn to another runner" {
  for cmd in "deploy integ" "rollback integ 2"; do
    : >output
    # shellcheck disable=SC2086
    FAKE_RC=255 run "$BIN" $cmd
    [ "$status" -eq 255 ]
    [ "$(cat output)" = "rc=255" ]
  done
}

@test "a failed deployment keeps its exit code" {
  FAKE_RC=2 run "$BIN" deploy integ
  [ "$status" -eq 2 ]
  grep -q "manual action" summary
}
