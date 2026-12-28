# Non-Functional Requirements (NFR)

## Availability

- **Target uptime**: 99.9% (excluding planned maintenance windows) (assumption - validate with owner).
- **Maintenance window**: agreed in advance and announced; deploy policy is expand/contract with no downtime (DEVOPS.md) (assumption - validate with owner).
- **Health endpoints**: every service answers `/health/live` (process up) and `/health/ready` (dependencies reachable) separately; liveness vs readiness failures are handled differently by the orchestrator.
- **Graceful degradation**: non-critical features (analytics, dashboards) must not block core flows (contract request, stage submission, stage approval).

## Latency Budgets

All numbers below are (assumption - validate with owner). Enforcement status is stated per budget.

### Web (Core Web Vitals)

| Metric            | Budget (Good threshold)              | Enforcement                         | Status                                                                                      |
| ----------------- | ------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------- |
| LCP               | < 2.5s                               | Lighthouse CI / Playwright perf job | Not yet implemented (P0: CI jobs + baseline budgets; each UI phase keeps green; P14: final) |
| INP               | < 200ms                              | Lighthouse CI                       | Not yet implemented (P0 baseline; P14 final)                                                |
| CLS               | < 0.1                                | Lighthouse CI                       | Not yet implemented (P0 baseline; P14 final)                                                |
| TBT               | < 200ms                              | Lighthouse CI                       | Not yet implemented (P0 baseline; P14 final)                                                |
| Per-route JS size | budget per route (defined per route) | `size-limit` / bundle analyzer      | Not yet implemented (P0 baseline; P14 final)                                                |

### Mobile (Expo)

| Metric      | Budget                                    | Enforcement                   | Status                                                                            |
| ----------- | ----------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------- |
| Cold start  | < 3s on reference device/emulator profile | Measured in CI where feasible | Not yet implemented (P0 baseline; P14 final; mark NOT VERIFIED if not measurable) |
| Bundle size | budget from `expo export` output          | CI check on `expo export`     | Not yet implemented (P0 baseline; P14 final)                                      |

### API

| Endpoint group                       | p95 latency budget | Enforcement              | Status                                                    |
| ------------------------------------ | ------------------ | ------------------------ | --------------------------------------------------------- |
| Read operations                      | < 200ms            | k6 in CI against staging | Not yet implemented (P0 baseline; P14 k6 + final budgets) |
| Write operations                     | < 500ms            | k6 in CI against staging | Not yet implemented (P0 baseline; P14 final)              |
| Search endpoints (Arabic normalised) | < 500ms            | k6 in CI against staging | Not yet implemented (P0 baseline; P14 final)              |
| PDF generation (contracts, invoices) | < 5s               | k6 in CI against staging | Not yet implemented (P0 baseline; P14 final)              |

## Performance Budgets — Break-Build Rule

- A budget breach **fails the build** (§2.5 #11).
- Raising a budget requires an ADR (§2.5 #11) — never silent.
- Mobile cold-start that cannot be measured in CI is marked `NOT VERIFIED` rather than silently skipped.

## Scale Assumptions (Validate with owner)

- ~100 staff users (ERP).
- ~5,000 customers (Mobile).
- ~500 concurrent sessions peak.
- ~1,000 active projects/units.
- All figures above are (assumption - validate with owner).

## Data Retention

PDPL Law 151/2020 applicability must be confirmed with legal counsel ("verify with counsel") before production. Retention periods are likewise confirmed with counsel; unspecified periods are recorded as TBD, not invented. Account deletion (Customer App) is implemented as a backend workflow: request → verification → anonymisation/erasure of personal data while retaining legally required records (contracts, invoices, audit) under this schedule (§2.5 #3).

| Data type                                   | Retention                          | Notes                                                                |
| ------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------- |
| Personal data (name, phone, email, address) | TBD (verify with counsel)          | Deleted/anonymised on account deletion except where legally required |
| National ID (field-encrypted)               | TBD (verify with counsel)          | Collected only where a requirement needs it; default do not collect  |
| Contracts                                   | Retain per legal requirement (TBD) | Retained for legal/compliance even after account deletion            |
| Invoices / financial records                | Retain per legal requirement (TBD) | Finance double-entry; append-only                                    |
| Audit logs                                  | Retain per legal requirement (TBD) | Append-only; users cannot edit or delete history                     |
| Application logs / traces                   | TBD (verify with counsel)          | Must not contain PII, tokens, or national IDs                        |
| Backups                                     | Per RPO/RTO below                  | Tested restore is a Phase 15 deliverable                             |
| Soft-deleted files (media)                  | Retain until retention expires     | Object kept for audit                                                |

## RPO / RTO (matches DEVOPS.md)

- **RPO (Recovery Point Objective)**: 15 minutes (assumption - validate with owner).
- **RTO (Recovery Time Objective)**: 1 hour (assumption - validate with owner).
- Backup schedule and tested restore is a Phase 15 deliverable; not yet implemented.

## Open Decisions & Assumptions

- All numbers in this document are (assumption - validate with owner) until confirmed.
- PDPL Law 151/2020 retention periods and cross-border transfer rules: verify with counsel (SECURITY.md).
- Hosting/cloud provider undecided; data residency (Egypt) must be considered (DEVOPS.md).
- Performance budgets are enforced in CI per §2.5 #11; raising any budget requires an ADR.
