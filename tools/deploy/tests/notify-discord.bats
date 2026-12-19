#!/usr/bin/env bats
# tools/deploy/bin/notify-discord.sh (issue #1661, step A12)

bats_require_minimum_version 1.5.0

setup() {
  BIN="$(cd "$BATS_TEST_DIRNAME/../bin" && pwd)/notify-discord.sh"
  cd "$BATS_TEST_TMPDIR"
  mkdir fake
  # Fake curl: keeps the body and the config read on stdin, fails when CURL_RC is set.
  cat >fake/curl <<'SH'
#!/usr/bin/env bash
printf '%s\n' "$@" >args
cat >config
while [[ $# -gt 0 ]]; do [[ "$1" == --data-binary ]] && printf '%s' "$2" >body; shift; done
exit "${CURL_RC:-0}"
SH
  chmod +x fake/curl
  export PATH="$PWD/fake:$PATH"
  export DISCORD_DEPLOY_WEBHOOK=https://discord.invalid/secret-hook
  export ENV=integ SHA=a0d868d01ffc35a23f2c ACTOR=someone RUN_URL=https://example.invalid/run/1
  export COMMIT_MESSAGE=$'Fix the session invitation\n\nDetails.'
  export MATRIX='[{"service":"gateway"}]'
  export CHANGES_RESULT=success BUILD_RESULT=success DEPLOY_RESULT=success DEPLOY_RC=0
}

embed() { jq -r ".embeds[0].$1" body; }

# --- nominal --------------------------------------------------------------

@test "a success gives the environment, the service, the commit and the run" {
  run "$BIN"
  [ "$status" -eq 0 ]
  [ "$(embed title)" = "Déployé en integ" ]
  [ "$(embed description)" = "$(printf 'gateway\n\nFix the session invitation\na0d868d · someone · [voir le run](https://example.invalid/run/1)')" ]
  [ "$(embed url)" = "https://example.invalid/run/1" ]
  [ "$(jq -c .allowed_mentions body)" = '{"parse":[]}' ]
}

@test "several services make one message, with another color in production" {
  integ_color="$("$BIN" >/dev/null && embed color)"
  ENV=prod MATRIX='[{"service":"web"},{"service":"admin"}]' run "$BIN"
  [ "$status" -eq 0 ]
  [ "$(embed title)" = "Déployé en prod" ]
  [[ "$(embed description)" == "web, admin"* ]]
  [ "$(embed color)" != "$integ_color" ]
}

@test "a merge commit is shown with the title of its pull request" {
  COMMIT_MESSAGE=$'Merge pull request #12 from org/branch\n\nAdd "quotes" & `code`' run "$BIN"
  [ "$status" -eq 0 ]
  [[ "$(embed description)" == *'Add "quotes" & `code`'* ]]
  [[ "$(embed description)" != *"Merge pull request"* ]]
}

# --- failed deployments ---------------------------------------------------

@test "a rolled back deployment says that the previous version is kept" {
  ENV=prod DEPLOY_RESULT=failure DEPLOY_RC=1 run "$BIN"
  [ "$status" -eq 0 ]
  [ "$(embed title)" = "Échec en prod, version précédente conservée" ]
  [[ "$(embed description)" == *"gateway · a0d868d"* ]]
  [[ "$(embed description)" != *"Fix the session"* ]]
}

@test "a failed rollback and a lost connection are in red" {
  ENV=prod DEPLOY_RESULT=failure DEPLOY_RC=2 run "$BIN"
  [ "$(embed title)" = "Prod à réparer à la main" ]
  [ "$(embed color)" -eq 15548997 ]
  DEPLOY_RESULT=failure DEPLOY_RC=255 run "$BIN"
  [ "$(embed title)" = "Integ à vérifier sur le serveur" ]
  [ "$(embed color)" -eq 15548997 ]
}

@test "an unreachable server is not shown as a lost connection" {
  DEPLOY_RESULT=failure DEPLOY_RC=unreachable run "$BIN"
  [ "$status" -eq 0 ]
  [ "$(embed title)" = "Échec en integ, rien n'a été déployé" ]
  [[ "$(embed description)" == *"injoignable"* ]]
  STATUS_RC=unreachable CHANGES_RESULT=skipped BUILD_RESULT=skipped DEPLOY_RESULT=skipped DEPLOY_RC='' run "$BIN"
  [[ "$(embed description)" == *"injoignable"* ]]
}

@test "without the result of the server, the message does not claim that nothing was deployed" {
  DEPLOY_RESULT=failure DEPLOY_RC='' run "$BIN"
  [ "$(embed title)" = "Échec en integ, à vérifier dans le run" ]
}

@test "a failed build says that nothing was deployed" {
  BUILD_RESULT=failure DEPLOY_RESULT=skipped DEPLOY_RC='' run "$BIN"
  [ "$status" -eq 0 ]
  [ "$(embed title)" = "Échec en integ, rien n'a été déployé" ]
  [[ "$(embed description)" == *"image"* ]]
}

@test "a failure before the list of services is known is still announced" {
  CHANGES_RESULT=failure BUILD_RESULT=skipped DEPLOY_RESULT=skipped DEPLOY_RC='' MATRIX='' run "$BIN"
  [ "$status" -eq 0 ]
  [ "$(embed title)" = "Échec en integ, rien n'a été déployé" ]
  [[ "$(embed description)" == *$'\n\na0d868d · someone'* ]]
}

@test "a cancelled run announces nothing" {
  DEPLOY_RESULT=cancelled DEPLOY_RC='' run "$BIN"
  [ "$status" -eq 0 ]
  [ ! -e body ]
}

# --- Discord problems -----------------------------------------------------

@test "Discord being down only gives a warning, without showing the webhook" {
  CURL_RC=22 run "$BIN"
  [ "$status" -eq 0 ]
  [[ "$output" == *"::warning::"* ]]
  [[ "$output" != *secret-hook* ]]
  run ! grep -q secret-hook args
}

@test "a missing secret only gives a warning" {
  DISCORD_DEPLOY_WEBHOOK='' run "$BIN"
  [ "$status" -eq 0 ]
  [[ "$output" == *"DISCORD_DEPLOY_WEBHOOK"* ]]
  [ ! -e body ]
}
