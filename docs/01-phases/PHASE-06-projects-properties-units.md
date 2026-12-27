# PHASE-06: Projects, Properties & Units

## Status

PLANNED

## Goal

Build the project service (project creation from approved contract, properties, units, rooms with stable Room ID, configurable stage templates, schedule, budget, tasks, assignments, change orders, 3D node mapping). This phase establishes the core project delivery infrastructure linking contracts to units to rooms to stages.

## In scope

- Project service: project creation from approved contract; property management; unit management with stable Room ID (never by name); stage templates (configurable); schedule generation; budget tracking; task assignments; change orders; 3D node mapping (Room ID ↔ glTF node); event publishing for project milestones
- Configurable stage templates: pre-defined sets of stages (e.g., "Finishing Stages": Assigned→In Progress→Blocked→Submitted→Changes Requested→Approved→Rejected) that can be attached to projects
- Task management: create tasks, assign to engineers, due dates, status tracking (todo/in-progress/done)
- Change orders: create, review, approve/reject; link to project/room/stage; cost impact tracking
- 3D node mapping: stable Room ID (never name) ↔ glTF node mapping; read-only reference; each room has exactly one Room ID
- Event publishing for project milestones (via outbox/RabbitMQ)
- erp-web project UI: creation wizard, property/unit management, stage template, schedule, budget, tasks, change orders, 3D mapping compiles
- Approvals engine: stage approval flow works with Engineering Manager sign-off; progress % = approved stages only; completion notifications only after approval
- PDF rendering: site report and drawing PDF generation renders correctly; template is configurable; Arabic text layout are correct
- Gate: all projects tests pass in CI

## Out of scope

- Full BIM integration (glTF/GLB rendering; Phase 2+)
- Change order cost approval workflow beyond financial limits (Phase 9)
- Project closeout formalities (Phase 2+)
- External BIM software integration (Phase 2+)

## Requirement references

- ERP_COMPANY.md: §4 (Projects/Properties/Units — project creation, properties, units, rooms, stages)
- CUSTOMER_APP.md: §3 (Project Progress — linked to approved contract stages)
- ENGINEER_APP.md: §4 (My Assigned Projects), §5 (Assigned Units), §6 (Unit Details), §7 (Finishing Stages — state machine), §8 (Task Management), §9 (Checklists & Technical Requirements), §10 (Photo & Media Capture), §11 (Site Reports), §12 (Measurements & Quality Inspection), §13 (Stage Submission), §14 (Issues & Rework), §15 (Purchase Requests), §16 (Drawings & Technical Documents), §17 (Notifications & Alerts), §18 (Connectivity & Sync Status), §19 (Work History), §20 (Profile & Settings), §21 (Help & Support)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — resource ownership), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for project service setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before project service can enforce tenancy on project/unit data and track engineer assignments.
- P03 (HR & Organization): Employee data from PHASE-03 (employees, departments, project assignments) is needed for project creation from contracts and for engineer assignment validation.
- P04 (CRM & Sales): Lead and customer data from PHASE-04 are required before projects can be created from approved contracts.
- P05 (Quotations & Contracts): Approved contracts are required before projects can be created; contract linkage and unit mapping depend on contract data from P05.

## Layer impact (L1–L5)

