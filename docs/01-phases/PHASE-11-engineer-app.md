# PHASE-11: Engineer App

## Status

PLANNED

## Goal

Build the Engineer mobile app (Expo 58 / React Native 0.89 / expo-router 58.1.2 / NativeWind 4.2.7) covering all 22 ENG sections. Online-only: no offline edits, drafts, queues or persisted offline cache. Idempotency keys prevent duplicates on retry. Resumable photo upload. EAS Build + EAS Submit.

## In scope

- Engineer App: Login & Account Security (§1); Engineer Dashboard (§2); My Work Today (§3); My Assigned Projects (§4); Assigned Units (§5); Unit Details (§6); Rooms Management (§7); Finishing Stages state machine (§8: Assigned/In Progress/Blocked/Submitted/Changes Requested/Approved/Rejected); Task Management (§9); Checklists & Technical Requirements (§10); Photo & Media Capture (§11: online-only upload, resumable, retry); Site Reports (§12: 7 types); Measurements & Quality Inspection (§13); Stage Submission (§14); Issues & Rework (§15); Purchase Requests (§16: Draft/Submitted/Under Review/Approved/Rejected/Purchased/Delivered or Closed); Drawings & Technical Documents (§17); Notifications & Alerts (§18); Connectivity & Sync Status (§19: online-only status indicators); Work History (§20); Profile & Settings (§21); Help & Support (§22)
- Online-only enforcement: server confirmation required before showing success; no offline edits, drafts, queues or persisted offline cache; connectivity status indicator always visible
- Idempotency keys on all write operations (Stage Submission, Purchase Request, Site Report, Issue creation, etc.)
- Resumable photo upload: chunked upload with retry; no local queue; upload resumes from last chunk on reconnect
- Arabic-first i18n (AR/EN); RTL layout with logical CSS properties
- E.164 phone validation (+20); Arabic-Indic digit normalization
- expo-secure-store for tokens; no sensitive data in AsyncStorage

## Out of scope

- Offline-first mode (offline edits, drafts, queues) — explicitly prohibited
- Persisted offline cache
- Background sync when offline
- Push notification content creation (Phase 2+)
- Biometric authentication beyond device capability (Phase 2+)

## Requirement references

- ENGINEER_APP.md: all 22 sections (1 Login & Account Security … 22 Help & Support)
- ERP_COMPANY.md: (engineer-facing requirements)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — engineer authZ), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for engineer-mobile app setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before engineer app can enforce assigned-projects/units tenancy on every endpoint.
- P06 (Projects, Properties & Units): Project and unit data from PHASE-06 is required for engineer assignment, units management, and stage creation linkage.
- P07 (Engineering Quality): Stage state machine, site reports, measurements, issues & rework, and drawings from PHASE-07 are consumed by the engineer app screens.

## Layer impact (L1–L5)

- L1 UI: engineer-mobile: all 22 screens; NativeWind 4.2.7 styling; RTL layout; NativeWind design tokens; expo-router navigation; online-only status bar; idempotency-key handling on all writes; resumable upload UI; progress indicators
- L2 API: engineer-mobile API via gateway; no direct service calls from mobile; DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware; no business logic.
- L3 business: engineer app use cases (stage state machine transitions, purchase request creation, site report submission, issue creation, drawing upload, appointment check-in/out). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: engineer app repos (PostgreSQL: engineer_assignments, engineer_tasks, stage_submissions, site_reports, photos, drawings, purchase_requests, issues, appointments, work_history); Redis for online status; RabbitMQ outbox for engineer events.
- L5 db: engineer_assignments table (id, engineer_id FK, project_id FK, unit_id FK, assigned_at, status); engineer_tasks table (id, assignment_id FK, title, status: enum [todo/in_progress/done], due_date, completed_at); stage_submissions table (id, stage_id FK, engineer_id FK, status: enum [submitted/changes_requested/approved/rejected], submitted_at, reviewed_at); site_reports table (id, stage_id FK, report_type: enum [daily/work_progress/material_usage/quality_inspection/delay/observation/technical], status, submitted_at); photos table (id, submission_id FK, upload_status: enum [pending/uploading/uploaded/failed], chunk_index, total_chunks, url); drawings table (id, stage_id FK, version_number, url, uploaded_at); purchase_requests table (id, engineer_id FK, project_id FK, status: enum [draft/submitted/under_review/approved/rejected/purchased/delivered/closed], created_at); issues table (id, stage_id FK, status: enum [open/in_progress/resolved/closed], assigned_engineer_id FK); appointments table (id, engineer_id FK, scheduled_date, status: enum [scheduled/in_progress/completed/cancelled]); work_history table (id, engineer_id FK, action, target_id, target_type, timestamp)

