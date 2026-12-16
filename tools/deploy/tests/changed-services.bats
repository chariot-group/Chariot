#!/usr/bin/env bats
# tools/deploy/bin/changed-services.sh (issue #1661, step A4)

setup() {
  BIN="$(cd "$BATS_TEST_DIRNAME/../bin" && pwd)/changed-services.sh"
  cd "$BATS_TEST_TMPDIR"
  git init -q repo && cd repo
  git config user.email ci@example.invalid
  git config user.name ci
  mkdir -p services/admin services/gateway docs
  echo 1 >services/admin/a && echo 1 >services/gateway/g && echo 1 >docs/d
  git add . && git commit -qm base
  BASE="$(git rev-parse HEAD)"

  cat >services.json <<'JSON'
{"services": {
  "admin":   {"image": "chariot-admin", "context": "services/admin/client",
              "compose": "services/admin/compose.{env}.yml", "extra": [],
              "paths": ["services/admin/**"], "managed": ["integ"]},
  "gateway": {"image": "chariot-gateway", "context": "services/gateway/api",
              "compose": "services/gateway/compose.{env}.yml", "extra": ["postgres"],
              "paths": ["services/gateway/**"], "managed": []}
}}
JSON
  echo "manifest=1" >manifest
  echo "admin=$BASE" >>manifest
}

commit_change() {
  echo "$RANDOM" >>"$1"
  git add "$1" && git commit -qm "change $1"
  git rev-parse HEAD
}

services_of() { jq -r '[.[].service] | join(",")' <<<"$1"; }

# --- nominal --------------------------------------------------------------

@test "only the service whose paths changed since its baseline is listed" {
  head="$(commit_change services/admin/a)"
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE"
  [ "$status" -eq 0 ]
  [ "$(services_of "$output")" = "admin" ]
  [ "$(jq -r '.[0].compose' <<<"$output")" = "services/admin/compose.integ.yml" ]
  [ "$(jq -r '.[0].managed' <<<"$output")" = "true" ]
  [ "$(jq -r '.[0].reason' <<<"$output")" = "changed" ]
}

@test "a managed service compares with the deployed sha, not with the previous push" {
  mid="$(commit_change services/admin/a)"
  head="$(commit_change docs/d)"
  # Previous push = mid (admin unchanged since), deployed admin = BASE (admin changed since).
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$mid"
  [ "$(services_of "$output")" = "admin" ]
}

@test "a change outside every service path deploys nothing" {
  head="$(commit_change docs/d)"
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE"
  [ "$status" -eq 0 ]
  [ "$output" = "[]" ]
}

@test "the summary lists every service with its decision" {
  head="$(commit_change services/gateway/g)"
  run "$BIN" services.json prod "$head" --baseline "$BASE" --summary summary.md
  [ "$(services_of "$output")" = "gateway" ]
  grep -q '| admin | no | Watchtower |' summary.md
  grep -q '| gateway | yes | Watchtower |' summary.md
  [ "$(jq -r '.[0].extra[0]' <<<"$output")" = "postgres" ]
}

# --- edges ----------------------------------------------------------------

@test "a managed service never deployed, or deployed from an unknown sha, is listed" {
  head="$(commit_change docs/d)"
  : >empty
  run "$BIN" services.json integ "$head" --manifest empty --baseline "$BASE"
  [ "$(jq -r '.[0].reason' <<<"$output")" = "no baseline" ]
  printf 'admin=%s\n' 1234567890abcdef1234567890abcdef12345678 >manifest
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE"
  [[ "$(jq -r '.[0].reason' <<<"$output")" == "baseline 1234567890abcdef1234567890abcdef12345678 not in history" ]]
}

@test "an all-zero baseline (first push of a branch) deploys every Watchtower service" {
  head="$(commit_change docs/d)"
  run "$BIN" services.json integ "$head" --manifest manifest --baseline 0000000000000000000000000000000000000000
  [ "$(services_of "$output")" = "gateway" ]
}

@test "--force deploys unchanged services, by name or all" {
  head="$(commit_change docs/d)"
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE" --force gateway
  [ "$(services_of "$output")" = "gateway" ]
  [ "$(jq -r '.[0].reason' <<<"$output")" = "forced" ]
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE" --force all
  [ "$(services_of "$output")" = "admin,gateway" ]
}

@test "--only restricts the services considered, and combines with --force" {
  head="$(commit_change services/admin/a)"
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE" --only gateway
  [ "$output" = "[]" ]
  run "$BIN" services.json integ "$head" --manifest manifest --baseline "$BASE" --only gateway --force all --summary summary.md
  [ "$(services_of "$output")" = "gateway" ]
  grep -q '| admin | no | - | - | not selected |' summary.md
  run "$BIN" services.json integ "$head" --only unknown
  [ "$status" -eq 64 ]
}

# --- errors ---------------------------------------------------------------

@test "invalid arguments are refused" {
  head="$(git rev-parse HEAD)"
  run "$BIN" services.json staging "$head"
  [ "$status" -eq 64 ]
  run "$BIN" services.json integ not-a-sha
  [ "$status" -eq 64 ]
  run "$BIN" services.json integ "$head" --force unknown
  [ "$status" -eq 64 ]
  run "$BIN" services.json integ "$head" --manifest missing-file
  [ "$status" -eq 64 ]
  run "$BIN" services.json integ 1234567890abcdef1234567890abcdef12345678
  [ "$status" -eq 64 ]
}
