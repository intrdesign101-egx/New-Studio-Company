# PHASE-05: Quotations & Contracts

## Status

PLANNED

## Goal

Build the quotes service (templates, versions, approvals) and contracts service (creation with customer↔project↔units link, e-signature adapter interface, change log), and Customer Activation (ownership verification → link user to contract). This phase bridges sales leads to active contracts and project units.

## In scope

- Quotes service: template CRUD, versioning (each quote has version number; draft → approved → sent → signed → closed), approval workflow (requires Engineering Manager approval), e-signature adapter interface (provider undecided — contract-agnostic)
- Contracts service: contract creation linking customer↔project↔units (by stable Room ID, never by name); change log on every modification; e-signature adapter interface (provider-agnostic contract model); contract status tracking (draft → under review → approved → signed → active → terminated)
- PDF rendering: quotation and contract PDFs generated from approved templates; configurable template selection per document; embedded Arabic fonts with correct shaping/bidi, RTL tables and mixed Arabic/Latin runs; visual-regression and font-embedding assertions in CI
- Customer Activation: ownership verification before linking user to contract; once linked, user gains access to contract-specific data; activation status viewable by customer
- Contract↔project↔units linkage: units linked to contracts by stable Room ID (not name); each unit belongs to exactly one project; each project belongs to one contract
- Event publishing for contract status changes (via outbox/RabbitMQ)
- Gate: all quotations/contract tests pass in CI
- Customer Activation flow: ownership verification → link user to contract tested end-to-end

## Out of scope

- E-signature provider integration (adapter interface only; provider decided Phase 2+)
- Contract template generation from data (basic template CRUD only)
- Automated contract renewals (Phase 2+)
- Legal review workflow (basic approval flow only)

## Requirement references

- ERP_COMPANY.md: §3 (Quotations & Contracts — templates, versions, approvals, contracts)
- CUSTOMER_APP.md: §4 (Contract Request), §5 (non-contracted user rules), §3 (Project Progress after contract)
- ENGINEER_APP.md: §5 (Assigned Units), §6 (Unit Details), §8 (Finishing Stages — linked to approved contracts)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — resource ownership), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for quotes/contracts service setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before quotes/contracts can enforce tenancy on customer data and enforce ownership verification.
- P03 (HR & Organization): Employee data from PHASE-03 is needed for contract owner verification and for linking users to contracts via employee records.
- P04 (CRM & Sales): Lead and customer data from PHASE-04 are required before contracts can be created from leads and linked to pipeline stages.

## Layer impact (L1–L5)

- L1 UI: erp-web: quotes list/detail with versioning, contract creation UI with unit selection, contract view with linked units, e-signature start flow, Customer Activation dashboard; mobile apps: quote view, contract details, unit browsing, e-signature initiation (mobile-optimized), activation status view
- L2 API: quotes/contracts API endpoints (DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware); no business logic.
- L3 business: quotes use cases (template CRUD, versioning, approval workflow); contracts use cases (creation with unit linking, status tracking, change log, e-signature adapter interface); Customer Activation use cases (ownership verification → link user to contract). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: quotes/repos (PostgreSQL: quotes, quote_versions, contract_approvals); contracts repos (PostgreSQL: contracts, contract_units, change_log); event publishers (RabbitMQ outbox for status changes). Implements business/ports. Parameterised SQL only.
- L5 db: quotes table (id, template_id, version, status, customer_id, total_amount, approved_by, approved_at, sent_at, signed_at, closed_at, created_at, updated_at); contracts table (id, customer_id, project_id, status, total_amount, signed_by, signed_at, activated_by, activated_at, terminated_at, created_at, updated_at); contract_units table (id, contract_id, room_id (stable, never name), unit_number, area, created_at, updated_at); quote_versions table (id, quote_id, version_number, status, total_amount, approved_by, approved_at, created_at, updated_at); contract_approvals table (id, contract_id, approver_id, status, comments, created_at, updated_at).

## Backend deliverables

- quotes service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /quotes → create quote from template (body: { template_id, customer_id, project_id, unit_ids [], custom_fields }); returns quote_id; authz: sales rep + Engineering Manager approval
  - POST /quotes → generate quote from opportunity (body: { opportunity_id, valid_days, notes }); authz: authentication + RBAC
  - GET /quotes → list quotes (query: customer_id, project_id, status, version; authz: owner + assigned rep + manager)
  - GET /quotes/:id → return quote (authz: owner + assigned rep + manager; version history)
  - PATCH /quotes/:id → update quote version (body: { version_number, status: draft/approved/sent/signed/closed, total_amount, approved_by, approved_at }); authz: rep for draft; manager for approval
  - GET /quotes/:id/versions → list quote versions (authz: owner + assigned rep + manager)
  - POST /quotes/:id/versions → create new version (body: { version_number, status, total_amount, changes_from_prev }); authz: rep + manager
  - DELETE /quotes/:id → soft delete (status → closed); authz: manager only
