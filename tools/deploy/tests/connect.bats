#!/usr/bin/env bats
# tools/deploy/bin/connect.sh (issue #1661)

setup() {
  BIN="$(cd "$BATS_TEST_DIRNAME/../bin" && pwd)/connect.sh"
  cd "$BATS_TEST_TMPDIR"
  mkdir fake home
  # Fake ssh: fails with 255 for the first $SSH_DOWN calls, then exits with $SSH_RC.
  cat >fake/ssh <<'SH'
#!/usr/bin/env bash
echo "$*" >>calls
[[ "$(wc -l <calls)" -le "${SSH_DOWN:-0}" ]] && { echo "${SSH_ERROR:-Connection timed out}" >&2; exit 255; }
exit "${SSH_RC:-0}"
SH
  chmod +x fake/ssh
  export PATH="$PWD/fake:$PATH" HOME="$PWD/home"
  export SSH_KEY=private-key KNOWN_HOSTS="host key" HOST=server.invalid CONNECT_PAUSE=0
}

calls() { wc -l <calls; }

@test "the server answers: key installed for its owner only, one attempt" {
  run "$BIN" integ
  [ "$status" -eq 0 ]
  [ "$(calls)" -eq 1 ]
  [ "$(stat -c '%a' home/.ssh/deploy_key)" = 600 ]
  [[ "$output" != *private-key* ]]
}

@test "a short cut is tried again until the server answers" {
  SSH_DOWN=3 run "$BIN" integ
  [ "$status" -eq 0 ]
  [ "$(calls)" -eq 4 ]
}

@test "an environment without any deployment still counts as an answer" {
  SSH_RC=1 run "$BIN" integ
  [ "$status" -eq 0 ]
}

@test "a server that never answers fails after the last attempt" {
  SSH_DOWN=99 run "$BIN" integ
  [ "$status" -eq 255 ]
  [ "$(calls)" -eq 6 ]
  [[ "$output" == *"nothing was sent"* ]]
}

@test "a failure tells whether only SSH is blocked" {
  SSH_DOWN=99 run "$BIN" integ
  [[ "$output" == *"cannot reach the server at all"* ]]
  printf '#!/bin/sh\nexit 0\n' >fake/timeout && chmod +x fake/timeout
  rm calls
  SSH_DOWN=99 run "$BIN" integ
  [ "$status" -eq 255 ]
  [[ "$output" == *"only SSH is blocked"* ]]
}

@test "a refused key is not tried again" {
  SSH_DOWN=99 SSH_ERROR="deploy@server: Permission denied (publickey)." run "$BIN" integ
  [ "$status" -eq 255 ]
  [ "$(calls)" -eq 1 ]
}
