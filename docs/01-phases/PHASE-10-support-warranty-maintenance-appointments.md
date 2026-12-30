# PHASE-10: Support, Handover, Warranty, Maintenance & Appointments

## Status

PLANNED

## Goal

Deliver the `support` service: tickets with SLA, handover, warranty, maintenance and appointments.

## In scope

- Tickets and complaints with category, priority, reference number, attachments and link to project, unit or room
- Assignment of the responsible employee, messages and internal notes
- SLA response and resolution times, delay follow-up and escalation
- Handover: readiness approval, checklist, defects and their fixing, customer acceptance with date and time, handover record
- Warranty terms, duration, dates, covered and excluded items, linked to unit, contract and handover record
- Maintenance requests and technical visits with history
- Appointments: available slots, request, confirmation, reschedule, cancel, no show, reminders and change history
- Prevention of conflicting bookings
- Arabic search for tickets

## Out of scope

- A concrete e-signature provider
- Contact us and FAQ content (PHASE-12)
- Customer App screens (PHASE-12)

## Requirement references

- ERP_COMPANY.md: §8 (خدمة العملاء والضمان والصيانة (Customer Service & Warranty))
- CUSTOMER_APP.md: §6 (خدمة العملاء)
- CUSTOMER_APP.md: §7 (الاستلام)
- CUSTOMER_APP.md: §8 (الضمان والصيانة)
- CUSTOMER_APP.md: §10 (المواعيد والزيارات)

## Depends on

- PHASE-00: monorepo, shared packages, CI
- PHASE-01: identity, roles, audit log, Arabic normaliser
- PHASE-02: media, PDF rendering, notifications, outbox, idempotency
- PHASE-03: employees
- PHASE-05: contracts
- PHASE-06: projects, units, rooms

## Layer impact (L1–L5)

- L1 UI: erp-web ticket, handover, warranty, maintenance and calendar screens
- L2 API: DTOs, Zod validation, problem+json, idempotency keys
- L3 business: ticket and appointment states, SLA, warranty validity, booking rules
- L4 data: Drizzle repositories, outbox
- L5 DB: `support_db` migrations with a constraint against overlapping bookings

## Backend deliverables

- `/v1/tickets`, `/v1/handover`, `/v1/warranties`, `/v1/maintenance`, `/v1/appointments`
- Events published: `support.ticket.created`, `support.ticket.escalated`, `support.handover.completed`, `support.defect.created`
- Events consumed: `projects.stage.approved`, `projects.project.completed`
- Customer endpoints limited to the caller's own records, without internal notes

## Data model

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> Assigned: Assign
    Assigned --> InProgress: Start Work
    InProgress --> WaitingForCustomer: Customer Reply Needed
    WaitingForCustomer --> InProgress: Customer Replied
    InProgress --> Resolved: Resolve
    Resolved --> Closed: Close
    Assigned --> Escalated: Escalate
    Escalated --> InProgress: Reassigned
```

Appointment states are defined in DOMAIN_RULES.md (Requested, Confirmed, Rescheduled, Completed, Cancelled, NoShow).

## Web deliverables

- Ticket queue with SLA status, handover management, warranty records, maintenance board, appointment calendar

## Mobile deliverables

- None. The Customer App screens are built in PHASE-12.

## Security & authorization rules

- A customer sees only their own tickets, handover, warranty, maintenance and appointments
- Internal notes are never returned to customers
- Attachments are accessible only after a permission check
- Final handover cannot start before readiness approval
- Every endpoint has negative authorization tests
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Unit tests for states, SLA and warranty validity
- Integration test for concurrent booking of one slot
- Authorization tests: other customer, unassigned employee, expired token
- PDF visual-regression test for the handover record
- Playwright test for ticket and appointment flows

## Acceptance criteria

- [ ] A ticket gets a unique reference number and keeps category, priority, links and attachments
- [ ] Messages are recorded and internal notes are hidden from the customer
- [ ] A missed SLA time marks the ticket delayed and escalates it
- [ ] Handover keeps readiness approval, checklist, defects, fixes, acceptance time and record
- [ ] Each warranty links to unit, contract and handover record and shows its dates and coverage
- [ ] Maintenance requests keep visit and repair history until closure
- [ ] An appointment is confirmed only by the company and every change is logged
- [ ] Two concurrent bookings of the same slot cannot both succeed
- [ ] Arabic search matches hamza, ta-marbuta and tashkeel variants

## Risks & open decisions

- SLA durations and the reopening policy are not defined in the requirements
- Handover e-signature method and provider are not selected
- Handling of maintenance after warranty expiry follows company policy, which is not defined

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

10.1 Tickets, messages and attachments.
CI: ownership and state tests.

10.2 SLA and escalation.
CI: clock-controlled SLA tests.

10.3 Handover.
CI: readiness gate and PDF tests.

10.4 Warranty and maintenance.
CI: validity tests.

10.5 Appointments.
CI: concurrent booking test.

10.6 Search and erp-web screens.
CI: normaliser and Playwright tests.
