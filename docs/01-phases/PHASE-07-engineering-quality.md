# PHASE-07: Engineering Quality

## Status

PLANNED

## Goal

Build the stage state machine (Assigned→In Progress→Blocked→Submitted→Changes Requested→Approved→Rejected with reopen), 7 site-report types, typed measurements, photo/video capture with versioning, submission review/approve/reject/changes/reopen workflow, issues & rework tracking, drawings with version control, and progress calculation from approved stages only. This phase is the core quality workflow for engineering deliverables.

## In scope

- Stage state machine use case: defined paths Assigned→In Progress→Blocked→Submitted→Changes Requested→Approved→Rejected with reopen cycle; progress % = approved stages only (not all stages); Engineering Manager approval required for stage shown complete
- 7 site-report types: Daily Site Report, Work Progress Report, Material Usage Report, Quality Inspection Report, Delay Report, Site Observation Report, Technical Report; each has required fields and authz
- Typed measurements schema: structured measurements per stage (e.g., dimensions, percentages, ratings); validated via Zod; stored per submission
- Photo/video capture repo with versioning: upload photo/video per submission; version chain (v1, v2, v3...); metadata (captured_at, engineer, annotations, dimensions); no offline queue (resumable upload with retry only)
- Submission review/approve/reject/changes/reopen workflow: Engineer submits → Engineering Manager reviews → approves/rejects/requests changes; reopen requires formal procedure; each action creates audit entry
- Issues & rework tracking: issue creation, assignment to engineer, rework task creation, resolution tracking, closure; linkage to stage/submission
- Drawings with version control: drawing upload with version number; version tree; linked to stage/submission; access controlled by authz
- Progress calculation from approved stages only: count approved stages ÷ total stages × 100; excludes blocked/submitted/changes requested/rejected; visible to customer as approved-stage progress only
- Checklists with mandatory-requirement gate: mandatory items must be marked before proceed
- Approvals engine: stage approval flow works with Engineering Manager sign-off; progress % = approved stages only; completion notifications only after approval
- PDF rendering: site report and drawing PDF generation renders correctly; template is configurable; Arabic text layout are correct

## Out of scope

- Full BIM coordination (clash detection Phase 2+)
- Automated quality inspections (manual reporting only)
- Contractor payment approval (Phase 9 finance)
- External quality management system integration (Phase 2+)

## Requirement references

- ERP_COMPANY.md: §7 (Engineering & Quality — finishing stages, state machine)
- CUSTOMER_APP.md: §3 (Project Progress — approved stages only)
- ENGINEER_APP.md: §8 (8 Finishing Stages: Assigned/In Progress/Blocked/Submitted/Changes Requested/Approved/Rejected), §9 (Task Management), §10 (Checklists), §11 (Photo & Media Capture), §12 (Site Reports: 7 types), §13 (Measurements & Quality Inspection), §14 (Stage Submission), §15 (Issues & Rework), §16 (Purchase Requests), §17 (Drawings & Technical Documents), §18 (Notifications & Alerts), §19 (Connectivity & Sync Status), §20 (Work History), §21 (Profile & Settings)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — stage approval, progress %), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for engineering quality service setup.
- P03 (HR & Organization): Employee data from PHASE-03 (engineers, project assignments) is needed for issue assignment and rework tracking.
- P06 (Projects, Properties & Units): Project and unit data from PHASE-06 is needed for stage creation, issue/project linkage, and task assignments.

## Layer impact (L1–L5)

- L1 UI: erp-web: stage progress dashboard (approved stages only), stage state transition UI, checklists manager, 7 site-report types submission forms, measurements input, photo upload with versioning, submission review/approve/reject/reopen interface, issues & rework list, drawings gallery with versions, progress % display (approved only); mobile apps: stage progress view, stage state transitions, checklist viewing, site report submission (photo included), measurements view, issue submission, drawing view
- L2 API: stage management API endpoints (DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware); no business logic.
- L3 business: stage state machine use case (defined paths with reopen); checklists use cases; 7 site-report types use cases; measurements schema; photo/video capture repo; submission review/approve/reject/changes/reopen workflow; issues & rework tracking; drawings version control; progress calculation from approved stages only. Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: stage repos (PostgreSQL: stages, stage_transitions, submissions, measurements, photos, issues, rework, drawings); photo/video capture adapters; site report repos. Implements business/ports. Parameterised SQL only.
- L5 db: stages table (id, project_id, stage_name (enum: Assigned/In Progress/Blocked/Submitted/Changes Requested/Approved/Rejected), status, parent_stage_id (for reopen), eng_manager_approval, approved_at, created_at, updated_at); submissions table (id, stage_id, engineer_id, title, type: enum [7 types], status, created_at, updated_at); measurements table (id, submission_id, field, value, unit, validated, created_at, updated_at); photos table (id, submission_id, version, storage_key, captured_at, engineer_id, annotations, dimensions, created_at, updated_at); issues table (id, project_id, stage_id, title, description, assigned_to_engineer_id, status: open/in-progress/resolved/closed, created_at, updated_at); rework table (id, issue_id, task_title, description, status, created_at, updated_at, resolved_at); drawings table (id, submission_id, version, storage_key, title, description, created_at, updated_at); stage_transitions table (id, from_stage, to_stage, approved_by, approved_at, reason, created_at, updated_at).

