#!/usr/bin/env bash
# Tells a Discord channel how a deployment went (issue #1661, step A12).
#
# usage: notify-discord.sh        (called by the `notify` job of ci.yml)
# environment:
#   DISCORD_DEPLOY_WEBHOOK  webhook of the channel; empty: nothing is sent
#   ENV                     integ | prod
#   MATRIX                  output of changed-services.sh (may be empty if this step failed)
#   SHA, ACTOR, RUN_URL
#   COMMIT_MESSAGE          full message of the deployed commit, its title is shown on a success
#   CHANGES_RESULT, BUILD_RESULT, DEPLOY_RESULT   success | failure | cancelled | skipped
#   STATUS_RC               same as DEPLOY_RC, for the first reading of the server
#   DEPLOY_RC               exit code of deploy.sh, "unreachable" if the server did not answer, empty if the
#                           run stopped before
#
# Always exits 0 once started: Discord being down must not make a deployment look failed.

set -Eeuo pipefail

warn() { echo "::warning::Discord notification not sent: $*"; }

case "${ENV:-}" in
  integ) where=integ success_color=3447003 ;;
  prod) where=prod success_color=5763719 ;;
  *) where="environnement inconnu" success_color=3447003 ;;
esac

readonly YELLOW=16705372 RED=15548997
title="" color="" detail="" commit=""
nothing_deployed() { title="Échec en ${where}, rien n'a été déployé" color=$YELLOW detail="$1"; }

# Title of the commit. GitHub merge commits carry the title of the pull request in their body.
commit_title() {
  local first rest
  first="$(head -n1 <<<"${COMMIT_MESSAGE:-}")"
  if [[ "$first" == "Merge pull request "* ]]; then
    rest="$(tail -n +2 <<<"$COMMIT_MESSAGE" | grep -m1 . || true)"
    first="${rest:-$first}"
  fi
  printf '%s' "$first"
}

results=" ${CHANGES_RESULT:-} ${BUILD_RESULT:-} ${DEPLOY_RESULT:-} "
if [[ "$results" == *" cancelled "* ]]; then
  echo "run cancelled, nothing to announce"
  exit 0
elif [[ "${STATUS_RC:-}" == unreachable || "${DEPLOY_RC:-}" == unreachable ]]; then
  nothing_deployed "Le serveur est injoignable depuis les machines de GitHub. Relancer le run."
elif [[ "${CHANGES_RESULT:-}" != success ]]; then
  nothing_deployed "La recherche des services à déployer a échoué."
elif [[ "${BUILD_RESULT:-}" != success ]]; then
  nothing_deployed "La construction d'une image a échoué."
elif [[ "${DEPLOY_RESULT:-}" == success ]]; then
  title="Déployé en ${where}" color=$success_color commit="$(commit_title)"
else
  case "${DEPLOY_RC:-}" in
    "")
      title="Échec en ${where}, à vérifier dans le run" color=$YELLOW
      detail="Le run s'est arrêté sans donner le résultat du serveur."
      ;;
    1)
      title="Échec en ${where}, version précédente conservée" color=$YELLOW
      detail="La nouvelle version n'est pas en ligne."
      ;;
    2)
      title="${where^} à réparer à la main" color=$RED
      detail="Le déploiement a échoué, le retour en arrière aussi. Des services sont peut-être arrêtés."
      ;;
    3) nothing_deployed "Un autre déploiement était en cours." ;;
    255)
      title="${where^} à vérifier sur le serveur" color=$RED
      detail="Connexion perdue pendant le déploiement : on ne sait pas si le déploiement est allé au bout."
      ;;
    *)
      title="Échec en ${where}, à vérifier dans le run" color=$YELLOW
      detail="Erreur inattendue (code ${DEPLOY_RC})."
      ;;
  esac
fi

if [[ -z "${DISCORD_DEPLOY_WEBHOOK:-}" ]]; then
  warn "the DISCORD_DEPLOY_WEBHOOK secret is not set"
  exit 0
fi

# Some versions of jq accept an empty input, hence the default before the check.
matrix="${MATRIX:-null}"
jq -e 'type == "array"' >/dev/null 2>&1 <<<"$matrix" || matrix='[]'

# Success: services, commit title, then the details. Failure: what happened, then the details with the services.
payload="$(jq -n --argjson matrix "$matrix" --argjson color "$color" --arg title "$title" --arg detail "$detail" \
  --arg commit "$commit" --arg sha "${SHA:0:7}" --arg actor "${ACTOR:-}" --arg url "${RUN_URL:-}" '
  def join_filled(sep): map(select(. != "")) | join(sep);
  ($matrix | map(.service) | join(", ")) as $services
  | ($detail == "") as $ok
  | {
      allowed_mentions: {parse: []},
      embeds: [{
        title: $title, url: $url, color: $color,
        description: ([
          (if $ok then $services else $detail end),
          ([
            $commit[0:150],
            ([(if $ok then "" else $services end), $sha, $actor, "[voir le run](\($url))"] | join_filled(" · "))
          ] | join_filled("\n"))
        ] | join_filled("\n\n"))
      }]
    }')" || { warn "invalid payload"; exit 0; }

# The webhook is a secret: it goes through stdin, not through the arguments of the process.
if printf 'url = "%s"\n' "$DISCORD_DEPLOY_WEBHOOK" | curl -K - -sS -f -o /dev/null --max-time 10 --retry 2 \
  -H 'Content-Type: application/json' --data-binary "$payload" 2>/dev/null; then
  echo "sent: $title"
else
  warn "Discord did not accept the message (curl exit $?)"
fi
