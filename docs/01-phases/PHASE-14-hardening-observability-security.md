# PHASE-14: Hardening, Observability & Security

## Status

PLANNED

## Goal

Complete security hardening, observability, load testing, backup/restore, and compliance review for the Neo-Studio Platform. This phase ensures production readiness: threat model, pen-test checklist, rate limiting, k6 load tests, backup/restore procedures, observability stack, dependency/secret scanning, PDPL review, and accessibility compliance.

## In scope

- Threat model: STRIDE analysis for all services and endpoints; threat model documentation; mitigation tracking
- Pen-test checklist: external pen-test scope; internal pen-test procedures; remediation tracking
- Rate limiting: Redis-based rate limiting per endpoint; per-user/IP rate limits; burst limits; rate limit headers; 429 responses
- k6 load tests: load test scenarios for critical endpoints (auth, contract request, stage submission, purchase request); load thresholds; CI integration
- Backup/restore: PostgreSQL point-in-time recovery; Redis backup; RabbitMQ queue backup; S3 bucket versioning; restore procedures tested
- Observability: structured logging; metrics (Prometheus); tracing (OpenTelemetry); health checks; alerting; dashboards (Grafana)
- Dependency scanning: pnpm audit; license compliance; SBOM generation; vulnerability tracking
- Secret scanning: gitleaks; secret detection in CI; no secrets in code/docs/tests/Dockerfiles/CI
- PDPL review: Egypt Personal Data Protection Law compliance; data processing records; consent management; data subject rights (access, rectification, erasure)
- Accessibility: WCAG 2.1 AA compliance; RTL accessibility; screen reader support; color contrast; keyboard navigation
- Security headers: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors on web and gateway
- Container security: non-root containers; pinned image digests; no latest tags; no curl | sh in Dockerfiles/CI

## Out of scope

- SOC2 / ISO27001 certification (Phase 2+)
- SIEM integration (Phase 2+)
- Advanced threat detection (Phase 2+)
- Disaster recovery site (Phase 2+)

## Requirement references

- ERP_COMPANY.md: (security and compliance requirements across all sections)
- CUSTOMER_APP.md: (security rules — national ID, data protection)
- ENGINEER_APP.md: (security rules — engineer data isolation)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for hardening setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before hardening can enforce security policies across all services.
- P02 (Platform Services): Core platform services from PHASE-02 are hardened in this phase (rate limiting, security headers, observability).
- P03 (HR & Organization): Employee and org data from PHASE-03 is subject to audit logging and PDPL compliance checks.
- P04 (CRM & Sales): CRM data from PHASE-04 is subject to national ID masking, audit logging, and PDPL compliance.
- P05 (Quotations & Contracts): Contract data from PHASE-05 is subject to audit logging and PDPL compliance.
- P06 (Projects, Properties & Units): Project/unit data from PHASE-06 is subject to audit logging, rate limiting, and security headers.
- P07 (Engineering Quality): Quality data from PHASE-07 is subject to audit logging and observability.
- P08 (Procurement): Procurement data from PHASE-08 is subject to audit logging, rate limiting, and PDPL compliance.
- P09 (Finance & Accounting): Finance data from PHASE-09 is subject to audit logging, PDPL compliance, and access controls.
- P10 (Support, Warranty & Maintenance): Support data from PHASE-10 is subject to audit logging and rate limiting.
- P11 (Engineer App): Engineer app API from PHASE-11 is hardened with rate limiting, security headers, and observability.
- P12 (Customer App): Customer app API from PHASE-12 is hardened with rate limiting, security headers, and observability.
- P13 (Executive Dashboard & Reporting): Reporting data from PHASE-13 is subject to audit logging, rate limiting, and PDPL compliance.

## Layer impact (L1–L5)

- L1 UI: erp-web: security headers; rate limit error UI; health check page; observability dashboard links; accessibility compliance (WCAG AA); customer-mobile/engineer-mobile: security headers via gateway; rate limit handling; accessibility
- L2 API: rate limiting middleware; security header middleware; correlation id; problem+json error handling (no internal leakage); authN/authZ middleware hardening
- L3 business: security use cases (consent management, data subject rights, PDPL compliance checks); audit trail verification
- L4 data: audit log storage; metrics storage; health check endpoints; backup/restore adapters; rate limit counters in Redis
- L5 db: audit_logs table; metrics storage; backup metadata; rate limit tracking

## Backend deliverables

- hardening service: NestJS on Fastify
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis, Postgres)
  - GET /metrics → Prometheus metrics endpoint
  - GET /health/:service → service health check
  - POST /audit-logs/query → query audit log (authz: manager + auditors)
  - POST /backup → trigger backup (authz: admin); returns job id
  - GET /backup/:id → backup status (authz: admin)
  - GET /rate-limits → rate limit status per endpoint (authz: admin)
  - GET /security-headers → security header compliance report (authz: admin)
  - Event publishing: on backup triggered → event "backup_started"; on backup completed → event "backup_completed"; on audit log accessed → event "audit_accessed"; on rate limit exceeded → event "rate_limit_exceeded"

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    AUDIT_LOG ||--|| USERS : actor
    EXPORT_JOB ||--|| USERS : requested_by
    SCHEDULED_REPORT ||--|| USERS : owner

    AUDIT_LOG {
        uuid id PK
        uuid actor_id FK
        varchar action
        varchar target_type
        uuid target_id
        text details
        timestamp timestamp
        varchar ip_address
        varchar user_agent
    }

    RATE_LIMIT {
        uuid id PK
        varchar identifier "IP/user/endpoint"
        int request_count
        datetime window_start
        timestamp created_at
        timestamp updated_at
    }

    HEALTH_CHECK {
        uuid id PK
        varchar service_name
        varchar status "enum: healthy/degraded/unhealthy"
        text details
        timestamp checked_at
    }