- L1 UI: erp-web: project creation wizard (from contract), property/unit/room management, stage template configurator, schedule view, budget tracker, task assignments, change orders list, 3D viewer integration; mobile apps: project view (read-only), unit details with room list, task list, stage progress view, 3D node mapping reference
- L2 API: projects API endpoints (DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware); no business logic.
- L3 business: project use cases (project creation from contract; stage template attachment; task assignment; change order workflow; 3D node mapping); schedule generation; budget tracking. Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: project repos (PostgreSQL: projects, properties, units, rooms, stage_templates, tasks, change_orders, 3d_node_mappings); RabbitMQ adapters for milestone events. Implements business/ports. Parameterised SQL only.
- L5 db: projects table (id, contract_id, name, description, status, stage_template_id, budget, schedule_json, created_at, updated_at); properties table (id, project_id, name, description, created_at, updated_at); units table (id, project_id, room_id (stable, never name), unit_number, area, created_at, updated_at); rooms table (id, unit_id, room_id (stable, immutable), name, gltf_node_id, created_at, updated_at); stage_templates table (id, name, stage_definition (JSON), created_at, updated_at); tasks table (id, project_id, engineer_id, title, description, status, due_date, created_at, updated_at); change_orders table (id, project_id, room_id, title, description, cost_impact, status: draft/submitted/under_review/approved/rejected, created_at, updated_at); 3d_node_mappings table (id, room_id, gltf_node_id, created_at, updated_at).

## Backend deliverables

