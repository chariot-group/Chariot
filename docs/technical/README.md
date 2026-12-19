# 🛠️ Technical Documentation

This document provides a concise technical overview and points to the
service-specific documentation available in the repository.

## 📡 API
- **Response conventions**: [API_RESPONSE_CONVENTIONS.md](API_RESPONSE_CONVENTIONS.md)

## � Gateway
- **API Gateway**: [services/gateway](../../services/gateway)
  - Centralized entry point on port 8082
  - Handles routing (`/api/*` → Adventure), CORS, health checks (rate limiting is handled by Cloudflare)
  - Prometheus metrics on `/metrics`

## 🚀 Deployment
- Deployment configurations are mainly located in `compose.*.yml` files at
  each service level (for example: `services/*/compose.dev.yml`,
  `compose.prod.yml`).
- SSH deployment with releases per sha, environment manifests and automatic rollback (#1661):
  [deployment.md](deployment.md)

## 🎨 Frontend
- Frontend code: [services/web/client](../../services/web/client)
  - Local documentation: [services/web/client/docs/CONTRIBUTING.md](../../services/web/client/docs/CONTRIBUTING.md)
  - Internationalization: [services/web/client/docs/i18n.md](../../services/web/client/docs/i18n.md)

## ⚙️ Backend / API
- Main API: [services/adventure/api](../../services/adventure/api)
  - Logger, rights and contribution guides:
    - [services/adventure/api/docs/logger.md](../../services/adventure/api/docs/logger.md)
    - [services/adventure/api/docs/rights.md](../../services/adventure/api/docs/rights.md)
    - [services/adventure/api/docs/CONTRIBUTING.md](../../services/adventure/api/docs/CONTRIBUTING.md)

## 🔐 Authentication & SSO
- Keycloak and SSO configuration: [services/sso](../../services/sso)
  - Realm configuration (dev, integ, prod): `services/sso/keycloak/realm.yml`
  - Custom themes: `services/sso/keycloak/themes/chariot`

## 📊 Observability

- **Stack complète** (Alloy, métriques, logs Loki, traces Tempo, config dev/prod) :
  [OBSERVABILITY.md](OBSERVABILITY.md)

## 📋 Architecture (overview)

- Monorepo containing multiple services:
  - `services/gateway` — API Gateway (port 8082)
  - `services/adventure` — API / backend (port 9000)
  - `services/web` — UI (client, port 3000)
  - `services/sso` — Keycloak / SSO configuration (port 8081)
- Each service contains its own composition files (`compose.*.yml`) for
  `dev`, `integ`, and `prod` environments.

## 🔎 Where to start
- For gateway/routing questions, see `services/gateway`
- For authentication questions, see `services/sso` (Keycloak)
- For frontend, see `services/web/client/docs`
- For API and backend configuration, see `services/adventure/api/docs`

