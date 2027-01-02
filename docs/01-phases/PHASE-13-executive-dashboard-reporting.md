# PHASE-13: Executive Dashboard & Reporting

## Status

PLANNED

## Goal

Deliver the `reporting` service with read models fed by events and the eight executive dashboard blocks in erp-web.

## In scope

- Executive overview of projects, units, contracts, revenue, expenses and department indicators (EGP pounds decimal strings, numeric(19,4) per ADR-0013; rounding rules in packages/contracts)
- Financial monitoring
- Project and execution monitoring
- Employee and department monitoring
- Sales and customer monitoring
- Approvals and decisions center
- Alerts and risk center
- Daily, weekly and monthly reports with period comparison and export by permission

## Out of scope

- Reading another service's database
- Editing source data from reports
- Mobile dashboard for the owner

## Requirement references

- ERP_COMPANY.md: §9 (لوحة القيادة العامة)

## Depends on

- PHASE-00: monorepo and CI
- PHASE-01: roles and permissions
- PHASE-02: approvals, PDF rendering
- PHASE-03: employees
- PHASE-04: sales data
- PHASE-05: contracts
- PHASE-06: projects
- PHASE-07: quality and progress
- PHASE-08: purchases
- PHASE-09: finance
- PHASE-10: tickets and SLA

## Layer impact (L1–L5)

- L1 UI: erp-web dashboard
- L2 API: read-only endpoints with permission checks
- L3 business: indicator and alert rules
- L4 data: idempotent event consumers and read models
- L5 DB: `reporting_db` migrations

## Backend deliverables

- Read models built only from published events and rebuildable
- Endpoints per dashboard block with freshness timestamp
- Approve actions are forwarded to the owning service

## Data model

```mermaid
erDiagram
    KPI_SNAPSHOT {
        uuid id PK
        uuid tenant_id
        string block
        numeric(19,4) value
        date period
        timestamp updated_at
    }
    RISK_ALERT {
        uuid id PK
        uuid project_id
        string type
        string status
        timestamp raised_at
    }
    PROCESSED_EVENT {
        uuid id PK
        timestamp processed_at
    }
```

## Web deliverables

- Eight dashboard blocks with drill-down, filters and export

## Mobile deliverables

- None.

## Security & authorization rules

- Access for Company Owner, and Super Admin only when delegated
- Export requires its own permission and is audited
- Every endpoint has negative authorization tests

## Test plan

- Consumer idempotency and replay tests
- Reconciliation against source totals
- Authorization tests per block
- Arabic PDF visual-regression test
- Playwright dashboard test

## Acceptance criteria

- [ ] Overview totals reconcile with source services
- [ ] Receivables, debts, project cost, profitability, unusual expenses and budget variance are shown
- [ ] Project and unit status, progress, delayed stages, team performance and rework are shown
- [ ] Employee distribution, productivity and overdue tasks respect visibility permissions
- [ ] Leads, conversion, representative performance, new contract value and SLA complaints are shown
- [ ] Pending approvals are listed and acted on through the owning service
- [ ] Budget overrun, delay, unusual expense, repeated quality issues, late collection and rising complaints raise alerts
- [ ] Reports compare periods and export only for permitted users

## Risks & open decisions

- Thresholds for unusual expense and repeated issues are not defined
- Performance indicator formulas need owner approval

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

13.1 Read models and consumers.
CI: idempotency and replay tests.

13.2 Overview, financial and project blocks.
CI: reconciliation tests.

13.3 HR and sales blocks.
CI: permission tests.

13.4 Approvals and alerts.
CI: alert rule tests.

13.5 Reports, export and erp-web.
CI: PDF and Playwright tests.
