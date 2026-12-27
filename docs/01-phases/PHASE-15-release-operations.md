# PHASE-15: Release Operations

## Status

PLANNED

## Goal

Establish production release operations: staging/prod IaC (Docker + Kustomize), release pipeline, store submissions (EAS Build + EAS Submit), runbooks, go-live checklist, UAT + pilot + cutover. This phase makes the Neo-Studio Platform deployable and operable in production.

## In scope

- Staging/prod IaC: Docker Compose prod; Kustomize overlays (base, staging, prod); container security (non-root; pinned digests; no latest tags; no curl | sh)
- Release pipeline: CI → staging → prod promotion gates; feature flags; rollback procedures
- Store submissions: EAS Build + EAS Submit for customer-mobile and engineer-mobile; store listings; privacy policies; age ratings
- Runbooks: incident response; deployment; rollback; database migration; backup/restore; on-call rotation
- Go-live checklist: pre-go-live verification; smoke tests; performance validation; security validation; cutover procedures
- UAT + pilot: UAT test plan; pilot with limited customers/engineers; feedback loop; sign-off criteria
- Cutover: cutover plan; data migration (if any); DNS cutover; post-cutover monitoring
- Environment management: dev/staging/prod environment parity; environment variables and secrets (GitHub Environments / secret manager)
- Container security: non-root containers; pinned image digests; no latest tags; no curl | sh in Dockerfiles/CI
- CI checks: pnpm format:check, lint, typecheck, build pass on release operations code
- Gate: all release operations tests pass in CI

## Out of scope

- Multi-region deployment (Phase 2+)
- Blue/green or canary deployments (Phase 2+)
- Disaster recovery site (Phase 2+)

## Requirement references

- ERP_COMPANY.md: (deployment and operations requirements)
- CUSTOMER_APP.md: (store submission requirements; app store compliance)
- ENGINEER_APP.md: (store submission requirements; app store compliance)
- BOOTSTRAP_PROMPT.md: §7 Step E gate; DEVOPS.md

## Depends on

- P00 (foundation: project structure, monorepo, workspace layout)
- P01 (identity/access/tenancy: users, roles, authN/authZ for deployment approvals)
- P13 (executive dashboard/reporting: read models used in production dashboards)
- P14 (hardening/observability/security: security headers, rate limiting, audit logs)

## Layer impact (L1–L5)

- L1 UI: erp-web: production build; feature flag integration; health check page; error boundary UX; customer-mobile/engineer-mobile: EAS builds; store metadata; crash reporting; force-update handling
- L2 API: health checks; version headers; graceful shutdown; migration-safe deployments
- L3 business: feature flag use cases; migration guardrails; cutover-safe business logic
- L4 data: migration adapters; backup/restore adapters; health check adapters
- L5 db: migration files; roles; seed data; backup metadata

## Backend deliverables

- release operations service (via gateway): NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis/Postgres/RabbitMQ/S3)
  - GET /release/deployments → list deployments (query: environment, status; authz: release manager/admin)
  - POST /release/deployments → create deployment (body: { environment, commit_sha, idempotency_key }); idempotency key prevents duplicate deployments; authz: release manager/admin; promotion gate required for prod
  - GET /release/deployments/:id → return deployment details (authz: release manager/admin)
  - POST /release/rollback → create rollback (body: { deployment_id, reason }); authz: release manager/admin; rollback audited
  - GET /release/releases → list releases (query: environment, version; authz: release manager/admin)
  - POST /release/releases → create release (body: { version, changelog, environment }); authz: release manager/admin
  - GET /release/rollbacks → list rollbacks (query: deployment_id; authz: release manager/admin)
  - GET /release/incidents → list incidents (query: severity, status; authz: on-call/admin)
  - POST /release/incidents → create incident (body: { title, description, severity }); authz: on-call/admin
  - PATCH /release/incidents/:id → update incident (body: { status, resolved_at }); authz: incident reporter/admin
  - GET /release/migrations → list migrations (query: status, applied_at; authz: release manager/admin)
  - POST /release/migrations → apply migration (body: { migration_file, idempotency_key }); runs with service role; authz: release manager/admin; migration safety verified
  - GET /release/feature-flags → list feature flags (query: environment; authz: release manager/admin)
  - PATCH /release/feature-flags/:id → update feature flag (body: { enabled, gated_by_permission }); authz: release manager/admin; permission-gated changes audited
  - POST /release/health-check → run health check across services; return status per service (authz: release manager/admin)
  - POST /release/store-submission → submit to app store (body: { app_id, store_type, version }); EAS Build + EAS Submit integration; authz: release manager/admin

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    DEPLOYMENT ||--|| RELEASE : belongs_to
    RELEASE ||--|| ROLLBACK : may_have

    DEPLOYMENT {
        uuid id PK
        varchar environment (enum: staging/prod)
        varchar status (enum: pending/success/failed/rolled_back)
        varchar commit_sha
        timestamp started_at
        timestamp finished_at
        varchar triggered_by
    }

    RELEASE {
        uuid id PK
        varchar version
        text changelog
        timestamp released_at
        varchar environment
    }

    ROLLBACK {
        uuid id PK
        uuid deployment_id FK
        varchar reason
        timestamp executed_at
        varchar executed_by
    }

    INCIDENT {
        uuid id PK
        varchar title
        text description
        varchar severity (enum: low/medium/high/critical)
        varchar status (enum: open/investigating/resolved/postmortem)
        timestamp created_at
        timestamp resolved_at
    }

    INCIDENT ||--|| USERS : reported_by
    INCIDENT ||--|| USERS : resolved_by
