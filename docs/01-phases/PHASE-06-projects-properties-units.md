# PHASE-06: Projects, Properties & Units (Part 1)

## Status

PLANNED

## Goal

Deliver the first part of the `projects` service: projects from approved contracts, properties, units, rooms with a stable Room ID, stage templates, schedule, budget, tasks, assignments, change orders and scoped read APIs.

## In scope

- Project creation from an approved contract, with customer and property data
- Properties and units belonging to a project
- Rooms inside a unit, each with a stable Room ID, area and dimensions when available
- Configurable finishing-stage templates and stages per unit and room
- Execution schedule
- Project budget (EGP pounds decimal strings, numeric(19,4) per ADR-0013)
- Tasks with description, dates, priority, instructions and assignee
- Assignment of the responsible engineer and team to projects and units
- Project and unit status tracking
- Change orders recording changes to the project scope
- Mapping between Room ID and 3D model nodes
- Scoped read APIs for engineers (projects, units, unit details, rooms)
- Arabic search and status filters for projects and units

## Out of scope

- Stage state transitions, checklists, reports, submissions and approvals (PHASE-07)
- Purchase requests (PHASE-08)
- Project cost and accounting (PHASE-09)
- Engineer App screens (PHASE-11) and Customer App screens (PHASE-12)

## Requirement references

- ERP_COMPANY.md: §4 (إدارة المشروعات والعقارات والوحدات السكنية (Projects / Properties / Units))
- ENGINEER_APP.md: §4 (My Assigned Projects)
- ENGINEER_APP.md: §5 (Assigned Units)
- ENGINEER_APP.md: §6 (Unit Details)
- ENGINEER_APP.md: §7 (Rooms Management)
- ENGINEER_APP.md: §9 (Task Management)
- CUSTOMER_APP.md: §2 (وحدتي والعرض ثلاثي الأبعاد)

## Depends on

- PHASE-00: monorepo, shared packages, CI
- PHASE-01: identity, roles, assignment-scoped authorization, Arabic normaliser
- PHASE-02: notifications, media, outbox, idempotency
- PHASE-03: employees and assignments
- PHASE-04: customers
- PHASE-05: contracts

## Layer impact (L1–L5)

- L1 UI: erp-web project, unit, room, template, schedule, budget and assignment screens
- L2 API: DTOs, Zod validation, problem+json, authN/authZ middleware
- L3 business: project creation, assignment and ownership policies, change-order rules
- L4 data: Drizzle repositories, outbox, event consumers
- L5 DB: `projects_db` migrations

## Backend deliverables

- `projects` service scaffolded with `api/business/data/db`
- `GET/POST/PATCH /v1/projects`, `/v1/units`, `/v1/rooms`, `/v1/stages`, `/v1/tasks`
- `/v1/3d/*` room-to-node mapping
- Events published: `projects.project.created`, `projects.unit.created`, `projects.task.assigned`
- Events consumed: `sales.contract.created` (the project is created only for an approved contract), `org.employee.deactivated`

## Data model

```mermaid
erDiagram
    PROJECT {
        uuid id PK
        uuid tenant_id
        uuid contract_id
        uuid customer_id
        string code UK
        string status
        decimal budget
    }
    PROPERTY {
        uuid id PK
        uuid project_id FK
        string address
    }
    UNIT {
        uuid id PK
        uuid property_id FK
        string number
        string status
    }
    ROOM {
        uuid id PK
        uuid unit_id FK
        string name
        decimal area
    }
    STAGE {
        uuid id PK
        uuid unit_id FK
        uuid room_id FK
        uuid template_id
        date start_date
        date due_date
    }
    TASK {
        uuid id PK
        uuid stage_id FK
        uuid assignee_id
        string priority
        date due_date
    }
    ASSIGNMENT {
        uuid id PK
        uuid project_id FK
        uuid unit_id FK
        uuid employee_id
        string role
    }
    CHANGE_ORDER {
        uuid id PK
        uuid project_id FK
        string description
        uuid created_by
    }
    ROOM_3D_NODE {
        uuid id PK
        uuid room_id FK
        string node_id
    }
    PROJECT ||--o{ PROPERTY : has
    PROPERTY ||--o{ UNIT : contains
    UNIT ||--o{ ROOM : contains
    UNIT ||--o{ STAGE : has
    STAGE ||--o{ TASK : has
    PROJECT ||--o{ ASSIGNMENT : staffed_by
    PROJECT ||--o{ CHANGE_ORDER : changes
    ROOM ||--o| ROOM_3D_NODE : maps_to
```

## Web deliverables

- Project list and detail with search and status filters
- Property, unit and room management
- Stage template editor, schedule and budget screens
- Task and assignment management
- Change order screen

## Mobile deliverables

- None. Scoped APIs are delivered here; Engineer App screens are built in PHASE-11 and Customer App screens in PHASE-12.

## Security & authorization rules

- An engineer reads only assigned projects and units, enforced on every endpoint including single-resource reads
- A worker reads only assigned tasks
- The Engineering Manager assigns engineers and follows projects within their scope
- A customer reads only their own unit, rooms and 3D mapping, without budget, costs or internal notes
- Engineer and worker responses never contain budget or financial values
- Every endpoint has negative authorization tests
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Unit tests for creation, assignment and change-order rules
- Integration tests for migrations and event consumers
- Authorization tests: unassigned engineer, other customer, worker on another task, other tenant, expired token
- Playwright test for project and unit screens

## Acceptance criteria

- [ ] A project is created only from an approved contract and only once per contract event
- [ ] Properties and units are registered under their project
- [ ] Room IDs never change when a room is renamed
- [ ] Stages are generated from a configurable template and can be adjusted per project
- [ ] The execution schedule stores start and due dates
- [ ] The budget is stored as numeric(19,4) and is hidden from engineers, workers and customers
- [ ] A task holds assignee, dates, priority and instructions
- [ ] Only authorised managers assign engineers; an unassigned engineer receives 403
- [ ] Project and unit status is visible and filterable
- [ ] Every scope change is recorded as a change order with its author
- [ ] A 3D node maps to a Room ID, never to a room name
- [ ] Engineer read APIs return only assigned records
- [ ] Arabic search matches hamza, ta-marbuta and tashkeel variants

## Risks & open decisions

- 3D model format is not selected (decided with the Customer App viewer)
- Whether a change order needs customer approval is not defined in the requirements

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

6.1 Scaffold `projects` with project, property, unit and room migrations.
CI: build, layers and migration integration test.

6.2 Project creation from contract events.
CI: idempotent consumer test.

6.3 Stage templates, schedule and budget.
CI: projects unit tests.

6.4 Tasks and assignments with scoped authorization.
CI: negative authorization tests.

6.5 Change orders, status and search.
CI: change-order and normaliser parity tests.

6.6 3D mapping and scoped read APIs.
CI: ownership and mapping tests.

6.7 erp-web screens.
CI: Playwright test for project and unit screens.
