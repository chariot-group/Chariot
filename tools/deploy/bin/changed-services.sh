#!/usr/bin/env bash
# Lists the services to build and deploy for a commit (issue #1661, step A4).
#
# usage: changed-services.sh <services.json> <env> <head-sha> [options]
#   services.json      .github/services.yml converted to JSON (yq -o=json)
#   env                integ | prod
#   head-sha           commit being deployed
# options:
#   --manifest <file>  output of `deploy.sh status <env>`: baseline of the services managed by tools/deploy
#   --baseline <sha>   baseline of the other services (e.g. the previous push); none = everything changed
#   --only <list>      comma-separated services to consider, the others are skipped
#   --force <list>     "all" or comma-separated services to deploy whatever changed
#   --summary <file>   append a Markdown table of every service and the reason of the decision
#
# Prints on stdout a JSON array with one object per service to deploy:
#   {service, image, context, compose, extra, managed, reason, baseline}
# Must run inside a git checkout holding both shas (fetch-depth: 0).

set -Eeuo pipefail

readonly RE_SERVICE='^[a-z][a-z0-9-]{0,31}$'
readonly RE_SHA='^[0-9a-f]{7,40}$'

die() {
  printf '[changed-services] ERROR: %s\n' "$*" >&2
  exit 64
}

[[ $# -ge 3 ]] || die "usage: changed-services.sh <services.json> <env> <head-sha> [--manifest f] [--baseline sha] [--force list] [--summary f]"
services_json="$1" env_name="$2" head="$3"
shift 3
manifest="" baseline="" only="" force="" summary=""
while [[ $# -gt 0 ]]; do
  case "$1" in
  --manifest) manifest="${2:-}" ;;
  --baseline) baseline="${2:-}" ;;
  --only) only="${2:-}" ;;
  --force) force="${2:-}" ;;
  --summary) summary="${2:-}" ;;
  *) die "unknown option: $1" ;;
  esac
  shift 2 || die "missing value for $1"
done

[[ -f "$services_json" ]] || die "services file not found: $services_json"
[[ "$env_name" == integ || "$env_name" == prod ]] || die "env must be integ or prod: $env_name"
[[ "$head" =~ $RE_SHA ]] || die "invalid head sha: $head"
git cat-file -e "$head^{commit}" 2>/dev/null || die "head commit not in this checkout: $head"
[[ -z "$manifest" || -f "$manifest" ]] || die "manifest not found: $manifest"
# An all-zero sha (first push of a branch) means no baseline.
[[ "$baseline" =~ ^0+$ ]] && baseline=""
[[ -z "$baseline" || "$baseline" =~ $RE_SHA ]] || die "invalid baseline sha: $baseline"

mapfile -t names < <(jq -r '.services | keys_unsorted[]' "$services_json")
[[ ${#names[@]} -gt 0 ]] || die "no service in $services_json"

forced() {
  [[ "$force" == all ]] && return 0
  [[ ",$force," == *",$1,"* ]]
}
selected() { [[ -z "$only" || ",$only," == *",$1,"* ]]; }
check_list() {
  local option="$1" list="$2" w
  local -a wanted
  IFS=',' read -r -a wanted <<<"$list"
  for w in "${wanted[@]}"; do
    jq -e --arg s "$w" '.services | has($s)' "$services_json" >/dev/null || die "unknown service in $option: $w"
  done
}
[[ -z "$force" || "$force" == all ]] || check_list --force "$force"
[[ -z "$only" ]] || check_list --only "$only"

deployed_sha() {
  [[ -n "$manifest" ]] || return 0
  grep -E "^$1=" "$manifest" | head -n 1 | cut -d= -f2 || true
}

# Prints the reason to deploy $service from $base, or nothing when it is unchanged.
reason_for() {
  local service="$1" base="$2"
  if forced "$service"; then echo "forced"; return; fi
  if [[ -z "$base" ]]; then echo "no baseline"; return; fi
  if ! git cat-file -e "$base^{commit}" 2>/dev/null; then echo "baseline $base not in history"; return; fi
  local -a specs=()
  mapfile -t globs < <(jq -r --arg s "$service" '.services[$s].paths[]' "$services_json")
  for g in "${globs[@]}"; do specs+=(":(glob)$g"); done
  [[ ${#specs[@]} -gt 0 ]] || die "service $service has no paths"
  if [[ -n "$(git diff --name-only "$base" "$head" -- "${specs[@]}")" ]]; then echo "changed"; fi
}

[[ -n "$summary" ]] && printf '| Service | Deploy | Managed by | Baseline | Reason |\n|---|---|---|---|---|\n' >>"$summary"

result="[]"
for service in "${names[@]}"; do
  [[ "$service" =~ $RE_SERVICE ]] || die "invalid service name: $service"
  if ! selected "$service"; then
    [[ -n "$summary" ]] && printf '| %s | no | - | - | not selected |\n' "$service" >>"$summary"
    continue
  fi
  managed="$(jq -r --arg s "$service" --arg e "$env_name" '(.services[$s].managed // []) | index($e) != null' "$services_json")"
  if [[ "$managed" == true ]]; then
    base="$(deployed_sha "$service")"
    by="tools/deploy"
  else
    base="$baseline"
    by="Watchtower"
  fi
  reason="$(reason_for "$service" "$base")"
  [[ -n "$summary" ]] && printf '| %s | %s | %s | %s | %s |\n' \
    "$service" "$([[ -n "$reason" ]] && echo yes || echo no)" "$by" "${base:0:7}" "${reason:-unchanged}" >>"$summary"
  [[ -n "$reason" ]] || continue
  result="$(jq -c --arg s "$service" --arg e "$env_name" --arg r "$reason" --arg b "$base" \
    --argjson m "$managed" --slurpfile cfg "$services_json" \
    '. + [($cfg[0].services[$s]) as $c | {
      service: $s,
      image: $c.image,
      context: $c.context,
      compose: ($c.compose | gsub("\\{env\\}"; $e)),
      extra: ($c.extra // []),
      managed: $m,
      reason: $r,
      baseline: $b
    }]' <<<"$result")"
done

echo "$result"