## Backend deliverables

- engineering-quality service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /stages → create stage in project (body: { project_id, stage_name: enum, parent_stage_id? }); authz: project owner + manager + eng manager; stage follows defined path from parent
  - GET /stages → list stages for project (query: project_id, stage_name, status; authz-dependent)
  - GET /stages/:id → return stage (authz: owner + manager + eng manager + engineer assigned; includes transitions)
  - PATCH /stages/:id → transition stage (body: { to_stage: enum, reason? }); authz: eng engineer assigned can submit; manager + eng manager can approve/reject/request changes; reopen requires formal procedure + eng_manager_approval
  - GET /stages/:id/transitions → list stage transitions (authz: owner + manager + eng manager)
  - POST /stages/:id/transitions → create transition record (authz: same as stage transition)
  - GET /checklists → manage checklists per stage (body: { stage_id, items: [{ label, type: mandatory/optional, eng_manager_approval? }] }); authz: project owner + manager + eng manager
  - GET /checklists/:id → return checklist (authz: owner + manager + eng manager)
  - PATCH /checklists/:id → update checklist item status (authz: same; marks mandatory as completed/not)
  - POST /site-reports → create site report (body: { stage_id, type: enum [7], title, description, engineer_id, photos [], measurements [], notes }); authz: eng engineer assigned to stage
  - GET /site-reports → list site reports (query: stage_id, type, engineer_id; authz-dependent)
  - GET /site-reports/:id → return site report (authz: owner + engineer assigned + manager + project owner; includes photos, measurements)
  - PATCH /site-reports/:id → update site report (authz: owner + engineer assigned; can add photos/measurements after submit)
  - POST /measurements → create measurement (body: { submission_id, field, value, unit, validated }); authz: engineer assigned + manager + project owner; validated via Zod schema per type
  - GET /measurements → list measurements (query: submission_id, field; authz-dependent)
  - POST /photos → upload photo/video (body: { submission_id, type: photo/video, file }); returns version; authz: engineer assigned; resumable upload with retry (no offline queue)
  - GET /photos → list photos for submission (authz: owner + engineer assigned + manager + project owner)
  - GET /photos/:id → return photo metadata (authz: owner + engineer assigned + manager + project owner)
  - POST /issues → create issue (body: { project_id, stage_id, title, description, assigned_to_engineer_id, severity: low/medium/high/critical }); authz: project owner + manager + eng engineer assigned
  - GET /issues → list issues (query: project_id, stage_id, assigned_to, status; authz-dependent)
  - GET /issues/:id → return issue (authz: owner + assigned engineer + manager + project owner; includes rework)
  - PATCH /issues/:id → update issue status (authz: assigned engineer can resolve; manager + project owner can reopen; rework tracking)
  - POST /rework → create rework task (body: { issue_id, task_title, description, assigned_to_engineer_id }); authz: assigned engineer + manager + project owner
  - GET /drawings → list drawings for submission (authz: owner + engineer assigned + manager + project owner)
  - POST /drawings → upload drawing with version (body: { submission_id, title, file }); returns version number; authz: engineer assigned; version tree controlled
  - GET /drawings/:id → return drawing with version (authz: owner + engineer assigned + manager + project owner)
  - PATCH /drawings/:id → update drawing metadata (authz: same; version increments on content change)
  - GET /progress/calculation → calculate progress % from approved stages only (body: { project_id }); returns approved_count, total_count, percent; authz: project owner + manager + eng manager

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> StageAssigned
    StageAssigned --> StageInProgress : eng submits
    StageInProgress --> StageBlocked : blocker encountered
    StageInProgress --> StageSubmitted : eng submits for review
    StageSubmitted --> StageChangesRequested : eng manager requests changes
    StageSubmitted --> StageApproved : eng manager approves
    StageApproved --> StageRejected : eng manager rejects
    StageRejected --> StageReopenRequested : formal reopen procedure
    StageReopenRequested --> StageInProgress : reopen approved

    note right of Stages
      id, project_id, stage_name (enum: Assigned/In Progress/Blocked/Submitted/Changes Requested/Approved/Rejected),
      status, parent_stage_id, eng_manager_approval, approved_at, created_at, updated_at
    end note

    note right of Submissions
      id, stage_id, engineer_id, title, type (7 enum), status, created_at, updated_at
    end note

    note right of Measurements
      id, submission_id, field, value, unit, validated, created_at, updated_at
    end note

    note right of Photos
      id, submission_id, version, storage_key, captured_at, engineer_id, annotations, dimensions, created_at, updated_at
    end note

    note right of Issues
      id, project_id, stage_id, title, description, assigned_to_engineer_id, severity, status, created_at, updated_at
    end note

    note right of Rework
      id, issue_id, task_title, description, status, created_at, updated_at, resolved_at
    end note

    note right of Drawings
      id, submission_id, version, storage_key, title, description, created_at, updated_at
    end note
