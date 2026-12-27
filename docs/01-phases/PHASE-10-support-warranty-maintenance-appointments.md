# PHASE-10: Support, Warranty, Maintenance & Appointments

## Status

PLANNED

## Goal

Build the support service covering customer service tickets, SLA management, escalation workflows, warranty & maintenance tracking, and appointment/visit scheduling. This phase bridges customer-facing service requests with engineering team assignments.

## In scope

- Support ticket lifecycle: New → Assigned → In Progress → Resolved → Closed; SLA per priority; escalation after SLA breach
- Customer service: ticket creation from Customer App (Appointments & Visits §10, Contact Us & FAQ §12); ticket assignment to engineer/team; status tracking; resolution notes
- Warranty management: warranty period tracking per unit/contract; warranty claim submission; warranty coverage validation; warranty expiry notifications
- Maintenance scheduling: recurring maintenance tasks per unit/property; preventive maintenance calendar; maintenance work orders; maintenance history per unit
- Appointments & visits: appointment scheduling (engineer visit to unit); appointment status (scheduled/in-progress/completed/cancelled); visit notes; engineer assignment; customer notification
- Event publishing for support milestones (via outbox/RabbitMQ)
- SLA tracking: response time, resolution time per ticket priority; SLA breach alerts; escalation to manager

## Out of scope

- Field service dispatch optimization (Phase 2+)
- Third-party warranty provider integration (Phase 2+)
- Mobile field technician app beyond existing engineer app (Phase 2+)
- Predictive maintenance analytics (Phase 13+)

## Requirement references

- ERP_COMPANY.md: §8 (Customer Service & Warranty — tickets, SLA, escalation, warranty claims), §9 (Dashboard)
- CUSTOMER_APP.md: §6 (Customer Service), §7 (Handover), §8 (Warranty & Maintenance), §10 (Appointments & Visits), §12 (Contact Us & FAQ), §13 (Activity History)
- ENGINEER_APP.md: §18 (Notifications & Alerts), §20 (Work History)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — resource ownership), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for support service setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before support can enforce customer/resource ownership on every endpoint.
- P03 (HR & Organization): Employee data from PHASE-03 (engineers, assignments) is needed for ticket assignment and engineer appointment linkage.
- P06 (Projects, Properties & Units): Project and unit data from PHASE-06 is required for ticket/project/unit linkage, warranty per unit, and maintenance tasks per unit.

## Layer impact (L1–L5)

- L1 UI: erp-web: ticket management dashboard; SLA tracking view; warranty claims management; maintenance scheduling calendar; appointments/visits scheduler; escalation queue; customer communication log
  - customer-mobile: ticket submission; ticket status view; warranty claim submission; maintenance request; appointment scheduling; visit confirmation; FAQ & contact form; activity history view
  - engineer-mobile: assigned tickets view; ticket details; work order view; appointment check-in/check-out; visit notes submission; work history view
- L2 API: support service API endpoints (tickets, SLA, warranty, maintenance, appointments); DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware; no business logic.
- L3 business: support ticket use cases (create, assign, resolve, close, escalate); SLA use cases (tracking, breach detection, escalation); warranty use cases (claim validation, coverage check, expiry); maintenance use cases (schedule, work orders, history); appointment use cases (schedule, confirm, complete, cancel). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: support repos (PostgreSQL: tickets, ticket_messages, sla_rules, sla_breaches, warranties, warranty_claims, maintenance_tasks, maintenance_work_orders, appointments, appointment_notes); Redis cache for active tickets/appointments; RabbitMQ outbox for support events.
- L5 db: tickets table (id, ticket_number, title, description, status: enum [new/assigned/in_progress/resolved/closed], priority: enum [low/medium/high/critical], customer_id FK, assigned_engineer_id FK, project_id FK, unit_id FK, sla_response_deadline, sla_resolution_deadline, resolved_at, closed_at, created_at, updated_at); sla_rules table (id, priority, response_hours, resolution_hours, created_at, updated_at); warranties table (id, unit_id FK, contract_id FK, warranty_type, coverage_start, coverage_end, coverage_details, status: enum [active/expired/claimed], created_at, updated_at); warranty_claims table (id, warranty_id FK, claim_number, description, status: enum [submitted/under_review/approved/rejected], claim_date, approved_date, created_at, updated_at); maintenance_tasks table (id, unit_id FK, task_type, frequency, next_due_date, status: enum [scheduled/overdue/completed], created_at, updated_at); maintenance_work_orders table (id, maintenance_task_id FK, status: enum [open/in_progress/completed/cancelled], assigned_engineer_id FK, scheduled_date, completed_date, created_at, updated_at); appointments table (id, appointment_number, appointment_type, scheduled_date, duration_minutes, status: enum [scheduled/in_progress/completed/cancelled/no_show], customer_id FK, engineer_id FK, unit_id FK, notes, created_at, updated_at)

