# PHASE-13: Executive Dashboard & Reporting

## Status

PLANNED

## Goal

Build the reporting and dashboard system: read models for executive and project dashboards, ERP dashboard blocks 1–8, export functionality by permission, and per-project/customer financial and progress reporting. This phase provides visibility into all platform data for management and customers.

## In scope

- Reporting service: read models (materialized views / denormalized tables) for dashboards; data aggregation from all services; event-driven updates via RabbitMQ outbox consumers
- ERP dashboard blocks 1–8: (1) Project overview & progress; (2) Financial summary (P&L, cash flow); (3) Procurement spend by project; (4) Engineer workload & assignments; (5) Support tickets & SLA; (6) Warranty & maintenance; (7) Contract status & activations; (8) Stage completion & quality metrics
- Export by permission: CSV/Excel export of dashboard data; role-based export permissions; audit log of exports
- Per-project reporting: project financial breakdown; stage progress; procurement spend; engineer assignments; support history
- Customer-facing dashboard (via Customer App API): project progress (approved stages only); costs & payments (no internal costs/profit); documents; warranty status; appointment history
- Date range picker; period comparison; filtering by project/customer/engineer
- Scheduled reports: email delivery of dashboard snapshots; report scheduling per user preference

## Out of scope

- Advanced BI/analytics platform integration (Tableau/PowerBI) — export only
- Predictive analytics / ML forecasting (Phase 2+)
- Real-time streaming dashboards (polling-based refresh only)
- Custom report builder (predefined blocks only)

## Requirement references

- ERP_COMPANY.md: §9 (Dashboard — blocks 1–8)
- CUSTOMER_APP.md: §1 (Home Dashboard — progress, costs, documents)
- ENGINEER_APP.md: §2 (Engineer Dashboard — workload, tasks)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — dashboard data isolation), §7 Step E gate

## Depends on

- P00 (foundation: project structure, monorepo, workspace layout)
- P01 (identity/access/tenancy: users, roles, authN/authZ)
- P06 (projects/properties/units: project data for dashboards)
- P08 (procurement: spend data for procurement dashboard block)
- P09 (finance/accounting: P&L, cash flow data for financial dashboard block)
- P10 (support/warranty/maintenance: ticket/SLA data for support dashboard block)

## Layer impact (L1–L5)

- L1 UI: erp-web: dashboard blocks 1–8; export UI (CSV/Excel); date range picker; period comparison; filter controls; scheduled reports UI; customer dashboard (via customer app screens)
  - customer-mobile: home dashboard with progress (approved stages only); costs & payments (masked internal); documents; warranty status; appointment history
  - engineer-mobile: engineer dashboard with workload; assigned tasks; stage progress; purchase request status
- L2 API: reporting service API endpoints (dashboard data, exports, scheduled reports); DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware; no business logic.
- L3 business: reporting use cases (dashboard data aggregation, export generation, scheduled report delivery). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: reporting repos (read models: project_dashboard_read, financial_dashboard_read, procurement_dashboard_read, engineer_dashboard_read, support_dashboard_read, contract_dashboard_read, quality_dashboard_read); export generation (CSV/Excel); scheduled report storage.
- L5 db: read model tables (denormalized, event-updated); export_jobs table (id, user_id FK, export_type, status, file_url, created_at, completed_at); scheduled_reports table (id, user_id FK, report_type, frequency, next_run, last_run, created_at, updated_at)

## Backend deliverables

