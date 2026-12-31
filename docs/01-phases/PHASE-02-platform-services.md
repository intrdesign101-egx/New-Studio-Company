# PHASE-02: Platform Services

## Status

PLANNED

## Goal

Establish the core platform services that support all three applications (ERP web, customer mobile, engineer mobile). This includes gateway, notification services, media handling, and the foundational async infrastructure.

**Ownership note (P02):** Gateway owns edge routing/JWT verification/rate-limiting only and has no database of its own (no Drizzle, no service DB). Appointments are owned by PHASE-10 (support service); notifications and media are owned by this phase. No service may bypass the gateway or read another service's DB.

## In scope

- Gateway service: entry point for all external requests; request validation; correlation id propagation; idempotency-key handling; rate limiting; API versioning
- Notification service: RabbitMQ + transactional outbox pattern; email/SMS push; in-app notifications; notification preferences per user; Mailpit in dev
- Media service: S3-compatible storage (MinIO); file upload with versioning; image/video processing metadata; CDN integration preview; access controlled by authz
- RabbitMQ infrastructure: topic exchanges; transactional outbox consumers; idempotent message processing; dead-letter queue
- Redis cache: rate limiting; session cache; token blacklist; API response caching
- Approvals engine: generic multi-step approval workflows with configurable financial thresholds (amount, document type, approver role); services register their own workflows (purchase requests being one of them); approve/reject/return for changes; audit log entry created on each decision
- PDF rendering: reports, receipts/invoices and handover documents; configurable templates; embedded Arabic fonts with correct shaping/bidi, RTL tables and mixed Arabic/Latin runs; visual-regression tests and font-embedding assertion in CI

## Out of scope

- Application-specific business logic (apps and services)
- Customer-facing notification content creation
- External SMS/email provider integration (beyond Mailpit)
- BIM or 3D media processing (Phase 2+)

## Requirement references

- ERP_COMPANY.md: §7 (الإدارة الهندسية والجودة (Engineering & Quality) — إدارة مراحل التشطيب، إرسال المرحلة للمراجعة والاعتماد، إشعارات الاعتماد/الرفض)
- CUSTOMER_APP.md: §9 (الإشعارات – Notifications Center)
- CUSTOMER_APP.md: §10 (المواعيد والزيارات – Appointments & Visits)
- CUSTOMER_APP.md: §12 (التواصل والأسئلة الشائعة – Contact Us & FAQ)
- ENGINEER_APP.md: §18 (Notifications & Alerts — الإشعارات والتنبيهات)
- ENGINEER_APP.md: §19 (حالة الاتصال والعمليات — Connectivity & Sync Status)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — Argon2id, asymmetric JWT, rate limiting, correlation id, idempotency)
- BOOTSTRAP_PROMPT.md: §7 Step E gate (fresh-context review, CI green on exact SHA, gate hook)

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the platform for all services.
- P01 (Identity Access Tenancy): JWT setup, Argon2id password hashing, RBAC port definitions, and user repo patterns from PHASE-01 are required before platform services can authenticate requests and enforce tenancy.

## Layer impact (L1–L5)

- L1 UI: erp-web: notification center; media gallery; rate limit error UI; gateway redirect pages; RabbitMQ status (dev only); Redis cache invalidation UI
  - customer-mobile: notifications center; message threading; media view; appointment scheduling UI
  - engineer-mobile: notifications & alerts; site update alerts; connectivity status; sync queue monitoring
- L2 API: gateway service (DTO mapping, Zod validation, problem+json, correlation id, rate limiting, idempotency-key middleware); notification service (DTOs, Zod, outbox pattern); media service (upload DTO, validation, storage paths)
- L3 business: gateway use cases (request validation, routing, idempotency, rate limiting); notification use cases (publish, consume, preference management); media use cases (upload, version, access control); RabbitMQ use cases (topic publishing, outbox processing, dead-letter handling); Redis use cases (rate limit, cache, blacklist)
- L4 data: gateway repos (Redis cache, rate limit keys); notification repos (RabbitMQ outbox, message logs); media repos (S3-compatible storage, file metadata); RabbitMQ adapters; Redis adapters
- L5 db: gateway config (rate limit rules per endpoint/IP); notification messages table (id, type, payload, status: pending/processed/failed, retries, created_at, processed_at, error); media files table (id, storage_key, version, content_type, size, width, height, uploader, created_at, updated_at); RabbitMQ config (exchanges, queues, dead-letter); Redis config (rate limit rules, cache TTLs)

