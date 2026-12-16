# Déploiement serveur

Déploiement par SSH depuis la CI, avec releases par sha, manifestes d'environnement et rollback automatique. Ticket : #1661. Watchtower reste en place tant que l'étape A8 n'est pas faite.

## Décisions

| Sujet | Décision |
|---|---|
| Accès SSH | Port public, connexion par clé ed25519 uniquement, mots de passe et root désactivés, `AllowUsers hugo elvis deploy`, fail2ban. Pas de filtre par IP (accès depuis des lieux variables). |
| Sha déployé | Le serveur fait foi (`deploy.sh status`). GitHub Deployments sert de miroir pour l'historique et l'interface. |
| Validation en prod | Pas d'approbation manuelle dans la CI : le merge de la PR vaut validation. |
| Unité de rollback | Le manifeste d'environnement (la combinaison de tous les services qui a tourné ensemble), pas le service seul. |
| Données | Un rollback ramène le code, pas les données. La compatibilité des données entre versions est traitée dans un ticket séparé. |

## Principe

- **Release** : le compose d'un service (plus les fichiers livrés avec lui) pour un sha donné. L'image est tirée au tag `${CHARIOT_IMAGE_TAG}`, égal au sha.
- **Manifeste** : la liste `service=sha` de tous les services d'un environnement. Chaque déploiement réussi en crée un nouveau, numéroté.
- **Déploiement segmenté** : seuls les services dont le sha change sont redémarrés.
- **Rollback automatique** : si un service échoue au healthcheck (`docker compose up --wait`), tous les services touchés par le déploiement reviennent au manifeste précédent. Le manifeste courant ne change pas.
- **Rollback manuel** : `rollback <env> [n]` revient au manifeste précédent (ou au numéro `n`). Revenir sur un seul service (`rollback-service … --force`) reste possible, avec un avertissement : la combinaison obtenue n'a jamais été testée.
- **Verrou** : un seul déploiement à la fois par environnement (`flock`).
- **Rétention** : les 10 derniers manifestes et les releases qu'ils référencent (`DEPLOY_KEEP_MANIFESTS`).

## Arborescence serveur

```
/opt/chariot/
  bin/deploy          -> tools/deploy/bin/deploy.sh
  bin/deploy-gate     -> tools/deploy/bin/deploy-gate.sh
  <env>/              sandbox | integ | prod
    .lock
    shared/<service>.env                  secrets, hors release, jamais dans le dépôt
    services/<service>/releases/<sha>/compose.yml
    manifests/<n>
    current -> manifests/<n>
    history.log                           journal d'audit
```

## Commandes

| Commande | Effet |
|---|---|
| `deploy <env>` | Lit un bundle (tar) sur l'entrée standard et déploie les services qu'il contient. |
| `status <env>` | Affiche le manifeste courant. |
| `history <env>` | Liste les manifestes conservés, le courant marqué `*`. |
| `rollback <env> [n]` | Revient au manifeste précédent ou au manifeste `n`. |
| `rollback-service <env> <service> <sha> --force` | Ramène un seul service sur une release conservée. |
| `init <env>` | Crée l'arborescence d'un environnement. Réservé à un administrateur, refusé par la clé CI. |

Codes de sortie : `0` succès, `1` échec avec rollback réussi, `2` échec du rollback (intervention manuelle), `3` verrou non obtenu, `64` usage invalide.

Le bundle est construit par `tools/deploy/bin/build-bundle.sh` :

```bash
tools/deploy/bin/build-bundle.sh bundle.tar \
  gateway=0a1b2c3:services/gateway/compose.integ.yml \
  sso=0a1b2c3:services/sso/compose.integ.yml,keycloak,keycloak-config.sh
ssh deploy@<host> deploy integ < bundle.tar
```

## Détection des services à déployer (CI)

`.github/services.yml` décrit chaque service : image, contexte de build, compose, fichiers livrés avec lui, chemins qui le déclenchent et environnements gérés par ce déploiement (`managed`).

Le job `changes` de `ci.yml` (push sur `integ` ou `main`, `workflow_dispatch`) lance `tools/deploy/bin/changed-services.sh`. Un service est déployé quand un fichier sous ses `paths` a changé depuis sa référence :
- service géré par `tools/deploy` : le sha du manifeste déployé, lu sur le serveur avec `status` (le serveur fait foi) ;
- service encore sous Watchtower : le push précédent (`github.event.before`).