- project service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /projects → create project from approved contract (body: { contract_id, name, description, stage_template_id, budget, initial_schedule_days }); authz: sales manager + Engineering Manager; contract must be in approved status
  - GET /projects → list projects (query: contract_id, stage_template_id, status, budget_range; authz: owner + assigned rep + manager + engineer assigned to unit)
  - GET /projects/:id → return project (authz: owner + assigned rep + manager + engineer assigned to unit; includes units and stage template)
  - PATCH /projects/:id → update project (body: { name, description, budget, stage_template_id, schedule_json }); authz: manager + eng manager
  - POST /projects/:id/attach-stage-template → attach stage template (body: { stage_template_id, override_stages? }); authz: manager + eng manager
  - GET /projects/:id/stage-template → return attached stage template (authz: owner + manager + eng manager)
  - POST /properties → create property (body: { name, description, project_id }); authz: project owner + manager + eng manager
  - GET /properties/:id → return property (authz: owner + manager + eng manager)
  - POST /units → create unit (body: { project_id, room_id (stable, immutable), unit_number, area, initial_rooms [] }); authz: project owner + manager + eng manager; room_id must be unique across all units; never derived from name
  - GET /units → list units (query: project_id, room_id, area_range; authz: project owner + manager + eng manager + engineer assigned)
  - GET /units/:id → return unit (authz: owner + manager + eng manager + engineer assigned; includes room with room_id and gltf_node mapping)
  - PATCH /units/:id → update unit (body: { area, initial_rooms [] }); authz: owner + manager + eng manager; room_id immutable (cannot be changed)
  - POST /tasks → create task (body: { project_id, engineer_id, title, description, status: todo/in-progress/done, due_date }); authz: project owner + manager + eng manager; engineer_id must be assigned to project
  - GET /tasks → list tasks (query: project_id, engineer_id, status; authz-dependent)
  - GET /tasks/:id → return task (authz: owner + engineer assigned + manager + project owner)
  - PATCH /tasks/:id → update task status (authz: engineer for own; manager + project owner can reopen)
  - POST /change-orders → create change order (body: { project_id, room_id, title, description, cost_impact, status: draft }); authz: project owner + manager + eng engineer assigned to room
  - GET /change-orders → list change orders (query: project_id, status, room_id; authz-dependent)
  - GET /change-orders/:id → return change order (authz: owner + assigned eng + manager + project owner)
  - PATCH /change-orders/:id → update change order status (authz: manager + eng manager for approve/reject; engineer can submit)
  - POST /3d-node-mappings → create 3D node mapping (body: { room_id, gltf_node_id, node_name, notes }); authz: project owner + manager + eng manager; room_id must exist in units table
  - GET /3d-node-mappings → list mappings (authz: project owner + manager + eng manager)
  - GET /3d-node-mappings/:id → return mapping (authz: owner + manager + eng manager)
  - Event publishing: on project creation → milestone "project_created"; on stage template attachment → milestone "stage_attached"; on change order submitted → milestone "change_order_submitted"; on task assigned → milestone "task_assigned"

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    PROJECT ||--|{ PROPERTY : has properties
    PROJECT ||--|{ UNIT : has units
    UNIT ||--|{ ROOM : contains rooms
    PROJECT ||--|{ TASK : has tasks
    PROJECT ||--|{ CHANGE_ORDER : has change orders

    PROJECT {
        int id PK
        int contract_id FK
        varchar name
        text description
        varchar status
        int stage_template_id FK
        numeric budget
        jsonb schedule_json
        timestamp created_at
        timestamp updated_at
    }

    PROPERTY {
        int id PK
        int project_id FK
        varchar name
        text description
        timestamp created_at
        timestamp updated_at
    }

    UNIT {
        int id PK
        int project_id FK
        varchar room_id (stable, immutable, never name)
        varchar unit_number
        numeric area
        jsonb initial_rooms
        timestamp created_at
        timestamp updated_at
    }

    ROOM {
        int id PK
        int unit_id FK
        varchar room_id (stable, immutable)
        varchar name
        varchar gltf_node_id
        timestamp created_at
        timestamp updated_at
    }

    TASK {
        int id PK
        int project_id FK
        int engineer_id FK (assigned engineer)
        varchar title
        text description
        varchar status
        int due_date FK
        timestamp created_at
        timestamp updated_at
    }

    CHANGE_ORDER {
        int id PK
        int project_id FK
        int room_id FK (link to rooms table)
        varchar title
        text description
        numeric cost_impact
        varchar status
        timestamp created_at
        timestamp updated_at
    }
```

## Web deliverables

- erp-web:
  - Project creation wizard: from approved contract → name/description → stage template → budget → initial schedule; auto-create units from contract units
  - Property management: add/edit properties per project; view property details
  - Unit management: add units with stable Room ID (never auto-derived from name); view unit details; Room ID immutable
  - Stage template configurator: select from pre-defined sets ("Finishing Stages", "Electrical", "Plumbing", etc.); override stages if needed
  - Schedule view: Gantt-like view or list of milestones; days remaining; critical path highlight
  - Budget tracker: total budget vs spent (tasks + change orders); remaining budget; alert if over budget
  - Task assignments: list tasks; assign to engineer; due date; status (todo/in-progress/done); reopen if needed
  - Change orders list: create new; view all for project; status (draft/submitted/under_review/approved/rejected); cost impact; approve/reject
  - 3D viewer integration: Room ID ↔ glTF node mapping list; export mapping data; reference for BIM teams
  - Event log: milestone events published (project_created, stage_attached, change_order_submitted, task_assigned)
  - Global CSS with RTL-friendly properties
- Mobile deliverables exposure: project view, unit details, task list, stage progress

## Mobile deliverables

- customer-mobile:
  - Project view (read-only): project name, status, budget, stage progress (approved stages only per CUS rules)
  - Unit details: room_id (stable), unit_number, area; read-only; linked to project
  - Task list: view tasks assigned to engineers (read-only for customer)
  - Stage progress view: approved stages only (not all stages)
- engineer-mobile:
  - Project view: assigned projects only; project name, status, budget, stage template
  - Unit details: room_id (stable), unit_number, area; own assigned units; Room ID immutable; linked to glTF node
  - Task list: view own tasks; update status (todo→in-progress→done); reopen if needed by manager
  - Stage progress view: current stage state (Assigned→In Progress→...); can submit stage changes
  - 3D node mapping reference: view Room ID ↔ glTF node mappings for own assigned rooms
  - Change order view: own change orders; status; can submit for review

## Security & authorization rules

- Engineers see only assigned projects/units (server-side ownership on every endpoint)
- Customers see only their contract's projects/units (linked by contract_id → project → unit)
- Project creation from approved contract only (contract must be in approved status before project can be created)
- Room ID is stable and immutable: once set, cannot be changed; never derived from name; any change requires formal reopen procedure
- Change orders require approval: engineer can submit; manager approves/rejects; project owner can view all
- 3D node mapping is read-only reference: does not convey ownership; only maps Room ID to glTF node for rendering
- Budget tracking: project owner + manager can view spent; engineers cannot reparent budget; no cross-project expense reparenting
- Task assignment: engineer_id must be assigned to the project; cannot assign to unassigned engineer
- Stage template: can be attached during project creation or later by manager/eng manager only

## Test plan

- Project creation from contract tests: contract must be approved; project created with correct contract_id; units from contract linked
- Unit/room management tests: unit created with stable Room ID (not auto-derived from name); Room ID immutable PATCH; uniqueness constraint
- Stage template configurator tests: attach template; override stages; list attached template; authz per endpoint
- Task assignment tests: create task with valid engineer_id; list tasks per project/engineer; update status; reopen by manager
- Change order workflow tests: create in draft; submit; manager approve/reject; cost impact tracked; authz per status transition
- 3D node mapping tests: create mapping with valid room_id; list mappings; authz; room_id immutability on unit PATCH
- Event publishing tests: milestone events published via outbox/RabbitMQ; consumer processes; idempotent
- Negative authZ tests: engineer's unrelated project → 403; customer's other contract's project → 403; engineer reparenting budget → 403; Room ID change on unit → 403
- project service typechecks/builds green across all layers

## Acceptance criteria

- Project created from approved contract; units from contract auto-linked; stage template attachable
- Units have stable Room IDs (not auto-derived from name); Room ID immutable; uniqueness enforced
- Stage templates configurable (pre-defined sets + override); attached to project; listable
- Tasks assignable to engineers; status tracking (todo/in-progress/done); reopen by manager
- Change orders: create → submit → manager approve/reject → cost impact tracked
- 3D node mapping: Room ID ↔ glTF node mapping; read-only; does not convey ownership
- erp-web project UI compiles: creation wizard, property/unit management, stage template, schedule, budget, tasks, change orders, 3D mapping
- Approvals engine: stage approval flow works with Engineering Manager sign-off; progress % = approved stages only; completion notifications only after approval
- PDF rendering: site report and drawing PDF generation renders correctly; template is configurable; Arabic text layout are correct
- Gate: all projects tests pass in CI

## Risks & open decisions

| #   | Risk                                                                                                                                | Mitigation                                                                                                                                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Project data: ensure national ID is only collected where requirement needs it, field-level encrypted, never logged, never in events | Default: do not collect national ID in project creation; if required, AES-256-GCM encryption with key manager; masked in UI/API; dedicated permission; audited |
| 2   | Stable Room ID vs. name: mapping confusion over time                                                                                | Room ID is stable UUID; never change by name; UI shows both but API uses Room ID only; migration script if rename ever needed                                  |
| 3   | Open question: 3D node mapping maintenance                                                                                          | 3D load failure must not block basic unit data; fallback UI without 3D; Room ID ↔ node mapping versioned                                                       |
| 4   | Open question: change order cost approval limits                                                                                    | Define financial limits in packages/contracts; tested; workflow for approvals beyond limits in Phase 9                                                         |

## Definition of done

- Project service typechecks/builds green (TS strict, no errors)
- erp-web project UI compiles (creation wizard, property/unit management, stage template, schedule, budget, tasks, change orders, 3D mapping)
- Gate: all projects tests pass in CI
- Step breakdown completed and verified:
  6.1 Build project service (creation from contract, properties, units, rooms with stable Room ID)
  6.2 Create stage templates configurator
  6.3 Implement schedule, budget, task management
  6.3 Create change order workflow
  6.4 Implement 3D node mapping (Room ID ↔ glTF)
  6.5 Build erp-web project UI components
  6.6 Build mobile project/unit views
  6.7 Write project service test suite

## Step breakdown

6.1 Build project service (creation from contract, properties, units, rooms with stable Room ID)
6.2 Create stage templates configurator
6.3 Implement schedule, budget, task management
6.3 Create change order workflow
6.4 Implement 3D node mapping (Room ID ↔ glTF)
6.5 Build erp-web project UI components
6.6 Build mobile project/unit views
6.7 Write project service test suite
