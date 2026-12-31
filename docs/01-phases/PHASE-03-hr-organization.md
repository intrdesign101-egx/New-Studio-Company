# PHASE-03: HR & Organization

## Status

PLANNED

## Goal

Build the org service (employees, departments, managers, skills, project assignments, leave/attendance feature-flagged), and HR web UI with profile data for ENG §21. This phase establishes the organizational hierarchy and employee management infrastructure used across all products.

**Ownership note (P01/P03/P06):** Identity owns accounts/roles (PHASE-01); org owns employee records and assignments (this phase); projects owns unit assignment (PHASE-06). An engineer sees only units/projects assigned to them, enforced server-side on every endpoint. HR creates employees; identity provisions accounts.

## In scope

- Org service: employee CRUD, department tree, manager hierarchy, skill tags, project assignments, leave/attendance requests (feature-flagged), attendance caching in Redis
- Feature-flagged leave/attendance system: enabled/disabled via feature flag; requests stored but processed only when flag on
- HR web UI: org chart view, employee directory, department pages, manager span-of-control, leave request form (feature-flagged), attendance dashboard
- Profile data for ENG §21: employee profile showing assignment data, department, manager, skills
- Employee table with department_id, manager_id, skills (JSON array), project_assignments (JSON)
- Department table with parent_id for tree structure
- Manager hierarchy resolution queries
- Gate: all org tests pass in CI

## Out of scope

- Payroll salary calculation (Phase 9 finance)
- Performance review workflow (Phase 2+)
- Employee onboarding/offboarding full lifecycle (Phase 2+)
- Integration with external HRIS (config-driven only)
- Complex shift scheduling (basic leave requests only)

## Requirement references

- ERP_COMPANY.md: §1 (إدارة الموارد البشرية والموظفين (HR & Workforce) — إنشاء حساب مستقل لكل موظف، تحديد دور وصلاحيات، إدارة الملفات والبيانات الوظيفية، إدارة مهارات الموظفين، إدارة الإدارات والمديرين، تسجيل تكليفات الموظفين بالمشروعات، إدارة الإجازات والحضور والانصراف)
- ENGINEER_APP.md: §21 (Profile & Settings — الاسم، الصورة الشخصية، البريد الإلكتروني، رقم الموظف، المسمى الوظيفي، القسم، المدير المباشر، رقم الهاتف)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — server-side ownership checks, no self-elevation, RBAC)
- BOOTSTRAP_PROMPT.md: §7 Step E gate (fresh-context review, CI green on exact SHA, gate hook)

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for org service setup.
- P01 (Identity Access Tenancy): User repo patterns and authentication/authorization from PHASE-01 are required before org service can enforce tenancy on employee data.

## Layer impact (L1–L5)

- L1 UI: erp-web org chart view, employee directory; mobile apps: profile view showing assignment data (ENG §21). No business rules. Talks to gateway via api-client.
- L2 API: org API endpoints (employee CRUD, department tree, manager hierarchy, skill tags, project assignments, leave requests). DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware. No business logic.
- L3 business: org use cases (employee creation with department/manager; project assignment resolution; leave request with feature-flag check). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: org repos (PostgreSQL: employees, departments, project_assignments, leave_requests); Redis caching for attendance. Implements business/ports. Parameterised SQL only.
- L5 db: employees table (id UUIDv7, name, email, department_id UUIDv7 FK, manager_id UUIDv7 FK self-ref, skills JSON, project_assignments JSON, employment_status, created_at, updated_at); departments table (id UUIDv7, name, parent_id UUIDv7 FK self-ref, created_at, updated_at); leave_requests table (id UUIDv7, employee_id UUIDv7 FK, type, status, days, reason, start_date, end_date, created_at, updated_at).

## Backend deliverables