- reporting service (via gateway): NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis/Postgres/RabbitMQ)
  - GET /reporting/dashboard/project-overview → return project overview & progress (query: project_id, date_range; authz: project owner/team/admin)
  - GET /reporting/dashboard/financial-summary → return P&L, cash flow (query: period, date_range; authz: finance/admin roles only)
  - GET /reporting/dashboard/procurement-spend → return procurement spend by project (query: project_id; authz: project owner/team/admin)
  - GET /reporting/dashboard/engineer-workload → return engineer workload & assignments (query: engineer_id; authz: engineer self or admin)
  - GET /reporting/dashboard/support-sla → return support tickets & SLA metrics (query: date_range; authz: support/admin roles)
  - GET /reporting/dashboard/warranty-maintenance → return warranty & maintenance metrics (query: date_range; authz: support/admin roles)
  - GET /reporting/dashboard/contract-status → return contract status & activations (query: customer_id; authz: own customer/admin)
  - GET /reporting/dashboard/stage-quality → return stage completion & quality metrics (query: project_id; authz: project owner/team/admin)
  - GET /reporting/exports → list own exports (query: status; authz: own user)
  - POST /reporting/exports → create export job (body: { export_type, filters, idempotency_key }); idempotency key prevents duplicates; authz: role-based export permission
  - GET /reporting/exports/:id → return export job + signed URL (authz: own export job)
  - GET /reporting/scheduled-reports → list own scheduled reports (query: report_type; authz: own user)
  - POST /reporting/scheduled-reports → create scheduled report (body: { report_type, frequency, idempotency_key }); authz: own user
  - PATCH /reporting/scheduled-reports/:id → update scheduled report (body: { frequency, next_run }); authz: own user
  - DELETE /reporting/scheduled-reports/:id → delete scheduled report; authz: own user
  - GET /reporting/customer-dashboard → return customer-facing dashboard (query: customer_id; authz: own customer only; progress approved stages only; no internal costs/profit)
  - POST /reporting/read-models/refresh → trigger read model refresh (internal/engineer-manager auth only)

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    PROJECT_DASHBOARD_READ {
        uuid project_id PK
        varchar project_name
        varchar customer_name
        varchar status
        int total_stages
        int approved_stages
        numeric progress_percent
        numeric budget_allocated
        numeric budget_spent
        timestamp updated_at
    }

    FINANCIAL_DASHBOARD_READ {
        uuid id PK
        varchar period
        numeric revenue
        numeric expenses
        numeric profit
        numeric vat_collected
        numeric vat_paid
        timestamp updated_at
    }

    PROCUREMENT_DASHBOARD_READ {
        uuid id PK
        uuid project_id FK
        numeric total_spend
        int po_count
        int pending_po
        int approved_po
        timestamp updated_at
    }

    ENGINEER_DASHBOARD_READ {
        uuid engineer_id PK
        varchar engineer_name
        int assigned_projects
        int active_tasks
        int completed_tasks
        int pending_submissions
        timestamp updated_at
    }

    SUPPORT_DASHBOARD_READ {
        uuid id PK
        varchar period
        int open_tickets
        int resolved_tickets
        int avg_resolution_hours
        int sla_breaches
        timestamp updated_at
    }

    EXPORT_JOB {
        uuid id PK
        uuid user_id FK
        varchar export_type
        varchar status "enum: pending/completed/failed"
        varchar file_url
        timestamp created_at
        timestamp completed_at
    }

    SCHEDULED_REPORT {
        uuid id PK
        uuid user_id FK
        varchar report_type
        varchar frequency "enum: daily/weekly/monthly"
        datetime next_run
        timestamp last_run
        timestamp created_at
        timestamp updated_at
    }
