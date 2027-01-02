# High-Level Architecture

## Principles

1. **5-Layer Architecture**: UI -> API -> Business -> Data -> Database.
2. **Database per Service**: Independent storage for each microservice bounded context.
3. **Async-First Integration**: Event-driven architecture via RabbitMQ and Outbox.
4. **Security by Design**: Least privilege, field encryption, strict token lifecycle.

## System Architecture (C4 Context Diagram)

```mermaid
graph TD
    Customer[Customer — Customer App] --> Platform[Neo-Studio Platform]
    Engineer[Engineer — Engineer App] --> Platform
    Employee[Employee — ERP Web] --> Platform

    Platform -.-> |Email| Email[Email / SMTP]
    Platform -.-> |E-invoice| ETA[ETA — Egyptian e-invoice]
    Platform -.-> |SMS| SMS[SMS provider]
    Platform -.-> |Push| Push[Push - FCM / APNs]
    Platform -.-> |E-signature| ESign[E-signature provider]
```

## System Architecture (C4 Container Diagram)

```mermaid
graph TD
    subgraph Client_Tier [Client Tier]
        CustomerApp[Customer App — Expo/React Native]
        EngineerApp[Engineer App — Expo/React Native]
        ERPWeb[ERP Web — Next.js App Router]
    end

    subgraph Edge_Tier [Edge Tier]
        Cloudflare[Cloudflare — WAF, rate limiting, DNS]
        Gateway["API Gateway — NestJS/Fastify: authN (JWKS), rate limit, routing/aggregation, CORS, security headers, /health"]
    end

    subgraph Service_Tier [Service Tier — L2/L3/L4]
        Identity[Identity Service — AuthN, users, sessions, JWKS rotation]
        Org[Org Service — employees, departments, assignments]
        Sales[Sales Service — leads, customers, quotes, contracts, activation]
        Projects[Projects Service — projects, units, rooms, stages, tasks]
        Procurement[Procurement Service — purchase requests, suppliers, approvals, invoices]
        Finance[Finance Service — GL, double-entry, AR/AP, invoices, payments]
        Support[Support Service — tickets, handover, warranty, maintenance]
        Notifications[Notifications Service — push, email, SMS, delivery log]
        Media[Media Service — S3 uploads, signed URLs, PDF rendering]
        Reporting[Reporting Service — read models, dashboards, exports]
    end

    subgraph Data_Tier [Data Tier — L5]
        IdentityDB[(identity_db)]
        OrgDB[(org_db)]
        SalesDB[(sales_db)]
        ProjectsDB[(projects_db)]
        ProcurementDB[(procurement_db)]
        FinanceDB[(finance_db)]
        SupportDB[(support_db)]
        NotificationsDB[(notifications_db)]
        MediaDB[(media_db)]
        ReportingDB[(reporting_db)]
        Outbox[(outbox table per service DB)]
    end

    subgraph Infrastucture_Tier [Infrastructure Tier]
        RabbitMQ((RabbitMQ — event bus, transactional outbox relay))
        Redis[(Redis — cache + rate limit)]
        S3[(S3-compatible storage — MinIO in dev)]
        Mailpit((Mailpit — dev mail))
    end

    Client_Tier --> Cloudflare
    Cloudflare --> Gateway

    Gateway --> Identity
    Gateway --> Org
    Gateway --> Sales
    Gateway --> Projects
    Gateway --> Procurement
    Gateway --> Finance
    Gateway --> Support
    Gateway --> Notifications
    Gateway --> Media
    Gateway --> Reporting

    Identity --> IdentityDB
    Org --> OrgDB
    Sales --> SalesDB
    Projects --> ProjectsDB
    Procurement --> ProcurementDB
    Finance --> FinanceDB
    Support --> SupportDB
    Notifications --> NotificationsDB
    Media --> MediaDB
    Reporting --> ReportingDB

    Identity -.-> Outbox
    Projects -.-> Outbox
    Sales -.-> Outbox
    Finance -.-> Outbox
    Procurement -.-> Outbox
    Support -.-> Outbox
    Notifications -.-> Outbox
    Media -.-> Outbox
    Reporting -.-> Outbox

    Outbox -.-> RabbitMQ
    RabbitMQ --> Notifications
    RabbitMQ --> Reporting
    RabbitMQ -.-> AllServiceConsumers[Idempotent consumers in every service]

    Gateway --> Redis
    Media --> S3
    Identity --> Mailpit
```

## Request Flow

1. Client sends request to API Gateway with JWT.
2. Gateway validates JWT via JWKS and rate-limits request.
3. Gateway forwards request to target microservice.
4. Microservice executes use case in L3 Business layer.
5. L4 Data layer interacts with L5 Database or outbox.
6. Response returned in RFC 9457 problem+json format on error.

## Sync vs Async Rules

**Synchronous (request/response) — REST via typed clients through the gateway**