```

*Entities: audit_logs (immutable append-only audit trail), rate_limits (Redis-backed counters), health_checks (service health records).

## Web deliverables

- erp-web: security dashboard (threat model status, pen-test findings, remediation); observability links (metrics, tracing, health); accessibility compliance status; export audit log; PDPL compliance records (data subject requests, consent logs)
- customer-mobile/engineer-mobile: security-relevant screens (account security, data access requests, consent management)

## Mobile deliverables

- customer-mobile: account security screen; data access request; consent management; privacy settings
- engineer-mobile: account security screen; data access request; consent management; privacy settings

## Security & authorization rules

- Threat model: STRIDE analysis for all services and endpoints; mitigations tracked and verified
- Rate limiting: per-endpoint, per-user/IP; burst limits; 429 responses with retry-after headers
- Security headers on web and gateway: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors
- No CORS: * with credentials; no disabled TLS verification; containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI
- Secret scanning: gitleaks in CI; no secrets in code/tests/docs/Dockerfiles/CI; only .env.example with placeholders
- Dependency scanning: pnpm audit; license compliance; SBOM on release
- PDPL: data processing records; consent management; data subject rights (access, rectification, erasure); breach notification procedures
- National ID: never logged, never in events/analytics; field-level encrypted (AES-256-GCM); masked in UI/API by default; dedicated permission; audited
- Audit trail: append-only; users cannot edit or delete history; immutable

## Test plan

- Rate limiting tests: per-endpoint limits; per-user/IP limits; burst handling; 429 responses; retry-after headers
- Security header tests: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors present on all responses
- PDPL tests: data subject access request; rectification; erasure; consent management; breach notification
- Accessibility tests: WCAG 2.1 AA compliance; RTL accessibility; screen reader support; color contrast; keyboard navigation
- Load tests (k6): critical endpoints under load; response time thresholds; error rates; CI integration
- Backup/restore tests: PostgreSQL point-in-time recovery; Redis backup; RabbitMQ queue backup; S3 versioning; restore procedures
- Pen-test checklist: all checklist items addressed; remediation tracked
- Negative security tests: each protection shown to fail when removed (rate limit, security headers, authZ, encryption)

## Acceptance criteria

- Threat model documented with mitigations for all services/endpoints
- Rate limiting operational on all endpoints with 429 responses
- Security headers present on all web/gateway responses
- k6 load tests pass for critical endpoints
- Backup/restore procedures tested and documented
- Observability stack operational (logging, metrics, tracing, health, alerting)
- Dependency scanning + secret scanning in CI; SBOM generated on release
- PDPL compliance review completed
- Accessibility WCAG 2.1 AA compliance verified
- Container security: non-root; pinned digests; no latest tags; no curl | sh
- pnpm format:check, lint, typecheck, build pass
- Gate: all hardening/security tests pass in CI

## Risks & open decisions

| #   | Risk                                                          | Mitigation                                                                                             |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1   | National ID must never be logged or in events/analytics       | Field-level encrypted (AES-256-GCM); masked in UI/API by default; dedicated permission; audited        |
| 2   | PDPL compliance scope for data subject rights                 | Default: do not collect national ID unless explicit requirement; consent management; breach procedures |
| 3   | Open question: container image digest pinning across services | Pin image digests; no latest tags; CI enforces                                                         |

## Definition of done

- Threat model documented and reviewed
- Rate limiting verified on all endpoints (429 responses; retry-after)
- Security headers verified on all responses
- k6 load tests pass for critical endpoints in CI
- Backup/restore tested (PostgreSQL PITR, Redis, RabbitMQ, S3)
- Observability stack: logging, metrics, tracing, health checks, alerting
- Dependency/secret scanning in CI; SBOM on release
- PDPL compliance review completed
- Accessibility WCAG 2.1 AA verified
- Container security verified (non-root; pinned digests; no latest tags; no curl | sh)
- Gate: all hardening/security tests pass in CI

## Step breakdown

14.1 Threat model (STRIDE) for all services and endpoints
14.2 Pen-test checklist and remediation tracking
14.3 Rate limiting implementation (Redis-based, per endpoint/user/IP)
14.4 k6 load tests for critical endpoints
14.5 Backup/restore procedures (PostgreSQL PITR, Redis, RabbitMQ, S3)
14.6 Observability stack (logging, metrics, tracing, health, alerting)
14.7 Dependency scanning + secret scanning + SBOM
14.8 PDPL compliance review (data processing, consent, data subject rights)
14.9 Accessibility compliance (WCAG 2.1 AA; RTL; screen reader)
14.10 Container security verification (non-root; pinned digests; no latest; no curl|sh)
