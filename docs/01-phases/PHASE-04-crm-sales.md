# PHASE-04: CRM & Sales

## Status

PLANNED

## Goal

Build the CRM & Sales service (leads, opportunities, commissions, customer pipeline), and customer-facing sales portal for quotes and contract management. This phase establishes the pipeline tracking and revenue management infrastructure.

## In scope

- CRM service: lead and opportunity management, customer pipeline tracking, commission calculation
- Quote generation and contract workflow
- Sales rep assignment and territory management
- Customer portal for viewing own contract data and quotes
- Integration with project assignments from PHASE-06 for commission linking
- Approvals engine: purchase request approval flow within financial limits; approvers can approve/reject; audit log entry created on each decision
- PDF rendering: quote/contract PDF generation; configurable template; embedded fonts and Arabic text layout
- erp-web sales UI components: lead/opportunity/quote views render and compile
- CI gate: all CRM tests pass in CI

## Out of scope

- Payroll integration (Phase 9 finance)
- Advanced analytics dashboards (Phase 10+)
- Social media lead capture (Phase 2+)
- Bulk import/export of customer data (Phase 5+)

## Requirement references

- ERP_COMPANY.md: §1 (HR & Workforce — sales commissions)
- CUSTOMER_APP.md: §1 (Quotes & contracts), §3 (Quote requests), §5 (Contract viewing)
- ENGINEER_APP.md: §21 (Profile & Settings — linked commission data)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — role-based access), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for CRM service setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before sales service can enforce tenancy on lead/customer data and track sales rep assignments.
- P03 (HR & Organization): Employee data from PHASE-03 (employees, departments, project assignments) is needed for lead/customer assignment to reps and for commission calculation linked to employee records.

## Layer impact (L1–L5)

- L1 UI: erp-web sales admin dashboard; customer portal for quotes/contracts; RTL-aware layout; logical CSS properties (ms-_/ps-_/start/end); never ml/pl for directional spacing
- L2 API: CRM API endpoints (lead/opportunity CRUD, quote generation, commission calculation, customer lookup). DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware. No business logic.
- L3 business: sales use cases (lead capture, opportunity progression, quote generation, commission computation, territory assignment). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: CRM repos (PostgreSQL: leads, opportunities, quotes, commissions, customers). Redis caching for frequently accessed data. Implements business/ports. Parameterised SQL only.
- L5 db: leads table (id, account_id, source, status, estimated_value, created_at, updated_at); opportunities table (id, lead_id, probability, estimated_close_date, status, created_at, updated_at); quotes table (id, opportunity_id, valid_until, status, created_at, updated_at); commissions table (id, employee_id, rate, base_value, calculated_value, period, created_at, updated_at); customers table (id, name, email, phone, address, created_at, updated_at); departments table for sales territory structure

## Backend deliverables

