# PHASE-05: Quotations & Contracts

## Status

PLANNED

## Goal

Deliver the second part of the `sales` service: quotes, contracts, approvals, the e-signature adapter interface and Customer Activation.

## In scope

- Quotes for customers with contract value
- Templates for quotes and contracts
- Versions of quotes and contracts
- Quote review and approval, and approvals before a contract is issued, using the PHASE-02 approvals engine
- Storage of documents and amendments, with Arabic PDF generation through `media`
- E-signature adapter interface; the provider is not selected
- Link between contract, customer, project and units
- Append-only change log for contracts
- Customer Activation: verify ownership, link the contract to the correct account, change the account state to contracted
- Feature flag for the e-signature adapter

## Out of scope

- A concrete e-signature provider adapter (after the owner selects a provider)
- Project, unit and room creation (PHASE-06)
- Invoices, collections and journal entries (PHASE-09)
- Customer App screens (PHASE-12)

## Requirement references

- ERP_COMPANY.md: §3 (إدارة عروض الأسعار والعقود (Quotations & Contracts))
- CUSTOMER_APP.md: سادسًا: تحويل المستخدم إلى عميل متعاقد – Customer Activation
- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: monorepo, shared packages, CI, feature flags
- PHASE-01: identity, roles, account states, audit log
- PHASE-02: approvals engine, media, PDF rendering, outbox
- PHASE-03: employees and managers who approve
- PHASE-04: leads and customers

## Layer impact (L1–L5)

- L1 UI: erp-web quote, contract, approval and activation screens
- L2 API: DTOs, Zod validation, problem+json, authN/authZ middleware
- L3 business: versioning, approval and contract state rules, activation ownership policy
- L4 data: Drizzle repositories, outbox, e-signature adapter behind a port
- L5 DB: `sales_db` migrations; append-only change log

## Backend deliverables

- `GET/POST/PATCH /v1/quotes` and `/v1/contracts`
- `POST /v1/activations` (staff only, idempotent)
- Customer read endpoints returning only the caller's own quotes and contracts, without internal costs, profit or notes
- Events published: `sales.quote.created`, `sales.quote.approved`, `sales.contract.created`, `sales.contract.signed`, `sales.activation.completed`
- Events consumed: `projects.project.created` (stores the project and unit links; produced from PHASE-06)
- `identity` consumes `sales.activation.completed` to change the account state

## Data model

```mermaid
stateDiagram-v2
    [*] --> QuoteCreated
    QuoteCreated --> QuoteReview: Submit for Review
    QuoteReview --> Approved: Approve
    QuoteReview --> QuoteCreated: Return for Revision
    Approved --> ContractCreated: Create Contract
    ContractCreated --> ContractSigning: Send for Signing
    ContractSigning --> ContractSigned: Sign
    ContractSigned --> ProjectCreated: Create Project
```

- Quote: id (UUIDv7), tenant_id, customer_id, version, status, total numeric(19,4), currency
- Contract: id (UUIDv7), tenant_id, customer_id, quote_id, version, status, value numeric(19,4), project_id, unit_ids
- ContractChange: id (UUIDv7), contract_id, actor_id, change, created_at (append-only)
- Activation: id (UUIDv7), contract_id, user_id, verified_by, verified_at

## Web deliverables

- Template management, quote editor, version history
- Review and approval queue
- Contract screen with documents and change log
- Customer Activation screen with ownership verification

## Mobile deliverables

- None. The Customer App contract and activation screens are built in PHASE-12. The Engineer App has no access to quotes, contracts or values.

## Security & authorization rules

- Approval roles follow ERP §3 (Sales Representative, Sales Manager, General Manager, Finance where financial authority is needed) and the role × permission matrix
- A user cannot approve their own quote
- A user cannot link themselves to a contract or unit; activation is performed by authorised staff after ownership verification
- A customer reads only their own quotes and contracts; ownership is enforced on the server
- Engineers and workers have no access to any quote or contract endpoint
- Approved versions are immutable; a change creates a new version
- Every endpoint has negative authorization tests
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Unit tests for versioning, approval and state rules
- Integration tests against PostgreSQL, including the append-only change log
- Authorization tests: other customer, engineer role, self-approval, self-activation, expired token
- Contract tests for published events
- PDF visual-regression test with Arabic content
- Playwright test for quote approval and activation

## Acceptance criteria

- [ ] A quote is created for a customer with its value
- [ ] Quotes and contracts are produced from templates
- [ ] Editing an approved version creates a new version and keeps the old one
- [ ] A contract cannot be issued before the required approvals; self-approval is rejected
- [ ] Documents and amendments are stored; the Arabic PDF passes visual regression
- [ ] The signature flow runs through the adapter interface with a test adapter
- [ ] A contract is linked to customer, project and units by stable identifiers
- [ ] Every contract change appears in the log, which cannot be edited or deleted
- [ ] Activation requires verified ownership, links the same account and changes its state to contracted
- [ ] With the e-signature flag off, signature endpoints are unavailable

## Risks & open decisions

- E-signature provider is not selected
- Approval thresholds are not defined in the requirements: owner decision needed before step 5.3
- Project and unit links stay empty until PHASE-06 publishes its events

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

5.1 Quote and template schema, endpoints and authorization.
CI: sales unit, integration and negative authorization tests.

5.2 Versioning and documents with Arabic PDF.
CI: versioning tests and PDF visual-regression test.

5.3 Review and approvals.
CI: approval and self-approval tests.

5.4 Contracts, change log and project and unit links.
CI: append-only log and event consumer tests.

5.5 E-signature adapter interface behind a feature flag.
CI: adapter contract test and flag-off test.

5.6 Customer Activation.
CI: ownership, self-activation and event tests.

5.7 erp-web screens.
CI: Playwright test for approval and activation.