- contracts service: NestJS on Fastify, Drizzle ORM, Zod validation
  - POST /contracts → create contract (body: { customer_id, project_id, unit_ids [], terms, e_signature_adapter }); returns contract_id; authz: sales rep + sales manager; ownership verified before link
  - GET /contracts → list contracts (query: customer_id, status, activated; authz: owner + assigned rep + manager)
  - GET /contracts/:id → return contract (authz: owner + assigned rep + manager; unit linkage by room_id; change log)
  - PATCH /contracts/:id → update contract status (body: { status: draft/under_review/approved/signed/active/terminated, comments }); authz: sales manager + eng manager for certain stages
  - GET /contracts/:id/units → list units linked to contract (by room_id; authz: owner + assigned rep + manager)
  - POST /contracts/:id/units → add unit to contract (body: { room_id (stable, never name), unit_number, area }); authz: sales manager + eng manager; room_id must be unique across all contracts
  - DELETE /contracts/:id/units → remove unit from contract (authz: sales manager + eng manager)
  - GET /contracts/:id/change-log → list all changes (authz: owner + assigned rep + manager)
  - POST /contracts/:id/approve → approve contract (body: { approver_id, eng_manager_approval }); status → approved; triggers event
  - POST /contracts/:id/sign → e-signature start (body: { adapter_id, session_id }); returns session_url; authz: contract owner + assigned rep
  - POST /contracts/:id/activate → activate contract (ownership verified → link user to contract); status → active; user gains access to contract-specific data
  - POST /contracts/:id/terminate → terminate contract (authz: sales manager + eng manager)
- Customer Activation: ownership verification flow
  - GET /activation/verify → verify customer owns contract (body: { contract_id, user_id }); returns verified/ownership_error
  - POST /activation/link → link user to contract (body: { contract_id, user_id }); status → active; user gains access; audit log entry
  - GET /activation/status → view activation status (authz: contract owner + linked user)
- e-signature adapter interface: contract-agnostic model
  - Interface definition: { adapter_id, name, version, supported_operations: [start, check, complete], payload_schema, response_mapping }
  - Provider-agnostic: contract data sent to adapter; adapter returns session_url; no hardcoded provider
  - Mock adapter for Phase 1; real provider integration Phase 2+

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> QuoteCreated
    QuoteCreated --> TemplateSelected : template chosen
    TemplateSelected --> QuoteApproved : Eng Manager approves
    QuoteApproved --> QuoteSent : sent to customer
    QuoteSent --> QuoteSigned : e-signature completed
    QuoteSigned --> [*]

    note right of Quotes
      id, template_id, version, status, customer_id, project_id,
      total_amount, approved_by, approved_at, sent_at, signed_at, closed_at,
      created_at, updated_at
    end note

    note right of Contracts
      id, customer_id, project_id, status, total_amount, signed_by, signed_at,
      activated_by, activated_at, terminated_at, created_at, updated_at
    end note

    note right of ContractUnits
      id, contract_id, room_id (stable, never name), unit_number, area,
      created_at, updated_at
    end note

    note right of QuoteVersions
      id, quote_id, version_number, status, total_amount, approved_by, approved_at,
      created_at, updated_at
    end note
