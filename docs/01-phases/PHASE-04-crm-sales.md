# PHASE-04: CRM & Sales (Part 1)

## Status

PLANNED

## Goal

Deliver the first part of the `sales` service: leads, customers, assignment to sales representatives, sales follow-up, pipeline, commissions and the inbound contract request from the Customer App.

## In scope

- Lead registration with contact data, source, interest level and status
- Customer records with contact data
- Assignment of leads to sales representatives
- Follow-up log of calls and meetings
- Sales pipeline stages
- Sales representative performance and lead-to-contract conversion metrics
- Commission entity linked to a representative (EGP pounds decimal strings, numeric(19,4) per ADR-0013)
- Inbound contract request from the Customer App: basic user data, requested service or finishing type, optional project or property, details, reference number, confirmation, status tracking
- Arabic search for leads and customers using the shared normaliser
- Import of leads and customers from Excel/CSV: dry run, row-level validation report, idempotent re-run, audit log

## Out of scope

- Quotes, contracts, e-signature and Customer Activation (PHASE-05)
- Projects, properties and units (PHASE-06)
- Accounting entries and commission payment (PHASE-09)
- Customer App screens (PHASE-12)

## Requirement references

- ERP_COMPANY.md: §2 (إدارة العملاء والمبيعات (CRM & Sales))
- CUSTOMER_APP.md: رابعًا: طلب التعاقد مع الشركة – Contract Request
- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: monorepo, shared packages, CI
- PHASE-01: identity, roles, audit log, Arabic normaliser
- PHASE-02: notifications, outbox, idempotency
- PHASE-03: employees used as sales representatives

## Layer impact (L1–L5)

- L1 UI: erp-web lead, customer, pipeline and performance screens (RTL, logical CSS properties)
- L2 API: DTOs, Zod validation, problem+json, authN/authZ middleware
- L3 business: lead lifecycle, assignment and ownership policies, conversion and commission rules
- L4 data: Drizzle repositories implementing business ports, transactional outbox
- L5 DB: `sales_db` migrations

## Backend deliverables

- `sales` service scaffolded with `api/business/data/db`
- `GET/POST/PATCH /v1/leads` and `/v1/customers`
- `POST /v1/contract-requests` (idempotent, authenticated user) and `GET /v1/contract-requests` returning only the caller's own requests
- Activity, assignment and commission endpoints under the lead and customer resources
- Events published: `sales.lead.created`, `sales.customer.created`
- Events consumed: `identity.customer.signup`
- Submitting a contract request sets the account state to Contract Pending through an event consumed by `identity`

## Data model

```mermaid
erDiagram
    LEAD {
        uuid id PK
        uuid tenant_id
        uuid user_id
        string full_name
        string phone
        string email
        string source
        string interest_level
        string status
        uuid assigned_rep_id
        timestamp created_at
    }
    CUSTOMER {
        uuid id PK
        uuid tenant_id
        uuid lead_id FK
        uuid user_id
        string full_name
        string phone
        timestamp created_at
    }
    CONTRACT_REQUEST {
        uuid id PK
        uuid lead_id FK
        uuid user_id
        string reference_number UK
        string service_type
        string details
        string status
        timestamp created_at
    }
    ACTIVITY {
        uuid id PK
        uuid lead_id FK
        uuid rep_id
        string type
        string notes
        timestamp occurred_at
    }
    COMMISSION {
        uuid id PK
        uuid rep_id
        uuid customer_id FK
        numeric(19,4) amount
        string status
    }
    LEAD ||--o| CUSTOMER : converts_to
    LEAD ||--o{ ACTIVITY : has
    LEAD ||--o{ CONTRACT_REQUEST : originates
    CUSTOMER ||--o{ COMMISSION : generates
```

## Web deliverables

- Lead list with filters and Arabic search, lead detail, registration form
- Contract request queue for the customer service and sales teams
- Customer list and history
- Pipeline view and representative performance report
- Lead and customer import screen with dry-run report

## Mobile deliverables

- None. The Customer App screens for the contract request are built in PHASE-12. The Engineer App has no access to `sales`.

## Security & authorization rules

- A sales representative reads and changes only assigned leads and customers
- Sales Manager and General Manager read all and reassign
- A customer-app user reads only their own contract requests; `user_id` and `tenant_id` come from the token, never from the request body
- Engineers have no access to any `sales` endpoint
- Assignment, status and import actions are written to the audit log
- Every endpoint has negative authorization tests
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Unit tests for lead lifecycle, conversion and assignment policies
- Integration tests against PostgreSQL for repositories and migrations
- Authorization tests: other representative, other user, other tenant, engineer role, expired token
- Contract tests for published events
- Playwright test for the lead and pipeline screens

## Acceptance criteria

- [ ] A lead is registered with contact data, source, interest level and status; phone is stored as E.164
- [ ] A customer record keeps the contact data and its link to the originating lead
- [ ] A Sales Manager assigns and reassigns leads; a representative cannot
- [ ] Calls and meetings are logged and listed in time order
- [ ] A lead moves only along allowed pipeline stages
- [ ] Representative performance and lead-to-contract conversion rate are reported
- [ ] A commission is linked to a representative and stored as numeric(19,4)
- [ ] A contract request returns a reference number, is not duplicated on retry, and its status is visible to its owner only
- [ ] Arabic search matches names regardless of hamza, ta-marbuta and tashkeel variants
- [ ] Import dry run writes nothing; re-running the same file creates no duplicates

## Risks & open decisions

- Commission calculation rules are not defined in the requirements: owner decision needed before step 4.5
- Pipeline stage names are not defined in the requirements: owner decision needed before step 4.3

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

4.1 Scaffold `sales` with migrations for leads and customers.
CI: build, layers and migration integration test.

4.2 Lead and customer endpoints with authorization.
CI: sales unit, integration and negative authorization tests.

4.3 Assignment, follow-up log and pipeline.
CI: sales tests for assignment and stage transitions.

4.4 Contract request endpoints and events.
CI: idempotency, ownership and event contract tests.

4.5 Commissions and performance metrics.
CI: sales tests for commissions and conversion rate.

4.6 Arabic search and import.
CI: normaliser parity test and import dry-run and re-run tests.

4.7 erp-web screens.
CI: Playwright test for lead and pipeline screens.
