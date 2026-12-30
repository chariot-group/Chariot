# Déploiement serveur

Déploiement par SSH depuis la CI, avec releases par sha, manifestes d'environnement et rollback automatique. Ticket : #1661.

## Décisions

| Sujet | Décision |
|---|---|
| Accès SSH | Port public, connexion par clé ed25519 uniquement, mots de passe et root désactivés, `AllowUsers hugo elvis deploy`, fail2ban. Pas de filtre par IP (accès depuis des lieux variables). |
| Sha déployé | Le serveur fait foi (`deploy.sh status`). GitHub Deployments sert de miroir pour l'historique et l'interface. |
| Validation en prod | Pas d'approbation manuelle dans la CI : le merge de la PR vaut validation. |
| Images integ et prod | Rebuild par environnement, même méthode pour les 8 services. Pas de promotion de l'image d'integ (A7 du ticket abandonnée). |
| Unité de rollback | Le manifeste d'environnement (la combinaison de tous les services qui a tourné ensemble), pas le service seul. |
| Données | Un rollback ramène le code, pas les données. La compatibilité des données entre versions est traitée dans un ticket séparé. Exception : la base de Keycloak, voir « Mettre à jour Keycloak ». |

## Principe

- **Release** : le compose d'un service (plus les fichiers livrés avec lui) pour un sha donné. L'image est tirée au tag `${CHARIOT_IMAGE_TAG}`, égal au sha.
- **Manifeste** : la liste `service=sha` de tous les services d'un environnement. Chaque déploiement réussi en crée un nouveau, numéroté.
- **Déploiement segmenté** : seuls les services dont le sha change, ou dont le déploiement est forcé, sont redémarrés.
- **Contrôle préalable** : un compose invalide, ou une variable absente de `shared/<service>.env`, fait refuser tout le déploiement avant de toucher au moindre service.
- **Rollback automatique** : si un service échoue au healthcheck (`docker compose up --wait`), tous les services touchés par le déploiement reviennent au manifeste précédent. Le manifeste courant ne change pas.
- **Rollback manuel** : `rollback <env> [n]` revient au manifeste que le courant a remplacé (ou au numéro `n`). Après un retour de 2 à 1 puis un déploiement 3, c'est donc 1, pas la version 2 abandonnée. Un manifeste écrit avant que cette information soit enregistrée revient au numéro juste en dessous. Revenir sur un seul service (`rollback-service … --force`) reste possible, avec un avertissement : la combinaison obtenue n'a jamais été testée.
- **Verrou** : un seul déploiement à la fois par environnement (`flock`).
- **Rétention** : les 10 derniers manifestes (`DEPLOY_KEEP_MANIFESTS`), celui que le courant a remplacé, et les releases et images qu'ils référencent. Après chaque déploiement réussi, les autres images au tag sha des services de l'environnement sont supprimées. Les images `latest`, tierces ou utilisées par un conteneur ne sont pas touchées.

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
    migration.log                         sortie de docker de la dernière migration de base
    backups/<service>/<date>_<version>.dump   base sauvegardée avant un changement de version
```

## Commandes

| Commande | Effet |
|---|---|
| `deploy <env>` | Lit un bundle (tar) sur l'entrée standard et déploie les services qu'il contient. |
| `status <env>` | Affiche le manifeste courant. |
| `history <env>` | Liste les manifestes conservés, le courant marqué `*`. |
| `rollback <env> [n]` | Revient au manifeste que le courant a remplacé, ou au manifeste `n`. |
| `rollback <env> <n> --restore-database` | Idem en restaurant une base plus ancienne. Perd ce qui a été écrit depuis. Réservé à un administrateur, refusé par la clé CI. |
| `rollback-service <env> <service> <sha> --force` | Ramène un seul service sur une release conservée. |
| `init <env>` | Crée l'arborescence d'un environnement. Réservé à un administrateur, refusé par la clé CI. |

Codes de sortie : `0` succès, `1` échec avec rollback réussi ou déploiement refusé avant tout changement, `2` échec du rollback (intervention manuelle), `3` verrou non obtenu, `64` usage invalide.

Le bundle est construit par `tools/deploy/bin/build-bundle.sh` :

```bash
tools/deploy/bin/build-bundle.sh bundle.tar \
  gateway=0a1b2c3:services/gateway/compose.integ.yml \
  sso=0a1b2c3:services/sso/compose.integ.yml,compose.maintenance.yml,deploy.conf
