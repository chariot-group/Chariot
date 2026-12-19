# Only place where the Keycloak version is set, for dev, integ and prod (#1661, A9). Change both
# versions together: the tag of the config image ends with the Keycloak version it was built for.
# Keycloak migrates its database on a version change: back it up first, the previous version cannot
# read it afterwards.

# Applies keycloak/realm.yml to a running Keycloak (#1661, A10).
FROM adorsys/keycloak-config-cli:6.6.0-26.8.1 AS config

# Nothing is deleted: what is missing from the files stays in Keycloak. The cache is off so that each
# run also restores a setting changed in the console.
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

FROM quay.io/keycloak/keycloak:26.8

# Build-time option: /auth in dev, / in integ and prod.
ARG HTTP_RELATIVE_PATH=/

# Build optimized Keycloak image with postgres support
RUN /opt/keycloak/bin/kc.sh build \
    --db=postgres \
    --health-enabled=true \
    --metrics-enabled=true \
    --http-relative-path=${HTTP_RELATIVE_PATH}

# Set working directory
WORKDIR /opt/keycloak

# Expose port
EXPOSE 8080

# Default command (can be overridden in docker-compose)
ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]
CMD ["start", "--optimized"]