## Backend deliverables

- gateway service: NestJS on Fastify, Zod validation (no database; gateway never touches a database per §2.1 — only rate limits, idempotency keys, correlation id and routing)
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on RabbitMQ)
  - GET /auth/me → current user session (authz: user); correlation id injected on every request

- notification service: RabbitMQ + transactional outbox pattern
  - Consumes from outbox table; idempotent message processing
  - Publishes to topic exchanges per notification type
  - Dead-letter queue handling for persistent failures
  - Notification preferences per user (user-owned; cannot subscribe to another tenant's notifications)

- media service: S3-compatible storage (MinIO)
  - File upload with versioning
  - Access controlled by submission ownership (signed URLs only)
  - Image/video processing metadata stored alongside
  - CDN integration preview URLs

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> ServiceSetup
    ServiceSetup --> GatewayDeploy : gateway service + configs
    GatewayDeploy --> NotificationSetup : notification service + RabbitMQ
    NotificationSetup --> MediaSetup : media service + S3 storage
    MediaSetup --> CacheConfig : Redis cache + rate limits

    note right of Gateway
      rate_limit_rules, idempotency_key, correlation_id,
      api_versioning, problem+json errors
    end note

    note right of Notification
      rabbitmq_exchanges, rabbitmq_queues, rabbitmq_dead_letter,
      outbox_table, notification_preferences, notification_status
    end note

    note right of Media
      s3_storage, file_metadata, versioning, cdn_preview
    end note

    note right of Cache
      rate_limit_keys, session_cache, token_blacklist,
      cache_ttls, api_response_cache
    end note
```

*Entities: gateway config, rate limit rules, idempotency keys, correlation id; notification: exchanges, queues, outbox, preferences, status; media: storage, metadata, versioning; cache: rate limit keys, session data, blacklist.

## Web deliverables

- erp-web:
  - Gateway health pages: /health/live, /health/ready; correlation id display; rate limit error page; API version status
  - Notification center: list of notifications (title, timestamp, read/unread); mark as read; preferences management
  - Media gallery: upload to S3-compatible storage; version tree; CDN preview; search by metadata; access controlled
  - Rate limit status: when exceeded, display retry-after; correlation id shown on errors
  - API client code generation: auto-generated from OpenAPI contracts; import from packages/api-client

## Mobile deliverables

- customer-mobile:
  - Notifications center: message threading; priority sorting; mark as read; preference toggles (email/SMS/in-app)
  - Media view: profile photos; project images; 3D view images; upload from gallery; CDN-resolved URLs
  - Rate limit handling: graceful degradation; retry-after display
- engineer-mobile:
  - Notifications & alerts: site-critical alerts; task reminders; stage updates; push notifications
  - Media capture: site photos; material images; drawing upload; version chain
  - Connectivity status: online/offline indicator; sync queue; RabbitMQ consumer status (dev)

## Security & authorization rules

- Gateway: rate limiting per IP/tenant; idempotency-key validation; correlation id mandatory on every request
- Media service: access controlled by submission ownership; no public bucket without signed URL; version immutability
- Notification preferences: user-owned; cannot subscribe to another tenant's notifications
- RabbitMQ: no plain-text credentials; topic isolation per service; dead-letter queue monitored
- Redis: encrypted at rest; rate limit per tenant; token blacklist on logout
- No CORS: * with credentials; no disabled TLS verification
- Containers must not run as root; pin image digests; no latest tags
- Asymmetric JWT (EdDSA/RS256) with JWKS + rotation; no alg: none; no HS256 shared across services
- Security headers on web and gateway: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors
- CSPRNG tokens for session management; UUIDv7 ids
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.
- **Engineer data isolation**: Engineer apps/services see only assigned projects/units/tasks; no access to other engineers' data; no access to customer financial data, internal costs, profit margins, or internal notes
- **Customer data isolation**: Customer apps/services see only their own contract/unit/ticket/notification data; server-side ownership checks on every endpoint (WHERE customer_id = :userId); cannot access other customers' data
- **Server-side enforcement**: Every endpoint enforces ownership checks including specific-resource ownership; hiding UI sections is not sufficient

## Test plan

- Gateway tests: request validation; idempotency key duplicate rejection; rate limit enforcement; correlation id propagation; problem+json errors
- Notification tests: publish → consume (outbox pattern); idempotent consumer; preference management; preference persists across sessions
- Media tests: upload → storage; version chain; access control (authz); signed URL generation; metadata validation
- RabbitMQ tests: topic publishing → consumer processing; idempotent message handling; dead-letter queue on persistent failure
- Redis tests: rate limit enforcement per tenant; cache invalidation on update; token blacklist on logout

## Acceptance criteria

- [ ] Gateway service: health checks; request validation; idempotency; rate limiting; correlation id
- [ ] Notification service: outbox pattern works; idempotent consumers; preference management operational
- [ ] Media service: upload to S3-compatible; version chain; access controlled by authz; metadata stored
- [ ] RabbitMQ: topic exchanges configured; outbox consumers running; dead-letter queue monitored
- [ ] Redis: rate limiting; cache; token blacklist operational
- [ ] Approvals engine: generic multi-step workflow with configurable financial thresholds approves/rejects/returns per decision; any service can register a workflow; audit log entry exists on each decision
- [ ] PDF rendering: reports, receipts/invoices and handover documents render with embedded Arabic fonts (shaping/bidi, RTL tables, mixed runs); template configurable; visual-regression and font-embedding assertions pass in CI

## Risks & open decisions

- Gateway as single entry point: DDoS protection and rate limiting configuration must balance security with legitimate traffic; misconfigured rate limits could block legitimate users.
- RabbitMQ transactional outbox: Message loss on consumer failure is a risk; idempotent consumer implementation must be thorough.
- Redis rate limiting: Distributed rate limiting across multiple service instances requires consistent hashing; cache stampede possible on popular endpoints.
- S3-compatible storage: Bucket naming conflicts in multi-tenant environment; access control must be strictly per-resource, not per-bucket.

## Definition of done

- Gateway service typechecks/builds green; API client generates from contracts
- Notification service: outbox pattern verified; idempotent consumer tests pass
- Media service: upload works; version chain; access control; metadata
- RabbitMQ: exchanges + queues + dead-letter configured; health checks pass
- Redis: rate limiting; cache; token blacklist operational
- Gate: all platform services tests pass in CI

## Step breakdown

2.1 Build gateway service foundation
CI: `pnpm --filter=gateway build && pnpm --filter=gateway test && pnpm --filter=gateway typecheck && pnpm --filter=gateway lint`

2.2 Implement notification service (RabbitMQ + outbox)
CI: `pnpm --filter=notification build && pnpm --filter=notification test && pnpm --filter=notification typecheck && pnpm --filter=notification lint`

2.3 Build media service (S3 storage + versioning)
CI: `pnpm --filter=media build && pnpm --filter=media test && pnpm --filter=media typecheck && pnpm --filter=media lint`

2.4 Configure RabbitMQ infrastructure
CI: `pnpm --filter=gateway test -- --grep="rabbitmq" && pnpm --filter=notification test -- --grep="rabbitmq" && docker compose -f infra/docker/compose.dev.yml exec rabbitmq rabbitmq-diagnostics check_port_connectivity`

2.5 Configure Redis cache and rate limits
CI: `pnpm --filter=gateway test -- --grep="redis|rate-limit" && docker compose -f infra/docker/compose.dev.yml exec redis redis-cli ping`

2.6 Build erp-web platform UI (notifications, media, gateway status)
CI: `pnpm --filter=erp-web build && pnpm --filter=erp-web test && pnpm --filter=erp-web typecheck && pnpm --filter=erp-web lint`

2.7 Build mobile platform UI (notifications, media view)
CI: `pnpm --filter=customer-mobile typecheck && pnpm --filter=engineer-mobile typecheck && pnpm --filter=customer-mobile lint && pnpm --filter=engineer-mobile lint`

2.8 Write platform services test suite
CI: `pnpm test --filter=gateway --filter=notification --filter=media --coverage`
