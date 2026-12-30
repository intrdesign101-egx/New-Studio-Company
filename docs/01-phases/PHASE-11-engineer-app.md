# PHASE-11: Engineer App

## Status

PLANNED

## Goal

Deliver `apps/engineer-mobile` covering all 22 sections of the Engineer App requirements, online-only, on the APIs built in earlier phases.

## In scope

- Login and account security for company-created accounts
- Dashboard and My Work Today
- Assigned projects, units, unit details and rooms
- Finishing stages, tasks, checklists and stage submission
- Photo and media capture with resumable upload and retry
- Site reports, measurements and quality inspection
- Issues and rework
- Purchase requests without prices or financial data
- Drawings and technical documents
- Notifications and alerts with preferences
- Connectivity and operation status
- Work history, profile, settings, help and support
- Arabic and English with RTL
- Force-update screen and crash reporting

## Out of scope

- Offline editing, drafts, queues or persisted offline cache
- Self-registration
- Any financial data
- Business rules on the device

## Requirement references

- ENGINEER_APP.md: §1 (Login & Account Security)
- ENGINEER_APP.md: §2 (Engineer Dashboard)
- ENGINEER_APP.md: §3 (My Work Today)
- ENGINEER_APP.md: §4 (My Assigned Projects)
- ENGINEER_APP.md: §5 (Assigned Units)
- ENGINEER_APP.md: §6 (Unit Details)
- ENGINEER_APP.md: §7 (Rooms Management)
- ENGINEER_APP.md: §8 (Finishing Stages)
- ENGINEER_APP.md: §9 (Task Management)
- ENGINEER_APP.md: §10 (Checklists & Technical Requirements)
- ENGINEER_APP.md: §11 (Photo & Media Capture)
- ENGINEER_APP.md: §12 (Site Reports)
- ENGINEER_APP.md: §13 (Measurements & Quality Inspection)
- ENGINEER_APP.md: §14 (Stage Submission)
- ENGINEER_APP.md: §15 (Issues & Rework)
- ENGINEER_APP.md: §16 (Purchase Requests)
- ENGINEER_APP.md: §17 (Drawings & Technical Documents)
- ENGINEER_APP.md: §18 (Notifications & Alerts)
- ENGINEER_APP.md: §19 (Connectivity & Sync Status)
- ENGINEER_APP.md: §20 (Work History)
- ENGINEER_APP.md: §21 (Profile & Settings)
- ENGINEER_APP.md: §22 (Help & Support)
- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: app shell, design tokens, app-config
- PHASE-01: authentication and assignment authorization
- PHASE-02: media, notifications, idempotency
- PHASE-03: employee profile
- PHASE-06: projects and tasks
- PHASE-07: stages, reports, drawings, history
- PHASE-08: purchase requests

## Layer impact (L1–L5)

- L1 UI: Expo screens in `apps/engineer-mobile` using `packages/ui-native` and `packages/api-client`
- L2 API: no new business endpoints; gaps are fixed in the owning service
- L3 business: none on the device
- L4 data: none
- L5 DB: none

## Backend deliverables

- Gateway contract checks for every screen
- Help and support requests use the `support` service

## Data model

```mermaid
stateDiagram-v2
    [*] --> Editing
    Editing --> Sending: submit with idempotency key
    Sending --> Confirmed: server confirms
    Sending --> Failed: error or no connection
    Failed --> Sending: retry with same key
    Confirmed --> [*]
```

## Web deliverables

- None. Engineering review screens are in PHASE-07.

## Mobile deliverables

- All 22 sections as screens with loading, empty, error and no-connection states

## Security & authorization rules

- Tokens stored only in expo-secure-store
- Only assigned projects, units and tasks, enforced by the server
- No prices, budgets, invoices or profit on any screen or response
- Files open only after a server permission check
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Component tests for each section
- API client contract tests
- Authorization tests for unassigned records
- Upload interruption and retry tests
- Expo build check in CI

## Acceptance criteria

- [ ] An engineer logs in and there is no registration screen
- [ ] Dashboard and today's work show only assigned data
- [ ] Projects, units and rooms can be searched, filtered and opened
- [ ] A stage cannot be submitted while mandatory items are missing
- [ ] An interrupted photo upload resumes without duplicates
- [ ] Reports and measurements are saved only after server confirmation
- [ ] Issues are created and followed to re-inspection
- [ ] A purchase request is created and tracked with no price fields
- [ ] The approved drawing version is shown and older ones are marked superseded
- [ ] Each notification opens its related record
- [ ] Without a connection, writes are blocked and failed operations can be retried safely
- [ ] History is read only and role or permissions cannot be edited
- [ ] All screens render correctly in Arabic RTL and English
- [ ] A version below the minimum is blocked and crashes are reported without personal data

## Risks & open decisions

- Biometric login is not stated in the requirements
- Low-connectivity sites may make uploads slow; offline queueing stays excluded

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

11.1 Authentication, navigation and app-config gate.
CI: auth and navigation tests.

11.2 Dashboard, today, projects, units and rooms.
CI: screen and authorization tests.

11.3 Stages, tasks, checklists and submission.
CI: submission gate tests.

11.4 Photos, reports and measurements.
CI: upload retry and idempotency tests.

11.5 Issues, purchase requests and drawings.
CI: screen tests including no-price assertions.

11.6 Notifications, history, profile and help.
CI: screen tests.

11.7 Localization and build.
CI: RTL tests and Expo build check.
