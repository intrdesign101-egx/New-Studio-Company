# 5-Layer Architecture Specification (ADR-0017)

## Layer Map

```
L1  UI                  apps/*, packages/ui-*
L2  API                 services/*/src/api
L3  BUSINESS SERVICES   services/*/src/business
L4  DATA LAYER          services/*/src/data
L5  DATABASE            services/*/db
```

## L1 — UI

`apps/*` (erp-web, customer-mobile, engineer-mobile) and `packages/ui-*` (ui-web, ui-native).

- Screens, routing, i18n/RTL, TanStack Query cache, form validation (UX only).
- **ZERO business rules.** No import of `services/*/src/` (machine-enforced: `l1-may-not-import-services-src`, `ui-packages-may-not-import-services-src`).
- Talks only to the gateway via `packages/api-client` (HTTPS + typed client).
- `dir="rtl"` driven by locale; logical CSS properties (`ms-*`, `ps-*`, `start`/`end`), never `ml/pl` for directional spacing. Design tokens only (`cn`/`cva`).
- i18n driven by locale (Arabic default, English).

## L2 — API

`services/*/src/api` — each service's HTTP interface. Cloudflare edge → services/gateway → service API.

- TLS/WAF, JWT verification (JWKS), rate limiting, body-size limits, routing/aggregation per client, CORS, security headers.
- **Authentication here; NO business logic.**
- Zod request validation (`.strict()` on request bodies), DTO mapping, problem+json errors (RFC 9457), correlation id on every request.
- Never imports `db` (machine-enforced: `api-may-not-import-db`).

## L3 — Business Services

`services/*/src/business` — use cases + domain model. Plain TypeScript: NO framework, NO I/O, NO ORM imports.

- **Authorization** (RBAC + assignment/ownership policies) via the shared policy library.
- Transactions, orchestration, idempotency, outbox writes, event publish/consume.
- Pure domain core: entities, value objects, state machines, invariants (stage workflow, money, double-entry, reopen).
- Depends only on its own `ports/` (repository/port interfaces it owns).
- Never imports `data`, `api` or `db` (machine-enforced: `business-may-not-import-data`, `business-may-not-import-api`, `business-may-not-import-db`).
- `business/domain` imports nothing outside itself (machine-enforced: `domain-may-not-import-data/api/db`).

## L4 — Data Layer

`services/*/src/data` — repositories + adapters implementing the L3 ports.

- Drizzle repositories, query mapping, Redis, RabbitMQ, S3-compatible storage, mail/SMS/push/e-sign/ETA adapters, outbox relay.
- **No business decisions here.**
- Implements `business/ports`; never imports `api` (machine-enforced: `data-may-not-import-api`).
- Parameterised SQL only.

## L5 — Database

`services/*/db` — PostgreSQL, one database + role per service.

- Schema, migrations, Drizzle schemas.
- FK/CHECK/UNIQUE/NOT NULL constraints, append-only triggers (audit).
- Least-privilege roles; the last line of defense for invariants.
- Imports nothing above it (machine-enforced: `db-may-not-import-business/api/data`).

## Dependency Rules (machine-enforced)

- **Dependencies point downward only.** Inside every service: `src/api/` (L2 controllers, DTOs, consumers' entry points), `src/business/` (L3: `services/` use cases + `domain/` pure core + `ports/` interfaces), `src/data/` (L4 implementations, wired in the Nest module = composition root), and `db/` (L5: Drizzle schema + SQL migrations).
- `business/domain` imports nothing outside itself.
- `business` never imports `data` or `api`.
- `api` imports `business` only.
- `data` implements `business/ports`.
- `db` imports nothing above it.
- L1 talks only to the gateway via `packages/api-client`; the gateway never touches a database; services never read another service's database.
- Authorization is decided in L3 through the shared policy library, then backed by L5 constraints where feasible. UI hiding is cosmetic — permissions are enforced in the backend.

Enforced via `dependency-cruiser` in CI (`pnpm layers`). The forbidden-import rules:

| Rule                                    | Forbidden direction                                        |
| --------------------------------------- | ---------------------------------------------------------- |
| business-may-not-import-data            | `services/*/src/business/` → `services/*/src/data/`        |
| business-may-not-import-api             | `services/*/src/business/` → `services/*/src/api/`         |
| business-may-not-import-db              | `services/*/src/business/` → `services/*/src/db/`          |
| db-may-not-import-business              | `services/*/db/` → `services/*/src/business/`              |
| db-may-not-import-api                   | `services/*/db/` → `services/*/src/api/`                   |
| db-may-not-import-data                  | `services/*/db/` → `services/*/src/data/`                  |
| api-may-not-import-db                   | `services/*/src/api/` → `services/*/db/`                   |
| data-may-not-import-api                 | `services/*/src/data/` → `services/*/src/api/`             |
| domain-may-not-import-data              | `services/*/src/business/domain/` → `services/*/src/data/` |
| domain-may-not-import-api               | `services/*/src/business/domain/` → `services/*/src/api/`  |
| domain-may-not-import-db                | `services/*/src/business/domain/` → `services/*/src/db/`   |
| l1-may-not-import-services-src          | `apps/*/src/` → `services/*/src/`                          |
| ui-packages-may-not-import-services-src | `packages/ui-*/src/` → `services/*/src/`                   |

## Worked Request Example

1. **L1 UI**: User submits a stage completion form (erp-web page, validated with Zod at the UI level only for UX).
2. **L2 API**: `POST /v1/projects/:id/stages/:stageId/submit` → JWT verified, rate-limited, Zod-validated `.strict()`, mapped to a DTO, correlation id attached.
3. **L3 Business**: `SubmitStageUseCase` executes. Checks ownership (server-side), evaluates domain invariants (all checklist items complete), writes to repository ports, inserts an outbox event.
4. **L4 Data**: `StageRepository.update()` persists state and appends an event to the `outbox` table; parameterised SQL only.
5. **L5 Database**: Postgres executes the SQL transaction with parameterised values within a single database transaction.

## Cross-Cutting Concern Placement

| Concern                | Lives in                            | Notes                                                                         |
| ---------------------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| Authentication (authN) | L2 API (gateway + identity service) | JWT verification via JWKS; no business logic in L2                            |
| Authorization (authZ)  | L3 Business                         | RBAC + assignment/ownership policies; backed by L5 constraints where feasible |
| Validation             | L2 Zod + L3 domain invariants       | Request bodies `.strict()`; domain core enforces invariants                   |
| Logging                | L3/L4 (pino, structured)            | Correlation id on every request/event                                         |
| Transactions           | L3 orchestrates / L5 executes       | L3 owns the unit of work; L5 executes SQL in a transaction                    |
| Errors                 | L2 (RFC 9457 problem+json)          | No internal leakage to clients                                                |
| i18n                   | L1 (driven by locale)               | Arabic default, English; RTL with logical properties                          |

## Enforcement Config

- Tool: `dependency-cruiser` (`.dependency-cruiser.json` at repo root).
- All 13 rules have `severity: "error"`; a forbidden import fails the CI `layers` job.
- Runs on every push; see `docs/03-architecture/DEVOPS.md` for the pipeline mapping.

> **Open decision — dependency-cruiser config filename:** BOOTSTRAP_PROMPT §6 and `REPO_STRUCTURE.md` name `.dependency-cruiser.cjs`, but `LAYERS.md` and disk contain `.dependency-cruiser.json` (disk verified: `.json` exists, `.cjs` does not). Two sources say `.cjs`, disk says `.json`. The owner should reconcile; this file records `.json` to match disk until decided.