```

*Entities: stages (id, project_id, stage_name (enum: Assigned/In Progress/Blocked/Submitted/Changes Requested/Approved/Rejected), status, parent_stage_id (for reopen), eng_manager_approval, approved_at, created_at, updated_at), submissions (id, stage_id, engineer_id, title, type (7 enum: Daily Site Report/Work Progress Report/Material Usage Report/Quality Inspection Report/Delay Report/Site Observation Report/Technical Report), status, created_at, updated_at), measurements (id, submission_id, field, value, unit, validated, created_at, updated_at), photos (id, submission_id, version, storage_key, captured_at, engineer_id, annotations, dimensions, created_at, updated_at), issues (id, project_id, stage_id, title, description, assigned_to_engineer_id, severity: low/medium/high/critical, status: open/in-progress/resolved/closed, created_at, updated_at), rework (id, issue_id, task_title, description, status, created_at, updated_at, resolved_at), drawings (id, submission_id, version, storage_key, title, description, created_at, updated_at), stage_transitions (id, from_stage, to_stage, approved_by, approved_at, reason, created_at, updated_at)).

## Web deliverables

- erp-web:
  - Stage progress dashboard: approved stages only (not all stages × 100%); progress % display; filter by project; export
  - Stage state transition UI: dropdown with defined paths; reason required; eng manager approval for approve/reject/request changes; reopen formal procedure
  - Checklists manager: create checklists per stage; items (mandatory/optional); mark mandatory as completed; view progress within checklist
  - 7 site-report types submission forms: type selector + required fields per type; photo upload; measurements input; submit to stage; list existing reports per type
  - Measurements input: field + value + unit; Zod validation per report type; list measurements per submission; edit after submit (limited)
  - Photo upload with versioning: resumable upload with retry (no offline queue); version chain (v1, v2, v3...); metadata view; gallery display
  - Submission review/approve/reject/reopen interface: list pending submissions; eng manager reviews; buttons: Approve, Reject, Request Changes, Reopen (formal procedure); audit entry on each action
  - Issues & rework list: create issue; assign to engineer; track resolution; create rework task; resolve issue; close rework; list all issues per project
  - Drawings gallery with versions: upload drawing; version tree display; view each version; metadata; download; delete old versions (retain last 3)
  - Progress % calculation from approved stages only: numeric display; tool-tip explains excludes blocked/submitted/etc.; visible to customer as approved-stage progress only
  - Global CSS with RTL-friendly properties
  - Audit log entries visible for all stage transitions, submissions, issues, rework, drawings

## Mobile deliverables

- customer-mobile:
  - Stage progress view: approved stages only progress %; stage state read-only; linked to project
  - Checklist viewing: view mandatory items status; cannot mark (engineer responsibility)
  - Site report viewing: list reports per type; read-only; photos included; cannot submit (engineer responsibility)
  - Issue viewing: list issues assigned; read-only; rework status
- engineer-mobile:
  - Stage progress view: current stage state (Assigned→In Progress→...); can transition stage (with reason); progress % from approved stages only
  - Checklist viewing: view mandatory items; cannot mark (but can see status); mandatory requirement gate
  - Site report submission: select type (7 options) + title + description + photos (resumable upload with retry) + measurements; submit to stage; view own submitted reports
  - Measurements view: input field + value + unit; Zod validation; see own measurements per submission
  - Issue submission: create issue (title, description, severity); assign to engineer (own or team); track resolution; see rework tasks
  - Drawing view: list drawings for own submissions; view version tree; can upload new version (resumable with retry)

## Security & authorization rules

- Engineers see only assigned projects/units (server-side ownership on every endpoint)
- Stage submission requires Engineering Manager approval (not auto-complete); reopen requires formal procedure + eng_manager_approval
- Progress % = approved stages only (not all stages); customers see approved-stage progress only; internal dashboards may show all stages but customers only approved
- 7 site-report types: engineer can submit; manager can view all; customers see only their contract's reports; no cross-tenant data access
- Photo/video capture: resumable upload with retry (no offline queue); metadata owned by project; no PII in photo annotations (mask national ID if present)
- Measurements: validated via Zod per report type; cannot manually inflate; linked to submission + stage
- Issues: assigned to specific engineer; manager can reopen; rework tracking with assignment; cannot self-resolve without resolution task
- Drawings: version controlled; access controlled by submission ownership; cannot overwrite another's drawing version; version tree immutable
- Change/reopen requires formal procedure: eng_manager_approval + reason documented; audit log entry mandatory
- no dangerouslySetInnerHTML without vetted sanitizer; no target="_blank" without rel="noopener noreferrer"

## Test plan

- Stage state machine transition tests: all defined paths including reopen cycle; reason required on transition; eng_manager_approval required for approve/reject/request changes; reopen requires formal procedure + approval
- 7 site-report type tests: each type has required fields (Zod validation); can submit per type; list reports filtered by authz; measurements validated per type
- Photo/video capture tests: resumable upload with retry (simulate network failure → retry succeeds); version chain works (v1, v2, v3); metadata stored correctly; no offline queue (blocking "no connection" state)
- Submission workflow tests: engineer submits → eng manager approves/rejects/requests changes; reopen with formal procedure + approval; audit entry on each action; can reopen only once per cycle
- Issues & rework lifecycle tests: create issue → assign → resolve → create rework → resolve rework → close; reopen issue → new rework cycle
- Drawings version tests: upload → version 1; upload new version → version 2; version tree; access control; cannot overwrite another's version
- Progress % calculation tests: approved stages only (not all); edge case: all blocked → 0%; all approved → 100%; mix → correct percentage; customer sees approved only
- erp-web engineering-quality UI tests: stage dashboard renders; checklists render; 7 report forms work; photo upload; measurements; submission workflow; issues list; drawings gallery; progress %
- Negative authZ tests: engineer's unrelated project → 403; customer sees no internal costs/profit; engineer cannot submit report for unassigned project; reopen without approval → 403

## Acceptance criteria

- Stage state machine follows defined paths with reopen cycle (all transitions tested)
- Checklists have mandatory-requirement gate (mandatory items must be marked before proceed)
- Typed measurements schema: structured measurements per stage (dimensions, percentages, ratings) validated via Zod; stored per submission and retrievable
- All 7 site-report types work with required fields and Zod validation; photos attached; measurements validated
- Submission reviewed/approved/rejected/reopened with audit entries; reopen requires formal procedure + eng_manager_approval
- Issues tracked with rework; rework has assignment + resolution; closure flow works
- Drawings with version control: upload → version 1 → version 2; version tree; access control; cannot overwrite
- Progress % = approved stages only (not all stages); customer sees approved-stage progress only
- Approvals engine: stage approval flow works with Engineering Manager sign-off; progress % = approved stages only; completion notifications only after approval
- PDF rendering: site report and drawing PDF generation renders correctly; template is configurable; Arabic text layout are correct
- Gate: all engineering-quality tests pass in CI

## Risks & open decisions

| #   | Risk                                                                                                         | Mitigation                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 1   | Stage state machine: ensure progress % = approved stages only; incomplete stages cannot be shown as complete | Server-side approval check before any stage-complete notification; approved stages immutable except formal reopen   |
| 2   | Engineering quality metrics: data quality across services                                                    | Define metrics in packages/contracts; tested; no string-concatenate SQL for metric calculations                     |
| 3   | Open question: 3D load failure impact on unit display                                                        | 3D load failure must not block basic unit data; fallback UI without 3D; room linked by stable Room ID never by name |
| 4   | Open question: idempotency key scope per endpoint                                                            | Define per-endpoint in packages/contracts; tested; replay prevention with token reuse detection                     |

## Definition of done

- Engineering-quality service typechecks/builds green (TS strict, no errors)
- All 7 site-report forms work end-to-end (submit → store → view)
- Stage state machine has reopen flow (tested in CI)
- erp-web engineering-quality UI compiles (stage dashboard, checklists, 7 report forms, measurements, photo upload, submission workflow, issues, drawings, progress %)
- Gate: all engineering-quality tests pass in CI

## Step breakdown

7.1 Build stage state machine use case (with reopen cycle)
7.2 Implement 7 site-report types
7.3 Create typed measurements schema
7.4 Build photo/video capture repo with versioning
7.5 Implement submission review/approve/reject/changes/reopen workflow
7.6 Create issues & rework tracking
7.7 Implement drawings with version control
7.8 Build progress calculation from approved stages only
7.9 Build erp-web engineering-quality UI
7.10 Build mobile engineering-quality screens
7.11 Write engineering-quality test suite
