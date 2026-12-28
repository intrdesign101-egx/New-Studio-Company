# Services Specification

## Service Catalog

~11 bounded contexts as services under `services/<name>/`, each with its own PostgreSQL database and role (`services/<name>/db/`). Sync calls only via typed REST clients through `packages/api-client`; async via RabbitMQ outbox + idempotent consumers. A service never reads another service's DB; cross-service state flows through events.

| Service         | Bounded Context   | Database           | Responsibilities                                                                                                                                                                                         | Public API groups                                                                                                                                     | Events published / consumed                                                                                                                                                                                                 | Phase introduced                                                       | Merge/split notes                                                                                                                                                                |
| --------------- | ----------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gateway`       | Edge Routing      | None               | Auth validation (JWT/JWKS), rate limiting, proxying/aggregation to services, `/health`, CORS, security headers                                                                                           | `GET /health`, `GET /v1/app-config`, proxy routes to identity/org/sales/projects/procurement/finance/support/notifications/media/reporting            | Published: none. Consumed: none.                                                                                                                                                                                            | P0 (skeleton, health only), P1 (JWT verification, routing, rate limit) | Candidate to merge into `identity` if team is small; criteria: single deployable unit, same DB role boundary. Split: >2 engineers on routing vs auth, or distinct scaling needs. |
| `identity`      | AuthN & Users     | `identity_db`      | User accounts, JWT signing + JWKS rotation, sessions/devices, password reset, MFA hook, tenant model, audit log                                                                                          | `POST /v1/auth/*` (login, logout, refresh, password-reset), `GET /v1/users/me`, `GET /.well-known/jwks.json`, admin under `/v1/admin/*`               | Published: `identity.user.created/updated/deleted`, `identity.session.created/revoked`. Consumed: none.                                                                                                                     | P0 (skeleton), P1 (full accounts/sessions/JWKS/audit)                  | Do not merge — authN is a hard boundary. Split only if key management moves to a dedicated KMS service (open decision, ADR-0021).                                                |
| `org`           | HR & Org          | `org_db`           | Employees, departments, managers, skills, project assignments, leave/attendance (flagged)                                                                                                                | `GET/POST/PATCH /v1/employees`, `/v1/departments`, `/v1/skills`, `/v1/assignments`, `/v1/leave/*` (flagged), `/v1/attendance/*` (flagged)             | Published: `org.employee.created/updated/deactivated`, `org.assignment.created/changed`, `org.leave.requested/approved/rejected`. Consumed: `projects.project.*` (deassign from archived projects).                         | P3                                                                     | Merge candidate with `sales` if team small. Split: headcount module grows to payroll/benefits scope.                                                                             |
| `sales`         | CRM & Contracts   | `sales_db`         | Leads, customers, quotes + versions, contracts + change log, Customer Activation (ownership verification → link user to contract)                                                                        | `GET/POST/PATCH /v1/leads`, `/v1/customers`, `/v1/quotes`, `/v1/contracts`, `/v1/activations`, `/v1/contract-requests` (inbound from Customer App)    | Published: `sales.lead.created`, `sales.customer.created`, `sales.quote.created/approved`, `sales.contract.created/signed`, `sales.activation.completed`. Consumed: `projects.project.created`, `identity.customer.signup`. | P4 (leads/customers), P5 (quotes/contracts/activation)                 | Merge candidate with `org`. Split: CRM grows beyond lead/quote/contract lifecycle (e.g. marketing campaigns).                                                                    |
| `projects`      | Core Operations   | `projects_db`      | Projects, properties, units, rooms (stable Room ID), stage templates, schedule, budget, tasks, assignments, change orders, 3D node mapping, stage state machine, checklists, site reports                | `GET/POST/PATCH /v1/projects`, `/v1/units`, `/v1/rooms`, `/v1/stages`, `/v1/tasks`, `/v1/reports`, `/v1/drawings`, `/v1/3d/*` (engineer-scoped reads) | Published: `projects.project/unit.created`, `projects.stage.submitted/approved/rejected/reopened`, `projects.task.assigned`. Consumed: `sales.contract.created`, `org.employee.deactivated`.                                | P6 (part 1), P7 (part 2)                                               | Core service — do not merge. Split only if 3D/rendering concerns move into `media` (they already do).                                                                            |
| `procurement`   | Purchasing        | `procurement_db`   | Purchase requests (engineer-created), review, supplier quote comparison, approval by financial limits, invoices/receipts, expense linking project/room/stage. **No inventory/warehouse module**          | `GET/POST/PATCH /v1/purchase-requests`, `/v1/suppliers`, `/v1/quotes`, `/v1/approvals`, `/v1/expenses`                                                | Published: `procurement.request.created/approved/rejected`, `procurement.invoice.created`. Consumed: `projects.stage.approved`, `finance.payment.recorded`.                                                                 | P8                                                                     | Merge candidate with `finance` if team small. Split: supplier catalog/quote workflow grows complex.                                                                              |
| `finance`       | Accounting        | `finance_db`       | Chart of accounts, GL, double-entry journal, AR/AP, invoices, collections, payments, supplier accounts, project cost, P&L, cash flow, financial audit trail, ETA e-invoice adapter interface             | `GET/POST/PATCH /v1/accounts`, `/v1/journal-entries`, `/v1/invoices`, `/v1/payments`, `/v1/collections`, `/v1/reports/p-l`, `/v1/reports/cash-flow`   | Published: `finance.journal_entry.posted`, `finance.invoice.created`, `finance.payment.recorded`. Consumed: `procurement.invoice.created`, `sales.contract.signed`, `projects.stage.approved`.                              | P9                                                                     | Merge candidate with `procurement`. Split: multi-entity consolidation or complex tax rules.                                                                                      |
| `support`       | Customer Service  | `support_db`       | Tickets + SLA + escalation + messages + attachments, handover (readiness, checklist, defects, acceptance, e-sign decision), warranty, maintenance requests/visits, appointments with conflict prevention | `GET/POST/PATCH /v1/tickets`, `/v1/handover`, `/v1/warranties`, `/v1/maintenance`, `/v1/appointments`                                                 | Published: `support.ticket.created/escalated`, `support.handover.completed`, `support.defect.created`. Consumed: `projects.stage.approved`, `projects.project.completed`.                                                   | P10                                                                    | Standalone; merge only if ticket volume low (candidate with `sales` for CRM adjacency).                                                                                          |
| `notifications` | Messaging         | `notifications_db` | Push (FCM/APNs via Expo), email, SMS adapters, delivery log, retries, preferences. Templates per locale (ar/en)                                                                                          | `POST /v1/notifications/send`, `GET/POST /v1/preferences`, `GET /v1/delivery-log` (internal/admin)                                                    | Published: `notification.delivered/failed/read`. Consumed: all service events (outbox fan-out → templates → delivery).                                                                                                      | P2                                                                     | Standalone infra-adjacent service. Do not merge.                                                                                                                                 |
| `media`         | Files & Rendering | `media_db`         | S3-compatible uploads (keeping originals), compression, signed URLs, per-resource authz, PDF rendering (Arabic shaping/bidi, embedded fonts), visual-regression baseline tests                           | `POST /v1/uploads`, `GET /v1/files/:id`, `GET /v1/signed-url/:id`, `POST /v1/render/pdf`                                                              | Published: `media.file.uploaded/deleted`, `media.pdf.rendered`. Consumed: none (files referenced by stable ID).                                                                                                             | P2                                                                     | Standalone. Split: rendering load justifies dedicated worker pool (open decision).                                                                                               |
| `reporting`     | Analytics         | `reporting_db`     | Read models fed by events; ERP dashboard blocks 1–8, executive dashboard, exports by permission                                                                                                          | `GET /v1/dashboards/*`, `/v1/exports/*`, `/v1/reports/*`                                                                                              | Published: none. Consumed: all service events (to rebuild read models).                                                                                                                                                     | P13                                                                    | Standalone; merge candidate with `support` if dashboard scope is small.                                                                                                          |

## Per-Service Detail

### `gateway`

- **Responsibility:** Cloudflare edge → NestJS/Fastify entry point. JWT verification via identity JWKS, rate limiting, routing/aggregation per client, CORS, security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors), `/health`.
- **Owned data:** None (stateless edge routing service).
- **Public API groups:** `GET /health`, `GET /v1/app-config` (mobile app-config with min/recommended versions + maintenance mode), proxy routes to identity/org/sales/projects/procurement/finance/support/notifications/media/reporting.
- **Events published:** none (it forwards; services publish their own). Events consumed: none.
- **Phase introduced:** P0 (skeleton, health only), P1 (JWT verification, routing, rate limit).
- **Merge/split:** Candidate to merge into `identity` if team is small; criteria: single deployable unit, same DB role boundary. Split criteria: >2 engineers on routing vs auth concerns, or distinct scaling needs.

### `identity`

- **Responsibility:** AuthN for all three products. Company-created staff accounts + self-signup customers, login/logout/sessions/devices, password reset, MFA hook, tenant model, canonical role × permission matrix (incl. Worker/Site Supervisor), assignment-scoped authz library, audit log, JWT signing + JWKS rotation (kid, 90-day rotation with overlap window), refresh-token rotation + reuse detection.
- **Owned data:** `users`, `sessions`, `devices`, `refresh_tokens` (hashed), `tenants`, `roles`, `permissions`, `role_permissions`, `user_roles`, `audit_log`, `outbox`, `idempotency_keys`.
- **Public API groups:** `POST /v1/auth/*` (login, logout, refresh, password-reset), `GET /v1/users/me`, `GET /.well-known/jwks.json`, admin user/role management under `/v1/admin/*`.
- **Events published:** `identity.user.created`, `identity.user.updated`, `identity.user.deleted`, `identity.session.created`, `identity.session.revoked`. Consumed: none.
- **Phase introduced:** P0 (skeleton), P1 (full accounts/sessions/JWKS/audit).
- **Merge/split:** Do not merge — authN is a hard boundary. Split only if key management moves to a dedicated KMS service (open decision, ADR-0021).

### `org`

- **Responsibility:** HR & organization. Employees, departments, managers, skills, project assignments, leave/attendance (feature-flagged, optional per ERP §1), HR web UI; source of profile data shown in ENG §21.
- **Owned data:** `employees`, `departments`, `managers`, `skills`, `employee_skills`, `project_assignments`, `leave_requests`, `attendance_records`, `outbox`, `idempotency_keys`.
- **Public API groups:** `GET/POST/PATCH /v1/employees`, `/v1/departments`, `/v1/skills`, `/v1/assignments`, `/v1/leave/*` (flagged), `/v1/attendance/*` (flagged).
- **Events published:** `org.employee.created/updated/deactivated`, `org.assignment.created/changed`, `org.leave.requested/approved/rejected`. Consumed: `projects.project.*` (to deassign employees from archived projects).
- **Phase introduced:** P3.
- **Merge/split:** Merge candidate with `sales` if team is small (both are people/CRM-adjacent). Split criteria: headcount module grows to payroll/benefits scope.

### `sales`

- **Responsibility:** CRM & contracts. Leads, customers, assignment to reps, calls/meetings log, pipeline, source, conversion metrics, commission entity; quotes + templates + versions + approvals; contracts + change log; e-signature adapter interface (provider undecided); contract↔customer↔project↔units link; Customer Activation (ownership verification → link user to contract); inbound lead from Customer App contract request.
- **Owned data:** `leads`, `customers`, `customer_reps`, `calls_meetings`, `quotes`, `quote_versions`, `contracts`, `contract_change_log`, `contract_units`, `customer_activations`, `commissions`, `outbox`, `idempotency_keys`.
- **Public API groups:** `GET/POST/PATCH /v1/leads`, `/v1/customers`, `/v1/quotes`, `/v1/contracts`, `/v1/activations`, `/v1/contract-requests` (inbound from Customer App).
- **Events published:** `sales.lead.created`, `sales.customer.created`, `sales.quote.created/approved`, `sales.contract.created/signed`, `sales.activation.completed`. Consumed: `projects.project.created` (to link contract→project→units), `identity.customer.signup` (to match lead).
- **Phase introduced:** P4 (leads/customers), P5 (quotes/contracts/activation).
- **Merge/split:** Merge candidate with `org` (people adjacency). Split criteria: CRM grows beyond lead/quote/contract lifecycle (e.g. marketing campaigns).

### `projects`

- **Responsibility:** Core operations. Project creation from approved contract, properties, units, rooms with **stable Room ID**, configurable stage templates, schedule, budget, tasks, assignments, change orders, 3D node mapping, stage state machine (Assigned → In Progress → Blocked → Submitted → Changes Requested → Approved → Rejected), checklists + mandatory-requirement gate, 7 site-report types, typed measurements, photos, versioned submissions, review/approve/reject/changes, formal reopen, issues & rework, drawings with versions, work history; progress calculation from approved stages only; engineer-scoped read APIs.
- **Owned data:** `projects`, `properties`, `units`, `rooms`, `stage_templates`, `stages`, `stage_checklists`, `stage_submissions`, `tasks`, `task_assignments`, `change_orders`, `site_reports`, `measurements`, `photos`, `drawings`, `drawing_versions`, `room_3d_nodes`, `issues`, `rework`, `outbox`, `idempotency_keys`.
- **Public API groups:** `GET/POST/PATCH /v1/projects`, `/v1/units`, `/v1/rooms`, `/v1/stages`, `/v1/tasks`, `/v1/reports`, `/v1/drawings`, `/v1/3d/*` (engineer-scoped reads).
- **Events published:** `projects.project.created`, `projects.unit.created`, `projects.stage.submitted`, `projects.stage.approved`, `projects.stage.rejected`, `projects.stage.reopened`, `projects.task.assigned`. Consumed: `sales.contract.created` (create project from approved contract), `org.employee.deactivated` (reassign tasks).
- **Phase introduced:** P6 (part 1: project/unit/room/stage template), P7 (part 2: stage state machine, reports, 3D mapping).
- **Merge/split:** Core service — do not merge. Split only if 3D/rendering concerns move into `media` (they already do: `media` owns rendering, `projects` owns the Room ID → node mapping).

### `procurement`

- **Responsibility:** Purchasing, project-based only (no inventory/warehouse module). Purchase requests (engineer-created), review, supplier quote comparison, approval by financial limits, invoices/receipts, expense linking project/room/stage.
- **Owned data:** `purchase_requests`, `purchase_request_items`, `suppliers`, `supplier_quotes`, `quote_comparisons`, `approvals`, `procurement_invoices`, `receipts`, `expense_links`, `outbox`, `idempotency_keys`.
- **Public API groups:** `GET/POST/PATCH /v1/purchase-requests`, `/v1/suppliers`, `/v1/quotes`, `/v1/approvals`, `/v1/expenses`.
- **Events published:** `procurement.request.created`, `procurement.request.approved`, `procurement.request.rejected`, `procurement.invoice.created`. Consumed: `projects.stage.approved` (may unlock purchasing for a stage), `finance.payment.recorded` (link invoice to payment).
- **Phase introduced:** P8.
- **Merge/split:** Merge candidate with `finance` if team is small (both money-adjacent). Split criteria: supplier catalog/quote workflow grows complex.

### `finance`

- **Responsibility:** Accounting. Chart of accounts, GL, double-entry journal, AR/AP, invoices, collections, payments, supplier accounts, project cost, P&L, cash flow, financial audit trail, ETA e-invoice adapter interface, customer-visible financial projection (CUS §4). Purchase Request/Order is not an accounting expense; expense recognised on invoice/accrual.
- **Owned data:** `chart_of_accounts`, `journal_entries`, `journal_lines`, `invoices`, `invoice_lines`, `payments`, `collections`, `supplier_accounts`, `project_costs`, `audit_trail`, `outbox`, `idempotency_keys`.
- **Public API groups:** `GET/POST/PATCH /v1/accounts`, `/v1/journal-entries`, `/v1/invoices`, `/v1/payments`, `/v1/collections`, `/v1/reports/p-l`, `/v1/reports/cash-flow`.
- **Events published:** `finance.journal_entry.posted`, `finance.invoice.created`, `finance.payment.recorded`. Consumed: `procurement.invoice.created` (create AP invoice), `sales.contract.signed` (may create AR invoice), `projects.stage.approved` (project cost accrual trigger).
- **Phase introduced:** P9.
- **Merge/split:** Merge candidate with `procurement`. Split criteria: multi-entity consolidation or complex tax rules.

### `support`

- **Responsibility:** Customer service. Tickets + SLA + escalation + messages + attachments; handover (readiness approval, checklist, defects, customer acceptance, e-sign decision); warranty; maintenance requests/visits; appointments with conflict prevention.
- **Owned data:** `tickets`, `ticket_messages`, `ticket_attachments`, `sla_policies`, `escalations`, `handovers`, `handover_checklists`, `defects`, `warranties`, `maintenance_requests`, `maintenance_visits`, `appointments`, `outbox`, `idempotency_keys`.
- **Public API groups:** `GET/POST/PATCH /v1/tickets`, `/v1/handover`, `/v1/warranties`, `/v1/maintenance`, `/v1/appointments`.
- **Events published:** `support.ticket.created`, `support.ticket.escalated`, `support.handover.completed`, `support.defect.created`. Consumed: `projects.stage.approved` (handover eligibility), `projects.project.completed` (warranty start).
- **Phase introduced:** P10.
- **Merge/split:** Standalone; merge only if ticket volume is low (candidate with `sales` for CRM adjacency).

### `notifications`

- **Responsibility:** Messaging. Push (FCM/APNs via Expo), email, SMS adapters, delivery log, retries, preferences. Templates per locale (ar/en), delivery status tracking.
- **Owned data:** `notification_templates`, `preferences`, `delivery_log`, `outbox`, `idempotency_keys`.
- **Public API groups:** `POST /v1/notifications/send`, `GET/POST /v1/preferences`, `GET /v1/delivery-log` (internal/admin).
- **Events published:** `notification.delivered`, `notification.failed`, `notification.read`. Consumed: all service events (outbox fan-out → notification templates → delivery).
- **Phase introduced:** P2.
- **Merge/split:** Standalone infra-adjacent service. Do not merge.

### `media`

- **Responsibility:** Files & rendering. S3-compatible uploads (keeping originals), compression, signed URLs, per-resource authz, PDF rendering (contracts, quotes, invoices, receipts, handover reports; Arabic shaping/bidi, embedded Arabic fonts, RTL tables), visual-regression baseline tests in CI.
- **Owned data:** `files`, `file_versions`, `signed_urls`, `pdf_render_jobs`, `outbox`, `idempotency_keys`.
- **Public API groups:** `POST /v1/uploads`, `GET /v1/files/:id`, `GET /v1/signed-url/:id`, `POST /v1/render/pdf`.
- **Events published:** `media.file.uploaded`, `media.file.deleted`, `media.pdf.rendered`. Consumed: none (files are referenced by other services by stable ID).
- **Phase introduced:** P2.
- **Merge/split:** Standalone. Split criteria: rendering load justifies dedicated worker pool (open decision).

### `reporting`

- **Responsibility:** Analytics. Read models fed by events; ERP dashboard blocks 1–8 (executive, financial, projects, HR, sales/customers, approvals center, alerts/risks, executive reports + export by permission).
- **Owned data:** Read-model tables (projections), `dashboard_blocks`, `exports`, `outbox`, `idempotency_keys`. No source-of-truth business data — read models only.
- **Public API groups:** `GET /v1/dashboards/*`, `/v1/exports/*`, `/v1/reports/*`.
- **Events published:** none. Consumed: all service events (to rebuild read models).
- **Phase introduced:** P13.
- **Merge/split:** Standalone; merge candidate with `support` if dashboard scope is small.

## Merge / Split Policy

Documented per service above; the explicit criteria:

- **Merge** when two services share a bounded context, have <1 engineer each, and cross-DB joins would simplify a hard problem — decided by ADR, never silently.
- **Split** when a service exceeds ~2 engineers of concurrent work, has distinct scaling needs, or its bounded context diverges (e.g. 3D rendering → `media`).
- Any merge/split requires updating `SERVICES.md`, `ARCHITECTURE.md`, `EVENTS.md`, and the affected phase files, plus a migration plan in `DATA.md`.