```

*Entities: quotes (id, template_id, version, status, customer_id, project_id, total_amount, approved_by, approved_at, sent_at, signed_at, closed_at, created_at, updated_at), contracts (id, customer_id, project_id, status, total_amount, signed_by, signed_at, activated_by, activated_at, terminated_at, created_at, updated_at), contract_units (id, contract_id, room_id (stable, never name), unit_number, area, created_at, updated_at), quote_versions (id, quote_id, version_number, status, total_amount, approved_by, approved_at, created_at, updated_at), contract_approvals (id, contract_id, approver_id, status, comments, created_at, updated_at)).

## Web deliverables

- erp-web:
  - Quotes list/detail with versioning: grid of quotes; detail view with version history; filter by status, customer, project
  - Quote creation UI: select template, customer, project, add unit_ids; versioning auto-enabled
  - Contract creation UI: select customer, project, add units by Room ID (with lookup); terms input; e-signature adapter selection
  - Contract view with linked units: list of units with room_id, unit_number, area; change log expander
  - E-signature start flow: initiate e-signature → get session_url from adapter; adapter-agnostic UI
  - Customer Activation dashboard: view activation status; link/unlink user from contract; ownership verification results
  - Change log on every contract modification: who, when, what changed
  - Global CSS with RTL-friendly properties
  - Template library: view all templates, create new template, edit template

## Mobile deliverables

- customer-mobile:
  - Quote view: basic details (status, total_amount, created_at); read-only
  - Contract details: view contract status, total_amount, signed date; unit list with room_id; read-only
  - E-signature initiation (mobile-optimized): start e-signature flow → session_url; (biometric/touch ID flow)
  - Activation status view: see if contract activated, who activated, when
  - Unit browsing: list units linked to contract by room_id; basic info (unit_number, area)
- engineer-mobile:
  - Contract details view (linked to assigned units §5-6): status, units, total_amount
  - Unit details with contract linkage: room_id, area, contract status

## Security & authorization rules

- Customer can only view their own contracts (customer_id FK; no cross-tenant data access)
- Engineers see assigned contracts/units (via project assignment); cannot view others' contracts
- Quote approval requires Engineering Manager approval (not just sales rep)
- Contract units linked by stable Room ID, never by name (Room ID is immutable; name changes don't break linkage)
- E-signature adapter interface: provider-agnostic; contract data never includes internal costs/profit/internal notes
- Customer Activation: ownership verified before linking user to contract; once linked, user gains access only to own contract data; cannot link themselves without verification
- Change log: every modification creates entry; immutable; auditable; who, when, what changed
- No internal costs/profit/internal notes visible to customers; customer financial projection shows approved data only
- Contract status progression has authz: sales rep can create/draft; sales manager can approve; eng manager must approve certain stages

## Test plan

- Quote CRUD with versioning tests: creation → versioning → status progression; authz per endpoint
- Contract creation and unit linking tests: customer + project + units by room_id; room_id uniqueness; authz
- Change log tests: every modification creates entry; entries immutable; queryable by contract_id
- E-signature adapter interface tests: mock provider → session_url generated; contract-agnostic payload works; error handling
- Customer Activation ownership verification tests: user owns contract → verified; user doesn't own → ownership_error; cannot self-link without verification
- Contract status transition tests: status flow (draft→under_review→approved→signed→active→terminated); authz per stage
- erp-web quotes/contract UI tests: compile; versioning renders; unit linking by room_id works; e-signature flow starts
- Negative authZ tests: other customer's contracts → 403; engineer's unrelated contract → 403; customer self-linking without verification → 403

## Acceptance criteria

- Quote created with template and versioning; status progresses draft→approved→sent→signed→closed
- Contract created linking customer↔project↔units by stable Room ID (never by name); change log entries
- E-signature adapter interface implemented (provider-agnostic contract model); mock adapter works; session_url generated
- Quotation/contract PDFs generated with embedded Arabic fonts and configurable templates; shaping/bidi and RTL tables correct; visual-regression and font-embedding assertions pass in CI
- Customer Activation: ownership verified before linking user to contract; once linked, user gains access to contract-specific data; cannot self-link without verification
- Contract status changes publish events (via outbox/RabbitMQ) for downstream consumption
- erp-web quotes/contract UI compiles; unit selection by room_id works; e-signature start flow works
- Gate: all quotations/contract tests pass in CI

## Risks & open decisions

| #   | Risk                                                                                                                                 | Mitigation                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Contract data: ensure national ID is only collected where requirement needs it, field-level encrypted, never logged, never in events | Default: do not collect national ID in registration; if required, AES-256-GCM encryption with key manager; masked in UI/API; dedicated permission; audited |
| 2   | Quotation numbering: format and sequence across services                                                                             | Define format in packages/contracts; tested; atomic sequence via Redis or DB sequence with locking                                                         |
| 3   | Open question: e-signature adapter interface                                                                                         | Define adapter interface per ADR-0017; implement concrete adapter in later phase; keep interface decoupled from business logic                             |
| 4   | Open question: quotation validity periods                                                                                            | Define in packages/contracts; tested; default: 30 days unless otherwise specified                                                                          |

## Definition of done

- Quotes/service typechecks/builds green; contracts/service typechecks/builds green; e-signature adapter interface exists
- erp-web quotes/contract UI compiles; unit selection by room_id works; e-signature start flow works
- Gate: all quotations/contract tests pass in CI
- Step breakdown completed and verified:
  5.1 Build quotes service (templates, versions, approvals)
  5.2 Build contracts service (creation, unit linking, change log, e-signature adapter interface)
  5.3 Implement Customer Activation (ownership verification → link user to contract)
  5.4 Create contract↔project↔units linkage (stable Room ID)
  5.5 Build erp-web quotes/contract UI
  5.6 Build mobile quote/contract views and activation
  5.7 Write quotations/contract test suite

## Step breakdown

5.1 Build quotes service (templates, versions, approvals)
5.2 Build contracts service (creation, unit linking, change log, e-signature adapter interface)
5.3 Implement Customer Activation (ownership verification → link user to contract)
5.4 Create contract↔project↔units linkage (stable Room ID)
5.5 Build erp-web quotes/contract UI
5.6 Build mobile quote/contract views and activation
5.7 Write quotations/contract test suite