```

_Entities: deployments, releases, rollbacks, incidents._

## Web deliverables

- erp-web: production deployment (Next.js 16 App Router on gateway); health check page; feature flag UI; deployment status; incident dashboard links
- customer-mobile/engineer-mobile: EAS builds; store submissions; crash reporting; force-update API lifecycle handling

## Mobile deliverables

- customer-mobile: EAS Build + EAS Submit; store listing; privacy policy; crash reporting; force-update handling
- engineer-mobile: EAS Build + EAS Submit; store listing; privacy policy; crash reporting; force-update handling

## Security & authorization rules

- Containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI
- Production secrets in GitHub Environments / secret manager only; no secrets in code/docs/tests/Dockerfiles/CI; only .env.example with placeholders
- Deployments require approval gates; no direct prod deploys from branches
- Rollback procedures tested; rollback authenticated and audited
- Database migrations run with service role; migration safety verified
- Store submissions: app store compliance (privacy, data collection, account deletion, consent)
- Feature flags gated by permission; no unauthorized flag changes

## Test plan

- UAT test plan: all user journeys across ERP, customer app, engineer app; sign-off criteria
- Pilot: limited customer/engineer cohort; feedback collection; issue triage
- Go-live smoke tests: critical endpoints; auth; contract request; stage submission; purchase request; finance posting
- Rollback test: verify rollback procedure restores previous version
- Database migration test: migration applies cleanly; rollback of migration verified
- Load validation: production-equivalent load; response time thresholds; error rates
- Security validation: pen-test findings remediated; rate limiting; security headers
- Store compliance test: app store guidelines; privacy policy; account deletion; consent

## Acceptance criteria

- Staging/prod IaC operational (Docker Compose prod; Kustomize overlays)
- Release pipeline: CI → staging → prod with promotion gates and rollback
- EAS Build + EAS Submit for both mobile apps; store submissions accepted
- Runbooks: incident response; deployment; rollback; migration; backup/restore; on-call
- Go-live checklist completed and signed off
- UAT completed; pilot executed; sign-off obtained
- Cutover plan documented; post-cutover monitoring in place
- Environment parity dev/staging/prod; secrets in GitHub Environments / secret manager
- Container security: non-root; pinned digests; no latest tags; no curl | sh
- pnpm format:check, lint, typecheck, build pass
- Gate: all release operations tests pass in CI

## Risks & open decisions

| #   | Risk                                                                                 | Mitigation                                                                                                                   |
| --- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | Container security: must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI                                                                                                         | Enforce from P00; CI gate checks; gitleaks + secret scanning; image digests pinned on every push |
| 2   | Release pipeline: failed promotion leaves inconsistent state                         | Promotion gates with approval; rollback procedure tested in staging; runbooks for every failure scenario                     |
| 3   | Store submissions (EAS Build + EAS Submit): app store rejection delays               | Early store guideline review; privacy policy and account deletion ready early; auto-retry with idempotency keys              |
| 4   | PDPL compliance gaps found late                                                      | PDPL review in P14; data processing records maintained from P01; dedicated permission; audited; never logged/analytics       |
| 5   | Open question: cutover/data migration issues                                         | Cutover plan in P15; pilot with limited customer/engineer cohort before full cutover; rollback trigger conditions documented |
| 6   | Open question: accessibility regressions WCAG 2.1 AA                                 | WCAG 2.1 AA checks in P14; RTL reviewed from P01; automated tests + manual review per release                                |

## Definition of done

- Staging/prod IaC operational and verified
- Release pipeline with promotion gates and rollback verified in CI
- EAS Build + EAS Submit for customer-mobile and engineer-mobile; store submissions filed
- Runbooks written and reviewed (incident, deployment, rollback, migration, backup/restore, on-call)
- Go-live checklist completed and signed off
- UAT completed; pilot executed with feedback loop; sign-off criteria met
- Cutover plan documented; post-cutover monitoring configured
- Environment parity verified; secrets only in GitHub Environments / secret manager
- Container security verified (non-root; pinned digests; no latest tags; no curl | sh)
- Gate: all release operations tests pass in CI

## Step breakdown

15.1 Staging/prod IaC (Docker Compose prod; Kustomize overlays)
15.2 Release pipeline (CI → staging → prod; promotion gates; rollback)
15.3 Store submissions (EAS Build + EAS Submit; store listings; compliance)
15.4 Runbooks (incident; deployment; rollback; migration; backup/restore; on-call)
15.5 Go-live checklist
15.6 UAT + pilot
15.7 Cutover plan + post-cutover monitoring
15.8 Environment parity + secrets management
15.9 Container security verification
15.10 Release operations testing and CI gate