## Backend deliverables

- engineer-mobile API (via gateway): NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis/Postgres/RabbitMQ)
  - POST /engineer/login → engineer login (body: { email, password }); returns access token + refresh token (httpOnly cookie); auth: password via Argon2id
  - POST /engineer/refresh → refresh token rotation + reuse detection; httpOnly cookie
  - POST /engineer/logout → invalidate refresh token; httpOnly cookie clear
  - GET /engineer/assignments → list assigned projects/units (authz: engineer owns assignments only)
  - GET /engineer/assignments/:id → return assignment (authz: assigned engineer only)
  - GET /engineer/tasks → list own tasks (query: status, assignment_id; authz: assigned engineer)
  - GET /engineer/tasks/:id → return task (authz: assigned engineer)
  - PATCH /engineer/tasks/:id → update task status (body: { status: todo/in_progress/done }); authz: assigned engineer
  - GET /engineer/stages → list stages for own assignments (query: project_id, unit_id, stage_name; authz: assigned engineer)
  - PATCH /engineer/stages/:id → transition stage (body: { to_stage, reason? }); authz: assigned engineer; state machine guards
  - POST /engineer/stage-submissions → create submission (body: { stage_id, idempotency_key }); idempotency key prevents duplicates; authz: assigned engineer
  - GET /engineer/stage-submissions → list own submissions (query: stage_id, status; authz: assigned engineer)
  - POST /engineer/purchase-requests → create purchase request (body: { project_id, total_amount, currency, idempotency_key }); authz: assigned engineer for own project
  - GET /engineer/purchase-requests → list own purchase requests (query: status; authz: assigned engineer)
  - POST /engineer/site-reports → create site report (body: { stage_id, report_type, content, idempotency_key }); authz: assigned engineer for stage
  - GET /engineer/site-reports → list own site reports (query: stage_id, status; authz: assigned engineer)
  - POST /engineer/issues → create issue (body: { stage_id, description }); authz: assigned engineer
  - GET /engineer/issues → list own issues (query: stage_id, status; authz: assigned engineer)
  - POST /engineer/drawings → upload drawing version (body: { stage_id, version_number, file }); authz: assigned engineer
  - GET /engineer/drawings → list drawings for own stages (query: stage_id; authz: assigned engineer)
  - POST /engineer/appointments → schedule/check-in appointment (body: { scheduled_date, unit_id }); authz: assigned engineer
  - GET /engineer/appointments → list own appointments (query: status, date; authz: assigned engineer)
  - POST /engineer/work-history → record work history entry (body: { action, target_id, target_type }); authz: assigned engineer
  - GET /engineer/online-status → return online status indicator (authz: assigned engineer)

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    ENGINEER ||--|{ ENGINEER_ASSIGNMENT : assignments
    ENGINEER ||--|{ ENGINEER_TASK : tasks
    ENGINEER ||--|{ STAGE_SUBMISSION : submissions
    ENGINEER ||--|{ SITE_REPORT : reports
    ENGINEER ||--|{ PURCHASE_REQUEST : requests
    ENGINEER ||--|{ ISSUE : issues
    ENGINEER ||--|{ APPOINTMENT : appointments
    ENGINEER ||--|{ WORK_HISTORY : history
    PROJECT ||--|{ ENGINEER_ASSIGNMENT : assignments
    UNIT ||--|{ ENGINEER_ASSIGNMENT : assignments
    STAGE ||--|{ STAGE_SUBMISSION : submissions
    STAGE ||--|{ SITE_REPORT : reports
    STAGE ||--|{ DRAWING : drawings
    STAGE ||--|{ ISSUE : issues
    STAGE_SUBMISSION ||--|{ PHOTO : photos

    ENGINEER {
        uuid id PK
        varchar email UNIQUE
        varchar password_hash
        varchar name
        varchar phone E164 (+20)
        varchar role (enum: engineer/eng_manager)
        uuid department_id FK
        bool is_active
        timestamp created_at
        timestamp updated_at
    }

    ENGINEER_ASSIGNMENT {
        uuid id PK
        uuid engineer_id FK
        uuid project_id FK
        uuid unit_id FK
        timestamp assigned_at
        varchar status (enum: active/completed/removed)
    }

    ENGINEER_TASK {
        uuid id PK
        uuid assignment_id FK
        varchar title
        text description
        varchar status (enum: todo/in_progress/done)
        date due_date
        timestamp completed_at
        timestamp created_at
        timestamp updated_at
    }

    STAGE_SUBMISSION {
        uuid id PK
        uuid stage_id FK
        uuid engineer_id FK
        varchar status (enum: submitted/changes_requested/approved/rejected)
        timestamp submitted_at
        timestamp reviewed_at
        text review_notes
        timestamp created_at
        timestamp updated_at
    }

    SITE_REPORT {
        uuid id PK
        uuid stage_id FK
        uuid engineer_id FK
        varchar report_type (enum: daily/work_progress/material_usage/quality_inspection/delay/observation/technical)
        text content
        varchar status (enum: draft/submitted/approved/rejected)
        timestamp submitted_at
        timestamp created_at
        timestamp updated_at
    }

    PHOTO {
        uuid id PK
        uuid submission_id FK
        varchar upload_status (enum: pending/uploading/uploaded/failed)
        int chunk_index
        int total_chunks
        varchar url
        timestamp uploaded_at
    }

    PURCHASE_REQUEST {
        uuid id PK
        uuid engineer_id FK
        uuid project_id FK
        varchar status (enum: draft/submitted/under_review/approved/rejected/purchased/delivered/closed)
        decimal total_amount
        varchar currency
        timestamp created_at
        timestamp updated_at
    }

    DRAWING {
        uuid id PK
        uuid stage_id FK
        int version_number
        varchar url
        timestamp uploaded_at
        timestamp created_at
    }

    ISSUE {
        uuid id PK
        uuid stage_id FK
        uuid assigned_engineer_id FK
        varchar status (enum: open/in_progress/resolved/closed)
        text description
        timestamp created_at
        timestamp updated_at
    }

    APPOINTMENT {
        uuid id PK
        uuid engineer_id FK
        datetime scheduled_date
        varchar status (enum: scheduled/in_progress/completed/cancelled/no_show)
        text notes
        timestamp created_at
        timestamp updated_at
    }

    WORK_HISTORY {
        uuid id PK
        uuid engineer_id FK
        varchar action
        uuid target_id
        varchar target_type
        timestamp timestamp
    }
```

*Entities: engineers (with phone, department, role); engineer_assignments (project+unit linkage); engineer_tasks; stage_submissions (state machine); site_reports (7 types); photos (resumable upload status); purchase_requests (state machine); drawings (versioned); issues (rework tracking); appointments; work_history (audit trail).

## Web deliverables

- erp-web: engineer management dashboard; assignment management; stage submission review (approve/reject/request changes); purchase request approval; site report review; drawing management; engineer work history; notifications center for engineer alerts

## Mobile deliverables

- engineer-mobile: all 22 ENG screens as listed in scope; online-only status bar; resumable photo upload; idempotent writes; Arabic RTL; E.164 phone input; Arabic-Indic digit normalization

## Security & authorization rules

- Engineers see only assigned projects/units/tasks — server-side ownership checks on every endpoint including specific-resource ownership
- Stage submissions: only the assigned engineer can submit; only eng_manager can approve/reject/request changes
- Purchase requests: engineer can create for own assignments; manager approves/rejects; above threshold requires eng_manager approval
- Site reports: engineer can submit for own stages; manager reviews
- Photos/drawings: linked to submission/stage; access controlled by authz
- Online-only: no success shown before server confirmation; idempotency keys prevent duplicates on retry
- expo-secure-store for tokens; no sensitive data in AsyncStorage
- National ID: never collected by default; if collected, field-level encrypted (AES-256-GCM), masked in UI/API, dedicated permission, audited, never logged, never in events/analytics
- No CORS: * with credentials; no disabled TLS verification; containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI

## Test plan

- Stage state machine tests: all valid transitions; invalid transitions rejected; eng_manager approval required for Approved state
- Purchase request tests: state flow Draft→Submitted→Under Review→Approved→Rejected→Purchased/Delivered/Closed; threshold approval
- Site report tests: all 7 types; required fields; authz per type
- Photo upload tests: resumable chunk upload; retry on failure; idempotency keys prevent duplicates; no offline queue
- Issue/rework tests: creation; assignment; resolution; closure
- Appointment tests: scheduling; check-in/check-out; conflict detection
- AuthZ negative tests: engineer → other engineer's task → 403; engineer → unassigned project → 403; customer → engineer endpoints → 403
- Idempotency tests: same idempotency key twice → single server-side effect; each shown to fail when idempotency removed

## Acceptance criteria

- All 22 ENG screens implemented per ENGINEER_APP.md
- Online-only enforcement: server confirmation before success; no offline edits/drafts/queues/cache
- Idempotency keys on all write operations
- Resumable photo upload with chunked retry
- Arabic RTL layout; E.164 phone (+20); Arabic-Indic digit normalization
- pnpm format:check, lint, typecheck, build pass for engineer-mobile
- Gate: all engineer app tests pass in CI

## Risks & open decisions

| #   | Risk                                                                   | Mitigation                                                                                                          |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1   | Engineer sees only assigned projects/units: tenancy boundary violation | Server-side ownership checks on every endpoint; tenancy enforced at DB level per-service role; audit log per access |
| 2   | Workers only their tasks: scope creep on task visibility               | Define per ADR-0017; L3 business enforces task-per-worker; no global task list for engineers                        |
| 3   | Customer sees no internal costs/profit: UI leak risk                   | Never expose internal costs/profit in UI; server-side checks on every endpoint; UI masking for non-visible fields   |
| 4   | 3D load failure must not block basic unit data                         | Fallback UI without 3D; Room ID ↔ node mapping versioned; 3D failure treated as non-blocking                        |
| 5   | Open question: Purchase Requests not accounting expense                | Expense recognised on invoice/accrual; Purchase Request is not accounting expense; tested per ADR-0013              |
| 6   | Open question: idempotency key scope per endpoint                      | Define per-endpoint in packages/contracts; tested; replay prevention with token reuse detection                     |

## Definition of done

- Engineer mobile app typechecks/builds green (TS strict, no errors)
- All 22 ENG screens implemented and verified
- Online-only enforcement verified (no offline mode; server confirmation before success)
- Idempotency keys verified on all write operations
- Resumable photo upload verified (chunked upload, retry, no duplicate on retry)
- Arabic RTL layout verified; E.164 phone validation; Arabic-Indic digit normalization
- Gate: all engineer app tests pass in CI

## Step breakdown

11.1 Scaffold engineer-mobile (Expo 58, expo-router, NativeWind)
11.2 Implement Login & Account Security (§1)
11.3 Implement Engineer Dashboard + My Work Today (§2–3)
11.4 Implement Assigned Projects/Units/Rooms (§4–7)
11.5 Implement Finishing Stages state machine (§8)
11.6 Implement Task Management + Checklists (§9–10)
11.7 Implement Photo & Media Capture (§11: resumable upload)
11.8 Implement Site Reports (§12: 7 types)
11.9 Implement Measurements + Stage Submission + Issues (§13–15)
11.10 Implement Purchase Requests + Drawings + Notifications (§16–18)
11.11 Implement Connectivity status + Work History + Profile + Help (§19–22)
11.12 Write engineer app test suite (Vitest + E2E)
