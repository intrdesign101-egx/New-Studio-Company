# PHASE-07: Engineering & Quality (Part 2 of projects)

## Status

PLANNED

## Goal

Deliver stage execution and quality control in the `projects` service: the stage state machine, checklists, evidence, submissions, review by the Engineering Manager, rework, drawings and work history.

## In scope

- Stage state machine with formal reopen
- Checklists per stage with a mandatory-requirement gate
- Seven site-report types: daily, work progress, material usage, quality inspection, delay, site observation, technical
- Typed measurements with units per work type, required value, actual value and conformity result
- Before, during and after photos with comment, uploader and time, linked to project, unit, room, stage or task
- Versioned submissions that keep every attempt and review
- Review by the Engineering Manager: approve, reject or request changes, with reasons
- Issues and rework with category, priority, assignee, due date, corrective action and re-inspection
- Drawings and technical documents with versions and an approved version
- Engineer work history (read only)
- Progress calculation from approved stages only
- Audit log of every approval and change

## Out of scope

- Purchase requests (PHASE-08)
- Notification delivery channels (PHASE-02)
- Engineer App screens (PHASE-11) and Customer App screens (PHASE-12)

## Requirement references

- ERP_COMPANY.md: §7 (الإدارة الهندسية والجودة (Engineering & Quality))
- ENGINEER_APP.md: §8 (Finishing Stages)
- ENGINEER_APP.md: §10 (Checklists & Technical Requirements)
- ENGINEER_APP.md: §11 (Photo & Media Capture)
- ENGINEER_APP.md: §12 (Site Reports)
- ENGINEER_APP.md: §13 (Measurements & Quality Inspection)
- ENGINEER_APP.md: §14 (Stage Submission)
- ENGINEER_APP.md: §15 (Issues & Rework)
- ENGINEER_APP.md: §17 (Drawings & Technical Documents)
- ENGINEER_APP.md: §20 (Work History)
- CUSTOMER_APP.md: §3 (مراحل التشطيب)

## Depends on

- PHASE-00: monorepo, shared packages, CI
- PHASE-01: identity, roles, authorization, audit log
- PHASE-02: media, notifications, approvals engine, PDF rendering
- PHASE-03: employees and managers
- PHASE-06: projects, units, rooms, stages, tasks, assignments

## Layer impact (L1–L5)

- L1 UI: erp-web review queue, checklist, report, issue, drawing and history screens
- L2 API: DTOs, Zod validation, problem+json, idempotency keys
- L3 business: state machine, submission gate, review and reopen rules, progress calculation
- L4 data: Drizzle repositories, outbox, media references
- L5 DB: `projects_db` migrations; append-only review and audit records

## Backend deliverables

- Stage actions: start, block, unblock, submit, approve, reject, request changes, reopen
- `/v1/reports`, `/v1/drawings`, checklist, measurement, photo and issue endpoints
- Events published: `projects.stage.submitted`, `projects.stage.approved`, `projects.stage.rejected`, `projects.stage.reopened`
- Files stored through `media`; access checked against project or task permission
- Customer read endpoints returning approved stages, progress, and only photos, notes and PDF reports released for the customer

## Data model

```mermaid
stateDiagram-v2
    [*] --> Assigned
    Assigned --> InProgress
    InProgress --> Blocked
    Blocked --> InProgress
    InProgress --> Submitted
    Submitted --> ChangesRequested: EM Review
    ChangesRequested --> InProgress
    Submitted --> Approved: EM Review
    Submitted --> Rejected: EM Review
    Approved --> Reopened: Formal Reopen
    Reopened --> InProgress
```

- StageChecklist, ChecklistItem (mandatory flag, result, note, proof photo)
- StageSubmission: stage_id, version, submitted_by, submitted_at, decision, reason, decided_by
- SiteReport, Measurement, Photo, ReworkIssue, Drawing, DrawingVersion
- All identifiers are UUIDv7

## Web deliverables

- Review queue with submission evidence and decision form
- Checklist template management
- Report, measurement and photo viewers
- Issues and rework board
- Drawing upload and version approval
- Stage history and audit view

## Mobile deliverables

- None. APIs are delivered here; screens are built in PHASE-11 and PHASE-12.

## Security & authorization rules

- Only the Engineering Manager approves, rejects, requests changes or reopens
- An engineer acts only on assigned stages and cannot approve their own submission
- An approved stage is immutable until formally reopened
- Photos and files are accessible only after checking permission on the related project or task
- A customer sees a stage as complete only after approval, and only released content without internal notes or costs
- Work history cannot be edited or deleted
- Every endpoint has negative authorization tests
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Unit tests for every allowed and forbidden transition
- Tests that fail when the submission gate or approval rule is removed
- Integration tests for submissions, versions and append-only history
- Authorization tests: unassigned engineer, self-approval, other customer, expired token
- PDF visual-regression test for Arabic reports
- Playwright test for the review flow

## Acceptance criteria

- [ ] Only the transitions in the state machine are accepted
- [ ] Submission is rejected while a mandatory checklist item, required photo, measurement or report is missing
- [ ] All seven report types can be created, listed and exported as Arabic PDF
- [ ] A measurement has a type, unit, required value, actual value and result
- [ ] Each photo records uploader, time, phase and linked record; the original is kept when required
- [ ] Every submission and review is kept with its version number
- [ ] Reject and request changes require a reason
- [ ] An issue is tracked from creation to re-inspection with before and after photos
- [ ] The API marks which drawing version is approved and older versions as superseded
- [ ] Work history returns only the caller's permitted records and is read only
- [ ] Progress percentage counts approved stages only
- [ ] Every approval and change appears in the audit log
- [ ] Completion events are published only after approval

## Risks & open decisions

- Stage weighting for progress is not defined; equal weight is assumed until the owner decides
- The next state after Rejected is not defined in the requirements
- Who may trigger a reopen request is not defined in the requirements

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

7.1 State machine and audit records.
CI: transition unit tests.

7.2 Checklists and submission gate.
CI: gate negative tests.

7.3 Photos and measurements.
CI: media authorization and measurement tests.

7.4 Site reports and Arabic PDF.
CI: report tests and PDF visual-regression test.

7.5 Submissions, review, reopen and progress.
CI: self-approval, immutability and progress tests.

7.6 Issues, rework and drawings.
CI: projects tests for issues and versions.

7.7 Work history and customer read endpoints.
CI: ownership tests.

7.8 erp-web screens.
CI: Playwright test for the review flow.