- All client→service traffic goes through the gateway. L1 (UI) talks only to the gateway, via `packages/api-client`; it never calls a service directly.
- Sync calls use typed REST clients through `packages/api-client`. Every call carries a correlation id and a JWT; the gateway verifies the JWT via JWKS, rate-limits, and forwards the request to the target service.
- L2 performs Zod validation and DTO mapping; errors are returned as RFC 9457 problem+json with no internal leakage.
- Sync calls are used for user-facing operations that need an immediate answer before the client shows success. Mobile apps never show success before server confirmation; they are online-only with a blocking "no connection" state.
- Services may call each other synchronously via typed REST clients where a use case needs an immediate answer; cross-service state still flows through events where eventual consistency is acceptable.

**Asynchronous (event-driven) — RabbitMQ + transactional outbox**

- Cross-service integration is async by default. A service writes events to its local `outbox` table in the same database transaction as its business change, and an outbox relay publishes them to RabbitMQ.
- Consumers are idempotent. Events carry the envelope `{ id, type, version, occurredAt, tenantId, actor, correlationId, payload }` (see `EVENTS.md`).
- A service never calls another service's database; it reaches other services either via typed REST clients (sync) or via RabbitMQ events (async).
- The gateway never touches a database. Services never read another service's database (one database per service, per ADR-0004).

## Failure Handling

- **Outbox retry / DLQ**: if publishing to RabbitMQ fails, the outbox relay retries with backoff; persistently failing messages go to a dead-letter queue for operator inspection. A business commit is never rolled back because of a publish failure.
- **Circuit breakers**: downstream sync calls are protected by circuit breakers; an open circuit returns a fast RFC 9457 error instead of cascading failure.
- **Graceful degradation**: mobile apps show a blocking "no connection" state when offline; they never queue writes, never persist an offline cache, and never show success before server confirmation. Idempotency keys (`Idempotency-Key`) prevent duplicate operations on retry.
- **Database as last line of defense**: L5 enforces invariants with FK/CHECK/UNIQUE/NOT NULL constraints and append-only audit triggers. Append-only tables are never edited or deleted.
- **Observability**: a correlation id flows through every layer and every event; structured logs (pino) and OpenTelemetry traces carry it end to end (ADR-0015).

## ADR Summary

| ADR      | Title                                                                                      | Status                                                                              |
| -------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| ADR-0001 | Monorepo (pnpm + Turborepo)                                                                | Accepted                                                                            |
| ADR-0002 | Microservice boundaries & rollout order                                                    | Accepted                                                                            |
| ADR-0003 | NestJS + Fastify + TypeScript                                                              | Accepted                                                                            |
| ADR-0004 | DB-per-service, Drizzle, UUIDv7 ids, `tenant_id` on business tables                        | Accepted                                                                            |
| ADR-0005 | Tenancy model                                                                              | Pending owner confirmation (default: single-tenant deployment, tenant-ready schema) |
| ADR-0006 | AuthN (identity service, JWT + JWKS, refresh rotation, no NextAuth)                        | Accepted                                                                            |
| ADR-0007 | AuthZ (RBAC + assignment scoping via shared policy library)                                | Accepted                                                                            |
| ADR-0008 | Messaging (RabbitMQ + transactional outbox)                                                | Accepted                                                                            |
| ADR-0009 | API style (REST, OpenAPI, Zod, RFC 9457 problem+json, idempotency, concurrency)            | Accepted                                                                            |
| ADR-0010 | File storage (S3-compatible, signed URLs)                                                  | Accepted                                                                            |
| ADR-0011 | Mobile stack (Expo, Expo Router, NativeWind, EAS, online-only)                             | Accepted                                                                            |
| ADR-0012 | Web stack (Next.js App Router, Tailwind, TanStack Query, RTL)                              | Accepted                                                                            |
| ADR-0013 | Money & accounting (EGP pounds decimal strings + `numeric(19,4)`, double-entry invariants) | Accepted                                                                            |
| ADR-0014 | i18n/RTL (Arabic default, English)                                                         | Accepted                                                                            |
| ADR-0015 | Observability (OpenTelemetry, pino, correlation id)                                        | Accepted                                                                            |
| ADR-0016 | CI/CD (GitHub Actions, turbo caching, SHA-pinned actions)                                  | Accepted                                                                            |
| ADR-0017 | Five-layer architecture and dependency enforcement (§2.1)                                  | Accepted                                                                            |
| ADR-0018 | Verification model (local checks + CI final gate, residual risk)                           | Accepted                                                                            |
| ADR-0019 | Mobile versioning, force-update, API deprecation, EAS Update policy                        | Accepted                                                                            |
| ADR-0020 | Feature flags                                                                              | Accepted                                                                            |
| ADR-0021 | Key management (JWT signing keys, field encryption, national ID)                           | Accepted                                                                            |
| ADR-0022 | Semgrep CE for CI static analysis                                                          | Accepted                                                                            |

The full decision records live in `docs/04-adr/` (ADR-0001…ADR-0022). ADR-0017 is the governing layering rule and is enforced by `dependency-cruiser` in CI (`pnpm layers`).

> **Open decision — ADR count:** BOOTSTRAP_PROMPT §3.3 lists 21 ADRs (ADR-0001…ADR-0021) while `docs/04-adr/` on disk contains 22 (ADR-0001…ADR-0022, including ADR-0022 Semgrep CE) and §0.9 references ADR-0022. This table records all 22 present on disk; the owner should reconcile §3.3 with the disk contents.
