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

## Out of scope

- Multi-region deployment (Phase 2+)
- Blue/green or canary deployments (Phase 2+)
- Disaster recovery site (Phase 2+)

## Requirement references

- ERP_COMPANY.md: (deployment and operations requirements)
- CUSTOMER_APP.md: (store submission requirements; app store compliance)
- ENGINEER_APP.md: (store submission requirements; app store compliance)
- BOOTSTRAP_PROMPT.md: §7 Step E gate; DEVOPS.md

## Layer impact (L1–L5)

- L1 UI: erp-web: production build; feature flag integration; health check page; error boundary UX; customer-mobile/engineer-mobile: EAS builds; store metadata; crash reporting; force-update handling
- L2 API: health checks; version headers; graceful shutdown; migration-safe deployments
- L3 business: feature flag use cases; migration guardrails; cutover-safe business logic
- L4 data: migration adapters; backup/restore adapters; health check adapters
- L5 db: migration files; roles; seed data; backup metadata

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
- Step breakdown completed and verified:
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
