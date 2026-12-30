# One image for the Keycloak server and for the container that configures it (#1661, A9 to A11).
#
# Only place where the Keycloak version is set, for dev, integ and prod. Change both versions
# together: the tag of keycloak-config-cli ends with the Keycloak version it was built for.
# Keycloak migrates its database on a version change and the previous version cannot read it
# afterwards: tools/deploy/bin/deploy.sh backs it up and restores it when the deployment fails.
FROM adorsys/keycloak-config-cli:6.6.0-26.8.1 AS config-cli

FROM quay.io/keycloak/keycloak:26.8

# Build-time option: /auth in dev, / in integ and prod.
ARG HTTP_RELATIVE_PATH=/

# Build optimized Keycloak image with postgres support
RUN /opt/keycloak/bin/kc.sh build \
    --db=postgres \
    --health-enabled=true \
    --metrics-enabled=true \
    --http-relative-path=${HTTP_RELATIVE_PATH}

# keycloak-config-cli, started by the keycloak-config service to apply keycloak/realm.yml.
# Nothing is deleted: what is missing from the files stays in Keycloak. The cache is off so that each
# run also restores a setting changed in the console.
COPY --from=config-cli --chmod=0755 /app/keycloak-config-cli.jar /opt/chariot/keycloak-config-cli.jar
ENV IMPORT_FILES_LOCATIONS=file:/config/realm.yml \
    IMPORT_VARSUBSTITUTION_ENABLED=true \
    IMPORT_CACHE_ENABLED=false \
    IMPORT_USERS_MERGEROLES=true \
    IMPORT_USERS_MERGEGROUPS=true \
    IMPORT_MANAGED_GROUP=no-delete \
    IMPORT_MANAGED_SUBGROUP=no-delete \
    IMPORT_MANAGED_REQUIREDACTION=no-delete \
    IMPORT_MANAGED_CLIENTSCOPE=no-delete \
    IMPORT_MANAGED_SCOPEMAPPING=no-delete \
    IMPORT_MANAGED_CLIENTSCOPEMAPPING=no-delete \
    IMPORT_MANAGED_ROLE=no-delete \
    IMPORT_MANAGED_COMPONENT=no-delete \
    IMPORT_MANAGED_SUBCOMPONENT=no-delete \
    IMPORT_MANAGED_AUTHENTICATIONFLOW=no-delete \
    IMPORT_MANAGED_IDENTITYPROVIDER=no-delete \
    IMPORT_MANAGED_IDENTITYPROVIDERMAPPER=no-delete \
    IMPORT_MANAGED_CLIENT=no-delete \
    KEYCLOAK_AVAILABILITYCHECK_ENABLED=true

COPY --chmod=0755 keycloak/*.yml /config/
COPY --chmod=0755 keycloak/themes /opt/keycloak/themes

WORKDIR /opt/keycloak

EXPOSE 8080

# Default command (can be overridden in docker-compose)
ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]
CMD ["start", "--optimized"]