- org service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /employees → create employee (requires Engineering Manager role; email unique; department_id, manager_id FK)
  - GET /employees/:id → return employee (authz: own only; managers see team; HR full access)
  - GET /employees → list employees (query: department_id, manager_id, status, skills search; authz-dependent)
  - PATCH /employees/:id → update employee (authz: own only or manager of team or HR)
  - GET /departments → list departments (tree structure with parent_id; authz-dependent)
  - GET /departments/:id → return department with employee count and manager
  - GET /manager/hierarchy → return manager tree for a given account (authz: own only or HR)
  - POST /project-assignments → assign employee to project (authz: HR or manager of employee)
  - DELETE /project-assignments/:id → remove project assignment (authz: HR or manager of employee)
  - POST /leave-requests → create leave request (feature-flagged: stored but processed only when flag on; body: { type: 'paid'/'unpaid', days, reason, start_date, end_date })
  - GET /leave-requests → list leave requests (authz: own only or HR/manager of requester)
  - PATCH /leave-requests/:id → update leave request status (authz: HR only; status: pending/approved/rejected)
  - GET /attendance/cache → Redis-cached attendance data (daily punch-in/punch-out aggregated)
  - POST /attendance/cache/update → update Redis attendance cache (cron-driven or webhook from time tracker)
