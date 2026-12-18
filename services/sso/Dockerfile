# Only place where the Keycloak version is set: dev, integ and prod build this file, and the config
# container runs the same image (#1661, A9). Keycloak migrates its database on a version change:
# back it up first, the previous version cannot read it afterwards.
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