- crm service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /leads → create lead (body: { name, email, phone, source, estimated_value, notes }); authz: authentication + RBAC
  - GET /leads → list leads (query: status, source, account_id); authz-dependent
  - GET /leads/:id → get lead (authz-dependent)
  - PATCH /leads/:id → update lead (authz-dependent)
  - POST /opportunities → create opportunity from lead (body: { lead_id, probability, estimated_close_date, notes }); authz: authentication + RBAC
  - GET /opportunities → list opportunities (query: status, account_id); authz-dependent
  - GET /opportunities/:id → get opportunity (authz-dependent)
  - PATCH /opportunities/:id → update opportunity (authz-dependent)
  - POST /commissions → calculate commission (body: { employee_id, quote_id, rate, period }); authz: super-admin
  - GET /reps → list sales reps (query: department, status); authz-dependent
  - GET /reps/:id → get rep profile (authz-dependent)

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    CUSTOMER ||--{ LEAD : generates
    CUSTOMER ||--{ OPPORTUNITY : creates
    CUSTOMER ||--{ QUOTE : requests
    CUSTOMER ||--{ COMMISSION : linked

    LEAD ||--|{ OPPORTUNITY : becomes
    OPPORTUNITY ||--|{ QUOTE : generates
    OPPORTUNITY ||--|{ COMMISSION : earns

    LEAD {
        int id PK
        int account_id FK
        varchar name
        varchar email
        varchar phone
        varchar source
        decimal estimated_value
        text notes
        varchar status
        timestamp created_at
        timestamp updated_at
    }

    OPPORTUNITY {
        int id PK
        int lead_id FK
        decimal probability
        date estimated_close_date
        varchar status
        timestamp created_at
        timestamp updated_at
    }

    QUOTE {
        int id PK
        int opportunity_id FK
        int customer_id FK
        varchar valid_until
        varchar status
        decimal total_amount
        text notes
        timestamp created_at
        timestamp updated_at
    }

    COMMISSION {
        int id PK
        int employee_id FK
        int quote_id FK
        decimal rate
        decimal base_value
        decimal calculated_value
        varchar period
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER {
        int id PK
        varchar name
        varchar email UK
        varchar phone
        text address
        timestamp created_at
        timestamp updated_at
    }
```

## Web deliverables

- erp-web:
  - Sales admin dashboard: lead and opportunity pipeline view
  - Quote generation interface: configure quote parameters, validate inputs
  - Customer portfolio: view all contracts and quotes for a customer
  - Commission reports: calculate and display commissions per rep/period
  - Global CSS with RTL-friendly properties
  - Logical CSS properties (ms-_/ps-_/start/end); never ml/pl for directional spacing

## Mobile deliverables

- customer-mobile:
  - Quote screen: view and request quotes for own contracts
  - Contract screen: view contract details and status
  - Leave request submission similar to org service form
- engineer-mobile:
  - Same as customer-mobile for quote/contract viewing

## Security & authorization rules

- Employees see only assigned projects/units (server-side checks on every CRM endpoint)
- Customers see only their own contract/quote data; cannot access other customers' data
- Sales reps see leads/opportunities in their territory only
- Server-side ownership on every endpoint: no client-chosen account_id/customer_id
- Commission calculations are read-only for reps; super-admin only for recalculation
- National ID: not in CRM service (collected only where requirement needs it, separate service)

## Test plan

- Lead CRUD tests: creation with valid source; status transitions
- Opportunity progression tests: lead → opportunity → quote flow
- Quote generation tests: valid quote creation, validation errors
- Commission calculation tests: correct rate application, rounding per ADR-0013
- Permission boundary tests: customer cannot view other customers' data; rep cannot access other territory
- CRM service typechecks/builds green across all layers

## Acceptance criteria

- Lead created with valid source enum value
- Opportunity created from lead with probability and close date
- Quote generated from opportunity with valid_until date
- Commission calculated per ADR-0013 (integer minor units or numeric(19,4))
- erp-web sales UI components render (lead/opportunity/quote views)
- Mobile portal shows own contract/quote data only
- Approvals engine: purchase request approval flow works within financial limits; approvers can approve/reject; audit log entry created on each decision
- PDF rendering: quote/contract PDF generation renders correctly; template is configurable; embedded fonts and Arabic text layout are correct
- Gate: all CRM tests pass in CI

## Risks & open decisions

| #   | Risk                                                                                                                                 | Mitigation                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Contract data: ensure national ID is only collected where requirement needs it, field-level encrypted, never logged, never in events | Default: do not collect national ID in registration; if required, AES-256-GCM encryption with key manager; masked in UI/API; dedicated permission; audited |
| 2   | Pipeline probability fields: accuracy and consistency over time                                                                      | Define rounding rules in packages/contracts; tested per ADR-0013; integer minor units or numeric(19,4)                                                     |
| 3   | Open question: e-signature adapter interface vs. actual provider integration                                                         | Define adapter interface in P05; implement concrete adapter in later phase; keep interface decoupled                                                       |
| 4   | Open question: commission calculation rules                                                                                          | Define once in packages/contracts; tested; apply to all role types (super-admin, admin, manager, eng-manager, engineer, customer)                          |

## Definition of done

- CRM service typechecks/builds green (TS strict, no errors)
- Lead → opportunity → quote → commission end-to-end flow works
- erp-web sales UI components render (pipeline, quotes, commissions)
- Mobile portal shows own data only
- Gate: all CRM tests pass in CI
- Step breakdown completed and verified:
  4.1 Build CRM service (leads, opportunities, quotes, commissions)
  4.2 Implement quote generation workflow
  4.3 Commission calculation per ADR-0013
  4.4 erp-web sales admin UI
  4.5 Customer portal for quotes/contracts
  4.6 Write CRM test suite

## Step breakdown

4.1 Build CRM service (leads, opportunities, quotes, commissions)
4.2 Implement quote generation workflow
4.3 Commission calculation per ADR-0013
4.4 erp-web sales admin UI
4.5 Customer portal for quotes/contracts
4.6 Write CRM test suite