ssh deploy@<host> deploy integ < bundle.tar
```

## Détection des services à déployer (CI)

`.github/services.yml` décrit chaque service : image, contexte de build, compose, fichiers livrés avec lui et chemins qui le déclenchent.

Le job `changes` de `ci.yml` (push sur `integ` ou `main`, `workflow_dispatch`) lance `tools/deploy/bin/changed-services.sh`. Un service est déployé quand un fichier sous ses `paths` a changé depuis le sha déployé, lu sur le serveur avec `status` (le serveur fait foi).

Sans référence connue (premier déploiement, sha absent de l'historique), le service est déployé. La sortie `matrix` du job liste les services retenus et le résumé du run affiche la décision pour chacun.

Ensuite, dans le même workflow :
- `build` : une matrice qui construit et pousse l'image de chaque service retenu, au tag `<sha>`. Les arguments de build propres à chaque service (URL publiques de web et admin, etc.) sont dans l'étape « Build arguments ».
- `deploy` : un seul bundle regroupe ces services et part en une fois (`ssh deploy@<host> deploy <env>`). Un seul manifeste donc : si l'un échoue, tous les services du run reviennent en arrière. Le job tourne dans l'environnement GitHub `integration` ou `production`, qui garde l'historique des déploiements. Un verrou de concurrence par environnement met les runs en file d'attente. Si un build échoue, rien n'est déployé par SSH. Avant d'envoyer quoi que ce soit, la CI vérifie qu'elle joint le serveur. Environ une machine GitHub sur cinq n'y arrive pas, quel que soit le port : ses paquets n'atteignent jamais le VPS (constaté en décembre 2026, filtrage probable en amont). Une autre machine prend alors le relais, jusqu'à trois (`server-command.yml`, aussi utilisé par le rollback). Si aucune n'y arrive, rien n'a été déployé et il suffit de relancer le run. Un déploiement déjà envoyé n'est jamais renvoyé.
- `notify` : un message Discord par déploiement, réussi ou échoué, avec l'environnement, les services, le titre du commit (en cas de succès), le sha, l'auteur et le lien vers le run. Couleurs : bleu pour l'integ, vert pour la prod, jaune pour un échec, rouge quand il faut intervenir sur le serveur. Un échec précise si la version précédente tourne toujours. Aucun message si aucun service n'a changé, si le run est annulé, ou pour un rollback manuel. Discord en panne ou secret absent : simple avertissement, le déploiement n'est pas marqué en échec.

### Passer de l'integ à la prod

Merger `integ` dans `main` par une PR. Le push sur `main` suit le même chemin que l'integ : détection par rapport à ce qui tourne en prod, build des services modifiés avec les valeurs de prod, puis déploiement.

Les images sont reconstruites au lieu de reprendre celles de l'integ :
- web et admin figent leurs URL publiques (`NEXT_PUBLIC_*`) au build, donc une image d'integ ne peut pas servir en prod. Rebuilder partout garde une seule méthode ;
- un build prend environ 2 minutes, services en parallèle ;
- le rollback réutilise les images de prod déjà publiées, sans rebuild.

Limite acceptée : le code et les dépendances npm (`npm ci`) sont identiques, mais l'image de base (`node:26-alpine`) et les paquets Alpine peuvent avoir changé entre les deux builds. Le healthcheck et le rollback automatique couvrent une image qui ne démarre pas.

Lancement manuel (`workflow_dispatch`) :

| Champ | Effet |
|---|---|
| `environment` | `integration` (depuis n'importe quelle branche) ou `production` (refusé hors de `main`) |
| `services` | services à considérer, séparés par des virgules ; vide = tous |
| `force` | déploie les services considérés même s'ils n'ont pas changé, par exemple pour prendre en compte un `.env` modifié |

Après avoir modifié `shared/<service>.env` sur le serveur, lancer ce workflow avec `services: <service>` et `force`. Le service est recréé si ses variables ont changé, même au même commit. **Le serveur ne garde pas l'ancien `.env`** : si le service ne démarre plus, il n'y a pas de retour automatique (code de sortie `2`), il faut corriger le fichier puis relancer.

Secrets du dépôt utilisés :

| Secret | Contenu |
|---|---|
| `DEPLOY_SSH_KEY` | clé privée `chariot-cd` |
| `DEPLOY_KNOWN_HOSTS` | empreinte du VPS (`ssh-keyscan -t ed25519 <ip>`) |
| `INTEG_DEPLOY_HOST` | IP du VPS qui héberge l'integ |
| `PROD_DEPLOY_HOST` | IP du VPS qui héberge la prod (aujourd'hui le même que l'integ) |
| `DISCORD_DEPLOY_WEBHOOK` | webhook du salon Discord des déploiements (distinct de `DISCORD_WEBHOOK`, celui des alertes de sécurité) |

L'integ et la prod tournent sur le même VPS, chacune dans son dossier (`/opt/chariot/integ`, `/opt/chariot/prod`) avec son propre verrou et ses propres manifestes.

## Rollback depuis GitHub Actions

Workflow **Deploy - Rollback** (`.github/workflows/deploy-rollback.yml`), lancé à la main depuis l'onglet Actions :

| `action` | Effet |
|---|---|
| `history` (par défaut) | affiche les manifestes conservés, sans rien changer |
| `rollback` | revient au manifeste `manifest`, ou à celui que le courant a remplacé si le champ est vide |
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

Les administrateurs sont membres du groupe `deploy` : ils lisent tout `/opt/chariot/<env>` et modifient les `.env` de `shared/` (mode `660`) sans sudo. Ils ont déjà sudo et Docker, donc cela ne leur donne pas de nouveau pouvoir.

```bash
sudo usermod -aG deploy hugo && sudo usermod -aG deploy elvis   # effectif à la prochaine connexion
```

Puis ajouter la clé CI dans `~deploy/.ssh/authorized_keys` avec la ligne ci-dessus.

## Tester sans toucher integ ni prod

1. **Tests unitaires** (Docker simulé) : `tools/deploy/tests/run.sh` lance shellcheck et bats dans un conteneur Linux. La CI les lance sur chaque PR (job `ci-deploy-tools`).
2. **Environnement `sandbox`** sur le serveur d'integ : dossier, projet compose et conteneur propres (`chariot-sandbox-web`), sans Traefik, port local `127.0.0.1:18080`. Le service factice affiche le sha déployé.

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

## Règles pour les composes déployés

Chaque `compose.integ.yml` et `compose.prod.yml` d'un service de `.github/services.yml` :
- tire son image au tag `${CHARIOT_IMAGE_TAG:?…}` : le script le fixe au sha, et un lancement manuel sans ce tag échoue au lieu de prendre `:latest`. Dans le `makefile`, `up`, `restart`, `pull`, `rebuild`, `deploy` et `down-volumes` l'exigent en integ et prod ; `down`, `logs`, `ps` et les scripts de données s'en passent ;
- a un `healthcheck`, sans quoi `--wait` ne vérifie que le démarrage du conteneur ;
- ne monte pas de fichier de la release dans une base de données : le chemin change à chaque sha, donc la base serait recréée à chaque déploiement. Utiliser `configs` avec `content` (exemple : session, payment) ;
- garde son `name:`, dont dépend le nom des volumes.

Une nouvelle variable sans valeur par défaut doit être ajoutée à `shared/<service>.env` **avant** le déploiement, sinon il est refusé.

## Bascule d'un environnement vers ce déploiement

À faire une fois par environnement, **avant** de merger cette version dans sa branche (`integ`, puis `main`). On redéploie la version qui tourne déjà : la bascule ne change pas le code, et la mise à jour suivante a une version vers laquelle revenir. Chaque service est recréé, donc coupé quelques secondes. Exemple pour la prod ; pour l'integ, remplacer `prod` par `integ` et `origin/main` par `origin/integ`.

**1. Sur le VPS, vérifier les projets compose.** Chaque conteneur doit afficher `chariot-<service>-prod`. Un autre nom veut dire que ses volumes portent un autre nom : ne pas basculer ce service.

```bash
docker ps --format '{{.Label "com.docker.compose.project"}}  {{.Names}}' | grep -- '-prod' | sort
```

**2. Depuis le poste, comparer les composes du serveur à ceux du dépôt.** Tout écart voulu doit être reporté dans le dépôt, qui fait foi ensuite.

```bash
mkdir -p /tmp/chariot-prod && ssh hugo@<host> 'cd /opt/chariot-prod && tar cf - */compose.yml' | tar xf - -C /tmp/chariot-prod
for s in admin media gateway adventure session payment web; do
  echo "=== $s"; git show "origin/main:services/${s}/compose.prod.yml" | diff -bB "/tmp/chariot-prod/$s/compose.yml" - && echo identique
