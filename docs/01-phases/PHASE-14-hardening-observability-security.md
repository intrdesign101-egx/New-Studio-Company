# PHASE-14: Hardening, Observability & Security

## Status

PLANNED

## Goal

Prove the platform is secure, observable, recoverable and fast enough before release.

## In scope

- Threat model review and pen-test checklist
- Rate limiting review on the gateway
- Load tests with k6 against staging and final performance budgets
- Backup and restore drill
- Logs, metrics, traces, alert routing and runbooks
- Dependency, secret, code and image scanning enforcement
- PDPL review of personal data, retention, consent and deletion
- Accessibility review of web and mobile
- Signing-key and encryption-key rotation drill

## Out of scope

- New business features
- External certification

## Requirement references

- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: CI, containers, crash reporting
- PHASE-01: keys and authorization
- PHASE-02: media and notifications
- PHASE-03: employees
- PHASE-04: sales
- PHASE-05: contracts
- PHASE-06: projects
- PHASE-07: engineering
- PHASE-08: procurement
- PHASE-09: finance
- PHASE-10: support
- PHASE-11: Engineer App
- PHASE-12: Customer App
- PHASE-13: reporting

## Layer impact (L1–L5)

- L1 UI: accessibility and error reporting
- L2 API: limits, headers and correlation id
- L3 business: authorization review
- L4 data: retries, timeouts and dead-letter handling
- L5 DB: roles, backups and restore

## Backend deliverables

- Dashboards and alerts for every service
- Fixes for findings in the owning services

## Data model

```mermaid
erDiagram
    FINDING {
        uuid id PK
        string severity
        string status
        string owner
    }
```

## Web deliverables

- Security headers and accessibility fixes

## Mobile deliverables

- Performance and accessibility fixes; personal data scrubbed from crash reports

## Security & authorization rules

- No open high or critical finding at exit without a written owner acceptance
- Secrets only in the secret manager
- Containers run as non-root with pinned digests
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- k6 load tests
- Restore test from backup
- Negative authorization suite across services
- Scans in CI

## Acceptance criteria

- [ ] Every threat has a mitigation or recorded acceptance
- [ ] Rate limits reject excess requests with 429
- [ ] Latency and bundle budgets in NFR.md pass
- [ ] A restore from backup is completed and timed
- [ ] A forced error raises an alert with a runbook
- [ ] Scans run in CI and fail the build on findings
- [ ] Data retention and deletion are verified and flagged for legal counsel
- [ ] Critical screens pass the accessibility checklist
- [ ] Keys rotate without breaking valid sessions

## Risks & open decisions

- Hosting region affects PDPL compliance and is not decided
- Restore objectives need owner approval

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

14.1 Threat model and pen-test checklist.
CI: authorization negative suite.

14.2 Limits, scans and key rotation.
CI: scan jobs and rotation test.

14.3 Observability and runbooks.
CI: alert test.

14.4 Load tests and budgets.
CI: k6 job.

14.5 Backup, privacy and accessibility.
CI: restore and accessibility jobs.
