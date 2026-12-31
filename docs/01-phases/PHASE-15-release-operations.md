# PHASE-15: Release & Operations

## Status

PLANNED

## Goal

Release the platform to staging and production and hand it over to operations after a successful pilot.

**Ownership note (P00 vs P15):** P00 lays the infra baseline (local Docker Compose stack, Kustomize scaffolding, Cloudflare DNS scaffolding, CI, app config/force-update, seed tooling, perf budgets). P15 owns production deploy/Kubernetes rollout, DNS cutover, release ops, UAT and pilot, and production handover — no production secrets in the repo (GitHub Environments / secret manager only). No requirement is removed; P00's role is installable/wired baseline infra, P15's role is making it live.

## In scope

- Staging and production infrastructure as code
- Release pipeline: automatic staging, manually approved production, rollback
- Store submissions with EAS Build and Submit and privacy labels
- API lifecycle, forced update and over-the-air update policy
- Runbooks, on-call and go-live checklist
- UAT per role and pilot on real projects behind flags
- Arabic training material
- Data migration rehearsal and final cutover
- Production analytics project for the Customer App

## Out of scope

- New business features
- Faking any external account, contract or provider

## Requirement references

- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: CI, app-config, seed tool
- PHASE-01: identity
- PHASE-13: reporting
- PHASE-14: hardening results

## Layer impact (L1–L5)

- L1 UI: store builds
- L2 API: versioning and deprecation headers
- L3 business: none
- L4 data: import runs
- L5 DB: production migrations with rollback plan

## Backend deliverables

- Deploy manifests and pipeline for all services
- External blockers listed: Apple and Google accounts, domain, cloud account, SMS, e-signature and e-invoice contracts

## Data model

```mermaid
erDiagram
    RELEASE {
        uuid id PK
        string version
        string environment
        string status
        timestamp deployed_at
    }
```

## Web deliverables

- Production deployment of erp-web

## Mobile deliverables

- Signed builds, store listings and staged rollout

## Security & authorization rules

- Production approval required and audited
- No production data in staging
- Seed tools refuse to run in production
- SBOM and image scan on release

## Test plan

- Smoke tests after deploy
- Rollback rehearsal
- Migration rehearsal
- UAT scripts derived from acceptance criteria

## Acceptance criteria

- [ ] Both environments are created from code
- [ ] A production release needs manual approval and a rollback is demonstrated
- [ ] Both apps are accepted by the stores with accurate privacy labels
- [ ] The update policy is exercised with a minimum-version change
- [ ] Runbooks and on-call rota are approved
- [ ] Pilot exit criteria are signed by the owner
- [ ] Arabic training is delivered per role
- [ ] Migration rehearsal reconciles record counts
- [ ] Production analytics is configured without committing its files

## Risks & open decisions

- Owner accounts and provider contracts can block release
- Hosting provider is not decided

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

15.1 Infrastructure and pipeline.
CI: staging deploy and smoke job.

15.2 Rollback and migration rehearsal.
CI: rehearsal jobs.

15.3 Store builds and policies.
CI: EAS build job.

15.4 Runbooks and training.
CI: docs check.

15.5 UAT, pilot and go-live.
CI: release checklist job.