done
```

**3. Sur le VPS, créer l'environnement et copier les `.env`** (`init` est sans effet s'il existe déjà).

```bash
sudo /opt/chariot/bin/deploy init prod
for s in admin media gateway adventure session payment web; do
  sudo cp /opt/chariot-prod/$s/.env /opt/chariot/prod/shared/$s.env
done
sudo chown -R deploy:deploy /opt/chariot/prod && sudo chmod -R g+rwX /opt/chariot/prod
sudo find /opt/chariot/prod/shared -type f -exec chmod 660 {} +
```

En integ, retirer `admin` de la liste : il est déjà migré et son `.env` est à jour.

**4. Depuis le poste, sur la branche qui contient ces composes, basculer service par service**, en s'arrêtant au premier échec.

```bash
sha=$(git rev-parse origin/main)
for s in admin media gateway adventure session payment web; do
  tools/deploy/bin/build-bundle.sh "/tmp/$s.tar" "${s}=${sha}:services/${s}/compose.prod.yml" &&
    ssh -i ~/.ssh/chariot-cd deploy@<host> deploy prod < /tmp/$s.tar || break
done
```

- « missing from shared/… » : rien n'a été touché. Ajouter les variables au `.env` et relancer.
- Autre échec : il n'y a pas encore de release précédente, donc le service est arrêté. Le relancer avec son ancien compose : `cd /opt/chariot-prod/<service> && docker compose up -d`.

**5. Vérifier** le site, puis `ssh -i ~/.ssh/chariot-cd deploy@<host> status prod` (7 services).

**6. Sur le VPS, neutraliser les anciens composes**, pour que personne ne relance `:latest` par erreur.

```bash
for s in admin media gateway adventure session payment web; do sudo mv /opt/chariot-prod/$s/compose.yml /opt/chariot-prod/$s/compose.yml.old; done
```

Entre la bascule et le merge, un push sur la branche avec l'ancienne CI ne met plus rien à jour. Sans la bascule, la nouvelle CI s'arrête en erreur sans rien déployer. Une fois les deux environnements basculés, l'ancien service de mise à jour automatique peut être arrêté sur le serveur (A8).

**7. Basculer `sso`, seul et en dernier.** Son ancien compose construisait l'image sur le serveur, donc il n'y a pas de version équivalente dans l'historique : on déploie directement la branche, par la CI (`services: sso`). Avant, sur le VPS, créer son fichier de variables, avec `ADMIN_HOST` en plus (même valeur que dans `admin.env`) :

```bash
sudo install -o deploy -g deploy -m 660 /opt/chariot-prod/sso/.env /opt/chariot/prod/shared/sso.env
grep -q '^ADMIN_HOST=' /opt/chariot/prod/shared/sso.env || (echo; grep '^ADMIN_HOST=' /opt/chariot/prod/shared/admin.env) >> /opt/chariot/prod/shared/sso.env
```

Comparer d'abord le realm réel à `realm.yml` (voir « Configurer Keycloak ») : le fichier écrase les réglages faits à la main. Si la version de Keycloak change, la base est sauvegardée et restaurée en cas d'échec comme pour toute mise à jour, mais Keycloak reste arrêté, faute de release précédente : le relancer avec `cd /opt/chariot-prod/sso && docker compose up -d`.

`monitoring` n'est pas couvert : il reste déployé à la main.

## Configurer Keycloak

`services/sso/keycloak/realm.yml` est la seule source de la configuration du realm `chariot`, pour le dev, l'integ et la prod. Seules les URLs, le nom affiché et les réglages SMTP changent, dans `compose.<env>.yml` et le `.env`. Aucun secret dans ce fichier.

Le conteneur `keycloak-config` l'applique avec [keycloak-config-cli](https://github.com/adorsys/keycloak-config-cli), puis s'arrête. Il peut être relancé autant de fois que nécessaire, et un échec fait échouer le déploiement :

- un réglage présent dans le fichier est rétabli s'il a été changé dans la console, y compris les listes (URLs de redirection d'un client, par exemple) ;
- ce qui n'est pas dans le fichier (clients, rôles, groupes, comptes) est conservé ;
- une variable manquante ou Keycloak injoignable donne un code de sortie 1.

**Toute modification durable passe par ce fichier, pas par la console.** Il est livré dans l'image de Keycloak et appliqué à chaque déploiement de `sso`. En dev : `docker compose -f compose.dev.yml up keycloak-config`.

Lire l'état réel du realm sans le modifier, pour le comparer au fichier (les secrets sont masqués par Keycloak) : `kcadm.sh create realms/chariot/partial-export -q exportClients=true -q exportGroupsAndRoles=true -b {} -o`.

### Nouveau serveur

Le realm est créé par `keycloak-config` au premier déploiement de `sso`. Le premier administrateur est dans `first-admin.yml`, appliqué d'office en dev seulement : le réappliquer remettrait le nom et le mail d'origine du compte. Sur un serveur neuf, une seule fois, sur le serveur :

```bash
cd /opt/chariot/<env>/services/sso/releases/<sha>
CHARIOT_IMAGE_TAG=<sha> docker compose --env-file /opt/chariot/<env>/shared/sso.env run --rm \
  -e IMPORT_FILES_LOCATIONS=file:/config/realm.yml,file:/config/first-admin.yml keycloak-config