- Feature-flag mechanism: simple key-value store in Redis or Postgres; flags evaluated in L3 business logic before processing leave requests

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    EMPLOYEE ||--|{ DEPARTMENT : "belongs to"
    EMPLOYEE ||--|{ EMPLOYEE : "manages"
    EMPLOYEE ||--|{ PROJECT_ASSIGNMENT : "assigned to"
    EMPLOYEE ||--|{ LEAVE_REQUEST : "requests"

    DEPARTMENT ||--|{ EMPLOYEE : "has employees"
    DEPARTMENT ||--o{ DEPARTMENT : "parent department"

    EMPLOYEE {
        uuid id PK
        varchar name
        varchar email UK
        uuid department_id FK
        uuid manager_id FK "self-reference"
        jsonb skills
        jsonb project_assignments
        varchar employment_status
        timestamp created_at
        timestamp updated_at
    }

    DEPARTMENT {
        uuid id PK
        varchar name
        uuid parent_id FK "self-reference"
        timestamp created_at
        timestamp updated_at
    }

    PROJECT_ASSIGNMENT {
        uuid id PK
        uuid employee_id FK
        uuid project_id FK
        varchar role
        timestamp created_at
        timestamp updated_at
    }

    LEAVE_REQUEST {
        uuid id PK
        uuid employee_id FK
        varchar type
        varchar status
        int days
        varchar reason
        timestamp start_date
        timestamp end_date
        timestamp created_at
        timestamp updated_at
    }
```

## Web deliverables

- erp-web:
  - Org chart view: hierarchical tree of departments and employees
  - Employee directory: searchable list with filters (department, manager, status, skills)
  - Department pages: view department details, employee count, manager span-of-control
  - Manager span-of-control dashboard: how many direct reports each manager has
  - Leave request form (feature-flagged): type selector, days, reason, start/end date; only shown when flag enabled
  - Attendance dashboard: daily punch-in/punch-out aggregated view (Redis-cached)
  - Employee profile page: showing assignment data (linked to ENG §21)
  - Global CSS with RTL-friendly properties
  - Feature flag toggle in HR admin: enable/disable leave/attendance

## Mobile deliverables

- engineer-mobile:
  - Profile view: showing assignment data from org service (department, manager, skills); read-only, linked to ENG §21
  - Department browse: list departments, view employee count
  - Leave request submission (if flag enabled): mobile-optimized form
  - Manager span-of-control view: see team attendance and assignments
- customer-mobile:
  - No org/profile data access (customer app does not display employee org data per §3.2 scope)

## Security & authorization rules

- Engineers see only assigned projects/units (server-side checks on every org endpoint)
- Managers see their team: direct reports only; cannot see other departments' employees
- HR full access to all employee data; no other role can elevate to HR
- No self-elevation to manager role: assignment requires explicit permission grant
- Server-side ownership on every org endpoint: no client-chosen department_id/manager_id
- Feature-flagged leave requests: only visible/processable when flag enabled; audit log entry when flag state changes
- Profile data shown in ENG §21 is read-only for engineers; engineers can view own profile only
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect. (Not stored in org service; separate service handles collection)
- **Engineer data isolation**: Engineer apps/services see only their own profile/org data; no access to other engineers' profiles, salaries, or internal HR data
- **Customer data isolation**: Customer apps/services see no org/employee data; customer app has no access to org service endpoints
- **Server-side enforcement**: Every endpoint enforces ownership checks including specific-resource ownership; hiding UI sections is not sufficient

## Test plan

- Org CRUD tests: employee creation with valid department/manager; email uniqueness; FK constraints
- Assignment scope tests: employee can see own assignments; manager can see team; HR can see all
- Leave request feature-flag tests: flag off → request stored but not processed; flag on → request processed
- Attendance caching tests: Redis cache updated; API returns correct aggregated data; cache invalidation on new punch
- Permission boundary tests: employee cannot promote self to manager; customer cannot view employee data; engineer cannot view another engineer's profile without assignment
- org service typechecks/builds green across all layers

## Acceptance criteria

- [ ] Employee created with correct department_id and manager_id FK references (UUIDv7)
- [ ] Leave request created and stored; feature flag controls processing (stored but not processed when off)
- [ ] Manager can view team attendance and assignments via API
- [ ] Employee profile data shown correctly in ENG §21 (department, manager, skills)
- [ ] erp-web org UI components render (org chart, directory, department pages)
- [ ] Mobile profile page shows org data (read-only for engineers; engineers view own)
- [ ] Feature flag mechanism works (toggle enables/disables leave processing)
- [ ] Gate: all org tests pass in CI

## Risks & open decisions

| #   | Risk                                                                    | Mitigation                                                                                                           |
| --- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Feature-flagged leave/attendance: flag state drift between environments | Sync flags via CI config; audit log when flag toggled; manual verification per environment                           |
| 2   | Employee data isolation: tenancy boundary violations across services    | Enforce tenancy at DB level (per-service role); server-side ownership checks on every endpoint; audit log per access |
| 3   | Org chart hierarchy becomes deep/wide: query performance issues         | Materialized path or adjacency list with depth limit; index manager_id; periodic denormalization                     |
| 4   | Open question: Leave/attendance feature-flag default state              | Document in ADR; default: disabled in early stages; enable when org size justifies overhead                          |
| 5   | Open question: Engineer profile data scope in ENG §21                   | Profile shows assignment data only; no salary or internal costs; UI masking for non-engineers                        |

## Definition of done

- Org service typechecks/builds green (TS strict, no errors)
- Feature flag mechanism works (toggle enables/disables leave processing)
- erp-web org UI components render (org chart, directory, department pages, leave form when flagged)
- Mobile profile page shows org data (read-only; linked to ENG §21)
- Gate: all org tests pass in CI
- Step breakdown completed and verified:
  3.1 Build org service (employee/department/manager/skills)
  3.2 Implement project assignment logic
  3.3 Create leave/attendance feature-flagged system
  3.4 Build Redis caching for attendance
  3.5 Create erp-web org UI components
  3.6 Build mobile profile page showing org data
  3.7 Write org service test suite

## Step breakdown

3.1 Build org service (employee/department/manager/skills)
CI: `pnpm --filter=org build && pnpm --filter=org test && pnpm --filter=org typecheck && pnpm --filter=org lint`

3.2 Implement project assignment logic
CI: `pnpm --filter=org test -- --grep="assignment" && pnpm --filter=projects test -- --grep="assignment"`

3.3 Create leave/attendance feature-flagged system
CI: `pnpm --filter=org test -- --grep="leave|feature-flag"`

3.4 Build Redis caching for attendance
CI: `pnpm --filter=org test -- --grep="attendance|redis" && docker compose -f infra/docker/compose.dev.yml exec redis redis-cli ping`

3.5 Create erp-web org UI components
CI: `pnpm --filter=erp-web build && pnpm --filter=erp-web test && pnpm --filter=erp-web typecheck && pnpm --filter=erp-web lint`

3.6 Build mobile profile page showing org data
CI: `pnpm --filter=engineer-mobile typecheck && pnpm --filter=engineer-mobile lint`

3.7 Write org service test suite
CI: `pnpm test --filter=org --coverage`