## Backend deliverables

- support service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis/Postgres/RabbitMQ)
  - POST /tickets → create ticket (body: { title, description, priority, customer_id?, project_id?, unit_id? }); SLA deadline auto-set per priority; authz: customer can create own; staff can create for any
  - GET /tickets → list tickets (query: status, priority, customer_id, engineer_id, project_id, unit_id; authz-dependent)
  - GET /tickets/:id → return ticket (authz: customer owns ticket + assigned engineer + manager; includes messages + SLA)
  - PATCH /tickets/:id → update ticket status/assignment (body: { status?, assigned_engineer_id?, resolution_notes? }); authz: assigned engineer can resolve; manager can assign/escalate; customer cannot change status
  - POST /tickets/:id/messages → add message (body: { sender_id, message }); authz: customer + assigned engineer + manager
  - GET /sla-rules → list SLA rules per priority (authz: staff only)
  - POST /sla-rules → create SLA rule (body: { priority, response_hours, resolution_hours }); authz: eng manager
  - GET /sla-breaches → list SLA breaches (authz: staff only)
  - POST /warranties → create warranty record (body: { unit_id, contract_id, warranty_type, coverage_start, coverage_end, coverage_details }); authz: staff only
  - GET /warranties → list warranties (query: unit_id, contract_id, status; authz-dependent)
  - GET /warranties/:id → return warranty (authz: customer owns unit/contract + staff)
  - POST /warranty-claims → submit warranty claim (body: { warranty_id, description }); authz: customer owns warranty
  - GET /warranty-claims → list claims (query: warranty_id, status; authz-dependent)
  - PATCH /warranty-claims/:id → approve/reject claim (body: { status: approved/rejected }); authz: staff only
  - POST /maintenance-tasks → create maintenance task (body: { unit_id, task_type, frequency, next_due_date }); authz: staff only
  - GET /maintenance-tasks → list maintenance tasks (query: unit_id, status, next_due_date; authz-dependent)
  - POST /maintenance-work-orders → create work order (body: { maintenance_task_id, assigned_engineer_id, scheduled_date }); authz: staff only
  - GET /maintenance-work-orders → list work orders (query: task_id, engineer_id, status; authz-dependent)
  - PATCH /maintenance-work-orders/:id → update work order status (body: { status: open/in_progress/completed/cancelled, completed_date? }); authz: assigned engineer + staff
  - POST /appointments → schedule appointment (body: { appointment_type, scheduled_date, duration_minutes, customer_id?, engineer_id, unit_id, notes }); authz: customer + staff
  - GET /appointments → list appointments (query: customer_id, engineer_id, unit_id, status, date; authz-dependent)
  - GET /appointments/:id → return appointment (authz: customer owns + engineer assigned + staff)
  - PATCH /appointments/:id → update appointment status (body: { status: scheduled/in_progress/completed/cancelled/no_show, notes? }); authz: customer + engineer + staff
  - POST /events → publish support milestone events via RabbitMQ outbox (authz: system internal)

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    TICKET ||--|{ TICKET_MESSAGE : message
    TICKET }|--|| SLA_RULE : priority
    WARRANTY ||--|{ WARRANTY_CLAIM : claim
    UNIT ||--|{ WARRANTY : warranty
    UNIT ||--|{ MAINTENANCE_TASK : task
    UNIT ||--|{ APPOINTMENT : appointment
    CUSTOMER ||--|{ TICKET : tickets
    CUSTOMER ||--|{ APPOINTMENT : appointments
    ENGINEER ||--|{ TICKET : assigned_tickets
    ENGINEER ||--|{ APPOINTMENT : assigned_appointments
    MAINTENANCE_TASK ||--|{ MAINTENANCE_WORK_ORDER : work_orders

    TICKET {
        uuid id PK
        varchar ticket_number UNIQUE
        varchar title
        text description
        varchar status (enum: new/assigned/in_progress/resolved/closed)
        varchar priority (enum: low/medium/high/critical)
        uuid customer_id FK
        uuid assigned_engineer_id FK
        uuid project_id FK
        uuid unit_id FK
        timestamp sla_response_deadline
        timestamp sla_resolution_deadline
        timestamp resolved_at
        timestamp closed_at
        timestamp created_at
        timestamp updated_at
    }

    TICKET_MESSAGE {
        uuid id PK
        uuid ticket_id FK
        uuid sender_id FK
        text message
        timestamp created_at
    }

    SLA_RULE {
        uuid id PK
        varchar priority (enum: low/medium/high/critical)
        int response_hours
        int resolution_hours
        timestamp created_at
        timestamp updated_at
    }

    WARRANTY {
        uuid id PK
        uuid unit_id FK
        uuid contract_id FK
        varchar warranty_type
        date coverage_start
        date coverage_end
        text coverage_details
        varchar status (enum: active/expired/claimed)
        timestamp created_at
        timestamp updated_at
    }

    WARRANTY_CLAIM {
        uuid id PK
        uuid warranty_id FK
        varchar claim_number UNIQUE
        text description
        varchar status (enum: submitted/under_review/approved/rejected)
        date claim_date
        date approved_date
        timestamp created_at
        timestamp updated_at
    }

    MAINTENANCE_TASK {
        uuid id PK
        uuid unit_id FK
        varchar task_type
        varchar frequency
        date next_due_date
        varchar status (enum: scheduled/overdue/completed)
        timestamp created_at
        timestamp updated_at
    }

    MAINTENANCE_WORK_ORDER {
        uuid id PK
        uuid maintenance_task_id FK
        uuid assigned_engineer_id FK
        varchar status (enum: open/in_progress/completed/cancelled)
        date scheduled_date
        date completed_date
        timestamp created_at
        timestamp updated_at
    }

    APPOINTMENT {
        uuid id PK
        varchar appointment_number UNIQUE
        varchar appointment_type
        datetime scheduled_date
        int duration_minutes
        varchar status (enum: scheduled/in_progress/completed/cancelled/no_show)
        uuid customer_id FK
        uuid engineer_id FK
        uuid unit_id FK
        text notes
        timestamp created_at
        timestamp updated_at
    }
```

*Entities: tickets (with SLA deadlines), ticket_messages (thread), sla_rules (per-priority), warranties (per unit/contract), warranty_claims, maintenance_tasks, maintenance_work_orders, appointments (with engineer/customer/unit linkage).

## Web deliverables

- erp-web:
  - Ticket management dashboard: list all tickets; filter by status/priority/customer/engineer; create/edit tickets; assign to engineer; track SLA deadlines
  - SLA tracking view: per-priority SLA metrics; breach alerts; escalation queue
  - Warranty claims management: warranty status per unit; claim submission; approval/rejection workflow; expiry tracking
  - Maintenance scheduling calendar: recurring tasks per unit; work order creation; engineer assignment; completion tracking
  - Appointments/visits scheduler: appointment booking; status tracking; engineer/customer/unit linkage; visit notes
  - Customer communication log: ticket message history; escalation history; resolution notes
  - Export by permission: ticket exports, SLA reports, warranty reports

## Mobile deliverables

- customer-mobile:
  - Ticket submission with description and priority
  - Ticket status view (new/assigned/in_progress/resolved/closed)
  - Warranty claim submission with supporting details
  - Maintenance request creation per unit
  - Appointment scheduling (select date/time, confirm)
  - Visit confirmation and rating
  - FAQ & Contact Us form
  - Activity history view (tickets, claims, appointments)
- engineer-mobile:
  - Assigned tickets view with details
  - Ticket resolution workflow (mark in progress, resolve, add notes)
  - Work order view for maintenance tasks
  - Appointment check-in/check-out
  - Visit notes submission
  - Work history view

## Security & authorization rules

- Customers see only their own tickets, warranty claims, maintenance requests, and appointments — server-side ownership checks on every endpoint
- Engineers see only assigned tickets and appointments; cannot access other engineers' tickets
- Warranty claims: only authorized staff can approve/reject; customers cannot self-approve
- Maintenance scheduling: only authorized staff can create/modify work orders; customers can request maintenance but not approve
- SLA data: visible to managers and assigned engineers only; customers see their own ticket SLA status
- Escalation: manager-level access required for escalation actions; audit trail for all escalations
- No CORS: * with credentials; no disabled TLS verification
- Containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI

## Test plan

- Ticket lifecycle tests: create → assign → resolve → close; status transitions valid; invalid transitions rejected
- SLA tests: response/deadline calculation per priority; breach detection; escalation on breach
- Warranty tests: coverage validation per dates; claim submission; approval/rejection workflow; expiry tracking
- Maintenance tests: recurring task scheduling; work order creation/completion; history per unit
- Appointment tests: scheduling; status flow; engineer/customer/unit linkage; conflict detection (double booking)
- Cross-tenant tests: customer → other customer's ticket → 403; engineer → unassigned ticket → 403; customer → another's warranty claim → 403
- SLA breach tests: ticket past deadline → escalation triggered; each shown to fail when escalation removed

## Acceptance criteria

- Support ticket lifecycle operational: New→Assigned→In Progress→Resolved→Closed with SLA per priority
- SLA tracking and breach escalation working
- Warranty claim validation and approval workflow operational
- Maintenance scheduling with work orders and history per unit
- Appointment scheduling with status tracking and engineer/customer/unit linkage
- pnpm format:check, lint, typecheck, build pass for support-related packages
- Gate: all support tests pass in CI

## Risks & open decisions

| #   | Risk                                                              | Mitigation                                                                                           |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Ticket lifecycle: ensure invalid transitions rejected server-side | Status transition validation in L3 business; tested; each transition has guard conditions            |
| 2   | SLA breach escalation: missed escalations delay resolution        | Automated escalation via cron/RabbitMQ; audit log on each escalation; notify eng-manager immediately |
| 3   | Warranty claim: ensure approved before notification               | Server-side approval check before any warranty notification; approved claims immutable               |
| 4   | Appointment scheduling: conflict detection                        | Database-level unique constraint on time slots; L3 business validation before create; tested         |
| 5   | Open question: engineer availability visibility                   | Define per ADR; default: engineer sees only assigned projects/units; no general calendar             |
| 6   | Open question: maintenance task vs. work order distinction        | Define in packages/contracts; tested; workflow for each type; no overlap                             |

## Definition of done

- Support service typechecks/builds green (TS strict, no errors)
- Ticket lifecycle verified end-to-end in CI (all status transitions; invalid transitions rejected)
- SLA tracking and breach escalation verified
- Warranty claim workflow verified (validation, approval/rejection, expiry)
- Maintenance scheduling with work orders verified
- Appointment scheduling verified (conflict detection; status flow)
- Gate: all support tests pass in CI

## Step breakdown

10.1 Build ticket lifecycle use case with status transitions
10.2 Implement SLA tracking and breach escalation
10.3 Build warranty management (claims, coverage, expiry)
10.4 Build maintenance scheduling (tasks, work orders, history)
10.5 Build appointments & visits scheduling
10.6 Implement event publishing for support milestones
10.7 Build erp-web support UI (tickets, SLA, warranty, maintenance, appointments)
10.8 Build customer-mobile support screens
10.9 Build engineer-mobile support screens
10.10 Write support test suite