```

## Mettre à jour Keycloak

Changer la version dans `services/sso/Dockerfile`, le seul endroit où elle est écrite, avec celle de `keycloak-config-cli` (son tag se termine par la version de Keycloak visée). Le déploiement passe par la CI, comme pour les autres services.

Keycloak migre sa base au premier démarrage d'une nouvelle version, et l'ancienne version ne sait plus la lire. Quand la version de l'image change (label `org.opencontainers.image.version`), `deploy.sh` ajoute donc ces étapes, décrites dans `services/sso/deploy.conf` :

1. télécharger la nouvelle image, pendant que l'ancien Keycloak tourne ;
2. arrêter Keycloak et sauvegarder sa base ;
3. démarrer la nouvelle version **sans la rendre accessible** (`compose.maintenance.yml`), le temps qu'elle migre la base et reçoive `realm.yml` ;
4. l'ouvrir aux utilisateurs.

Si une étape échoue, la base est restaurée et l'ancienne version relancée, sans intervention. Personne n'a pu utiliser la nouvelle version entre-temps : rien n'est perdu. `sso` passe toujours en dernier, pour que l'échec d'un autre service n'oblige pas à revenir en arrière après l'ouverture.

Coupure de la connexion mesurée en local : environ 25 s pour un changement de version, 6 s pour les autres déploiements. Compter davantage sur le VPS.

### Revenir à une version plus ancienne après coup

Les comptes et mots de passe créés depuis la mise à jour seraient perdus. `rollback`, `rollback-service` et `deploy` le refusent donc avant toute action. Un administrateur peut l'imposer sur le serveur :

```bash
sudo -u deploy /opt/chariot/bin/deploy rollback <env> <n> --restore-database
```

La base actuelle est sauvegardée avant, donc l'opération peut être annulée par un nouveau déploiement suivi d'une restauration. Les 3 dernières sauvegardes sont gardées (`DEPLOY_KEEP_BACKUPS`). Elles restent sur le serveur et ne remplacent pas les sauvegardes quotidiennes (#1662).

### Restaurer à la main

Nécessaire dans deux cas : code de sortie `2`, ou message « a migration was interrupted » (serveur éteint pendant une migration).

```bash
docker stop keycloak-<env>
docker exec keycloak-db-<env> sh -c 'psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE \"$POSTGRES_DB\" WITH (FORCE)" -c "CREATE DATABASE \"$POSTGRES_DB\""'
docker exec -i keycloak-db-<env> sh -c 'pg_restore --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < /opt/chariot/<env>/backups/sso/<fichier>.dump
docker rm keycloak-<env>
```

Puis relancer un déploiement de `sso`, ou l'ancienne release avec `rollback`.

## État

| Environnement | Services | État |
|---|---|---|
| integ | les 7 hors `sso` | ✅ basculés, déploiement, panne et rollback testés |
| integ | `sso` | ✅ basculé (37 s de coupure) ; changement de version et restauration testés en local seulement |
| prod | les 8 | dépôt prêt, serveur à basculer **avant** le prochain merge dans `main` (hors ticket #1661) |