```

*Entities: project_dashboard_read (denormalized project view), financial_dashboard_read (period financials), procurement_dashboard_read (spend per project), engineer_dashboard_read (workload per engineer), support_dashboard_read (ticket/SLA metrics), export_jobs (export tracking), scheduled_reports (recurring report delivery).

## Web deliverables

- erp-web:
  - Dashboard blocks 1–8 with real-time data (polling refresh)
  - Export UI: CSV/Excel export with role-based permissions; export history
  - Date range picker; period comparison (current vs previous period)
  - Filter controls: by project, customer, engineer, date range
  - Scheduled reports UI: create/edit/delete scheduled reports; delivery status
  - Customer dashboard screens (via customer app): progress, costs, documents, warranty, appointments
  - Engineer dashboard screens (via engineer app): workload, tasks, stage progress

## Mobile deliverables

- customer-mobile: home dashboard with progress (approved stages only); costs & payments (masked internal costs/profit per domain rules); documents; warranty status; appointment history
- engineer-mobile: engineer dashboard with workload; assigned tasks; stage progress; purchase request status

## Security & authorization rules

- Dashboard data isolation: customers see only their own project/contract/unit data; engineers see only assigned projects/units/tasks; managers see their team's data; admins see all
- Export by permission: only authorized roles can export; audit log of all exports (who, what, when)
- Financial data: internal costs/profit hidden from customers and engineers; visible only to finance/admin roles
- No CORS: * with credentials; no disabled TLS verification; containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI
- Export files: time-limited signed URLs; access controlled by authz

## Test plan

- Dashboard data aggregation tests: correct totals across all services; event-driven updates; read model consistency
- Export tests: CSV/Excel generation; role-based export permission; audit log entry; signed URL expiry
- Scheduled report tests: frequency calculation; next_run calculation; delivery status; failure handling
- Cross-tenant tests: customer → other customer's dashboard → 403; engineer → unassigned project data → 403; customer → financial export → 403
- Progress % tests: approved stages only; excludes blocked/submitted/changes requested/rejected
- Export permission tests: each shown to fail when export permission removed

## Acceptance criteria

- ERP dashboard blocks 1–8 operational with aggregated data
- Export by permission: CSV/Excel with role-based access and audit log
- Customer-facing dashboard: progress (approved stages only), costs & payments (no internal costs/profit), documents, warranty, appointments
- Scheduled reports: frequency-based delivery with status tracking
- pnpm format:check, lint, typecheck, build pass for reporting-related packages
- Gate: all reporting tests pass in CI
- Cross-tenant isolation verified: customer → other customer's dashboard → 403; engineer → unassigned project data → 403; customer → financial export → 403

## Risks & open decisions

| #   | Risk                                                                               | Mitigation                                                                                                                                                                              |
| --- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Dashboard data isolation: customer sees only own data; engineer sees only assigned | Server-side ownership checks on every dashboard endpoint; tenancy enforced at DB level; no client-chosen tenantId/customerId; UI hiding is not enough — permissions enforced in backend |
| 2   | Export functionality: ensure no internal costs/profit leaked in exports            | Export filtered per user role/tenancy; data masking in export; audit log on every export; correlation id on each export request                                                         |
| 3   | Scheduled reports: data freshness and frequency                                    | Define per ADR; tested; scheduler runs per configured frequency; missed run audited; eng-manager notified on failure                                                                    |
| 4   | Open question: customer-facing vs engineer-facing data scope                       | Define per endpoint; customer sees only contract/unit/ticket data; engineer sees only assigned projects/units; no cross-tenant data                                                     |
| 5   | Open question: dashboard refresh frequency                                         | Define per ADR-0017; tested; default: real-time for engineer, scheduled for customer                                                                                                    |

## Definition of done

- Reporting service typechecks/builds green (TS strict, no errors)
- Dashboard blocks 1–8 verified end-to-end in CI (data aggregation from all services)
- Export by permission verified (CSV/Excel; role-based; audit log)
- Customer dashboard verified (no internal costs/profit; approved stages only)
- Engineer dashboard verified (workload; tasks; stage progress)
- Scheduled reports verified (frequency; delivery; failure handling)
- Gate: all reporting tests pass in CI

## Step breakdown

13.1 Build reporting service with read models
13.2 Implement ERP dashboard blocks 1–8
13.3 Build export functionality (CSV/Excel) by permission
13.4 Build customer-facing dashboard data
13.5 Build engineer-facing dashboard data
13.6 Implement scheduled reports with delivery tracking
13.7 Build erp-web dashboard UI (blocks 1–8, export, filters, scheduled reports)
13.8 Build customer-mobile dashboard screens
13.9 Build engineer-mobile dashboard screens
13.10 Write reporting test suite