Sans référence connue (premier déploiement, sha absent de l'historique), le service est déployé. La sortie `matrix` du job liste les services retenus et le résumé du run affiche la décision pour chacun.

Ensuite, dans le même workflow :
- `build` : une matrice qui construit et pousse l'image de chaque service retenu, aux tags `<sha>` et `latest` (ce dernier sert encore aux services sous Watchtower). Les arguments de build propres à chaque service (URL publiques de web et admin, etc.) sont dans l'étape « Build arguments ».
- `deploy` : si au moins un service retenu est géré par `tools/deploy`, un seul bundle regroupe ces services et part en une fois (`ssh deploy@<host> deploy <env>`). Un seul manifeste donc : si l'un échoue, tous les services du run reviennent en arrière. Le job tourne dans l'environnement GitHub `integration` ou `production`, qui garde l'historique des déploiements. Un verrou de concurrence par environnement met les runs en file d'attente. Si un build échoue, rien n'est déployé par SSH.

Lancement manuel (`workflow_dispatch`) :

| Champ | Effet |
|---|---|
| `environment` | `integration` (depuis n'importe quelle branche) ou `production` (refusé hors de `main`) |
| `services` | services à considérer, séparés par des virgules ; vide = tous |
| `force` | déploie les services considérés même s'ils n'ont pas changé |

Secrets du dépôt utilisés :

| Secret | Contenu |
|---|---|
| `DEPLOY_SSH_KEY` | clé privée `chariot-cd` |
| `DEPLOY_KNOWN_HOSTS` | empreinte du VPS (`ssh-keyscan -t ed25519 <ip>`) |
| `INTEG_DEPLOY_HOST` | IP du VPS qui héberge l'integ |
| `PROD_DEPLOY_HOST` | IP du VPS qui héberge la prod (aujourd'hui le même que l'integ) |

L'integ et la prod tournent sur le même VPS, chacune dans son dossier (`/opt/chariot/integ`, `/opt/chariot/prod`) avec son propre verrou et ses propres manifestes.

## Rollback depuis GitHub Actions

Workflow **Deploy - Rollback** (`.github/workflows/deploy-rollback.yml`), lancé à la main depuis l'onglet Actions :

| `action` | Effet |
|---|---|
| `history` (par défaut) | affiche les manifestes conservés, sans rien changer |
| `rollback` | revient au manifeste `manifest`, ou à celui d'avant le courant si le champ est vide |
| `rollback-service` | ramène `service` sur la release `sha` (doit être conservée sur le serveur), avec l'avertissement « jamais testé ensemble » |

Il partage le verrou de concurrence du job `deploy` : un rollback n'interrompt jamais un déploiement. Le résumé du run affiche le résultat et l'historique après l'opération. L'historique des environnements GitHub n'est pas réécrit : le serveur fait foi.

Le workflow doit être présent sur la branche par défaut pour apparaître dans l'onglet Actions.

## Clé CI

La clé CI s'appelle `chariot-cd` (fichier `~/.ssh/chariot-cd` côté poste, commentaire `chariot-cd`) ; le compte serveur qui l'accepte est `deploy`.

L'utilisateur `deploy` (membre du groupe `docker`, shell `/bin/bash` requis pour la commande forcée) n'accepte la clé CI que pour le script de déploiement :

```
restrict,command="/opt/chariot/bin/deploy-gate" ssh-ed25519 AAAA... chariot-cd
```

`deploy-gate` n'exécute que les commandes listées ci-dessus, sans shell : tout autre caractère que `a-z 0-9 - espace` est refusé.

## Installation sur un serveur

```bash
sudo useradd --system --create-home --shell /bin/bash --groups docker deploy
# Scripts owned by root: the deploy user can run them, not change them.
sudo install -d -m 755 /opt/chariot/bin
sudo install -m 755 tools/deploy/bin/deploy.sh /opt/chariot/bin/deploy
sudo install -m 755 tools/deploy/bin/deploy-gate.sh /opt/chariot/bin/deploy-gate
# One directory per environment, owned by deploy.
sudo /opt/chariot/bin/deploy init sandbox && sudo chown -R deploy:deploy /opt/chariot/sandbox
```

Puis ajouter la clé CI dans `~deploy/.ssh/authorized_keys` avec la ligne ci-dessus.

## Tester sans toucher integ ni prod

1. **Tests unitaires** (Docker simulé) : `tools/deploy/tests/run.sh` lance shellcheck et bats dans un conteneur Linux. La CI les lance sur chaque PR (job `ci-deploy-tools`).
2. **Environnement `sandbox`** sur le serveur d'integ : dossier, projet compose et conteneur propres (`chariot-sandbox-web`), sans Traefik, port local `127.0.0.1:18080`, `watchtower.enable=false`. Le service factice affiche le sha déployé.

```bash
# déploiement sain
tools/deploy/bin/build-bundle.sh ok.tar sandbox=1111111:tools/deploy/sandbox/compose.yml
ssh deploy@<host> deploy sandbox < ok.tar
ssh hugo@<host> curl -s 127.0.0.1:18080        # release=1111111

# déploiement cassé : rollback automatique attendu, code de sortie 1
mkdir -p /tmp/broken && cp tools/deploy/sandbox/compose.broken.yml /tmp/broken/compose.yml
tools/deploy/bin/build-bundle.sh ko.tar sandbox=2222222:/tmp/broken/compose.yml
ssh deploy@<host> deploy sandbox < ko.tar
ssh deploy@<host> status sandbox               # toujours sandbox=1111111
```

Le `curl` passe par un compte humain : la clé CI n'accepte que `deploy-gate`.

## Migrer un service vers ce déploiement

Le compose du service (dans l'environnement visé) :
- tire l'image au tag `${CHARIOT_IMAGE_TAG:?…}` : le script le fixe au sha, et un lancement manuel sans ce tag échoue au lieu de prendre `:latest` ;
- porte `com.centurylinklabs.watchtower.enable=false` ;
- a un `healthcheck`, sans quoi `--wait` ne vérifie que le démarrage du conteneur.

Côté serveur, une seule fois par service : copier son `.env` actuel vers `/opt/chariot/<env>/shared/<service>.env` (propriétaire `deploy`, mode `600`), puis le déployer avec un bundle. Le nom de projet compose (`name:`) et le `container_name` ne changent pas : le conteneur existant est remplacé.

Attention au premier déploiement d'un service : il n'y a pas de release précédente, donc un échec arrête le service au lieu de le remettre en place.

| Service | integ | prod |
|---|---|---|
| admin | ✅ (A3) | Watchtower |
| autres | Watchtower | Watchtower |
