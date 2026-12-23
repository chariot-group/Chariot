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
              "paths": ["services/admin/**"]},
  "gateway": {"image": "chariot-gateway", "context": "services/gateway/api",
              "dockerfile": "Dockerfile",
              "compose": "services/gateway/compose.{env}.yml", "extra": ["postgres"],
              "paths": ["services/gateway/**"]}
}}
JSON
  echo "manifest=1" >manifest
  echo "admin=$BASE" >>manifest
  echo "gateway=$BASE" >>manifest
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
  run "$BIN" services.json integ "$head" --manifest manifest
  [ "$status" -eq 0 ]
  [ "$(services_of "$output")" = "admin" ]
  [ "$(jq -r '.[0].compose' <<<"$output")" = "services/admin/compose.integ.yml" ]
  [ "$(jq -r '.[0].dockerfile' <<<"$output")" = "Dockerfile.prod" ]
  [ "$(jq -r '.[0].reason' <<<"$output")" = "changed" ]
}

@test "each service compares with its own deployed sha" {
  mid="$(commit_change services/admin/a)"
  head="$(commit_change services/gateway/g)"
  # admin already runs mid, gateway still runs BASE.
  printf 'manifest=2\nadmin=%s\ngateway=%s\n' "$mid" "$BASE" >manifest
  run "$BIN" services.json integ "$head" --manifest manifest
  [ "$(services_of "$output")" = "gateway" ]
}

@test "a change outside every service path deploys nothing" {
  head="$(commit_change docs/d)"
  run "$BIN" services.json integ "$head" --manifest manifest
  [ "$status" -eq 0 ]
  [ "$output" = "[]" ]
}

@test "the summary lists every service with its decision" {
  head="$(commit_change services/gateway/g)"
  run "$BIN" services.json prod "$head" --manifest manifest --summary summary.md
  [ "$(services_of "$output")" = "gateway" ]
  grep -q "| admin | no | ${BASE:0:7} | unchanged |" summary.md
  grep -q "| gateway | yes | ${BASE:0:7} | changed |" summary.md
  [ "$(jq -r '.[0].extra[0]' <<<"$output")" = "postgres" ]
}

# --- edges ----------------------------------------------------------------

@test "a service never deployed, or deployed from an unknown sha, is listed" {
  head="$(commit_change docs/d)"
  : >empty
  run "$BIN" services.json integ "$head" --manifest empty
  [ "$(services_of "$output")" = "admin,gateway" ]
  [ "$(jq -r '.[0].reason' <<<"$output")" = "no baseline" ]
  printf 'admin=%s\ngateway=%s\n' 1234567890abcdef1234567890abcdef12345678 "$BASE" >manifest
  run "$BIN" services.json integ "$head" --manifest manifest
  [ "$(services_of "$output")" = "admin" ]
  [[ "$(jq -r '.[0].reason' <<<"$output")" == "baseline 1234567890abcdef1234567890abcdef12345678 not in history" ]]
}

@test "--force deploys unchanged services, by name or all" {
  head="$(commit_change docs/d)"
  run "$BIN" services.json integ "$head" --manifest manifest --force gateway
  [ "$(services_of "$output")" = "gateway" ]
  [ "$(jq -r '.[0].reason' <<<"$output")" = "forced" ]
  run "$BIN" services.json integ "$head" --manifest manifest --force all
  [ "$(services_of "$output")" = "admin,gateway" ]
}

@test "--only restricts the services considered, and combines with --force" {
  head="$(commit_change services/admin/a)"
  run "$BIN" services.json integ "$head" --manifest manifest --only gateway
  [ "$output" = "[]" ]
  run "$BIN" services.json integ "$head" --manifest manifest --only gateway --force all --summary summary.md
  [ "$(services_of "$output")" = "gateway" ]
  grep -q '| admin | no | - | not selected |' summary.md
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

@test "a service can be built from another Dockerfile" {
  head="$(commit_change services/gateway/g)"
  run "$BIN" services.json prod "$head" --manifest manifest
  [ "$status" -eq 0 ]
  [ "$(jq -r '.[0].dockerfile' <<<"$output")" = "Dockerfile" ]
}
