# PHASE-08: Procurement & Suppliers

## Status

PLANNED

## Goal

Deliver the `procurement` service for project-based purchasing: purchase requests, suppliers, quote comparison, approvals by financial limits, invoices, receipts and expense links.

**Ownership note (P08 vs P09):** Purchase Request/Order and supplier invoices/receipts are owned by this phase; the accounting expense is recognised only on invoice/accrual in PHASE-09 (finance). No inventory/warehouse module is created. No accounting policy is assumed; finance owns GL/journal entries.

## In scope

- Purchase requests linked to project, unit, room and stage, with material, specification, quantity, unit of measure, reason, needed date, priority and attachments
- Suppliers
- Supplier quotes with price and supplier, and their comparison (EGP pounds decimal strings, numeric(19,4) per ADR-0013)
- Purchase request states from submission to delivery or closure
- Approvals by configurable financial limits using the PHASE-02 approvals engine
- Finance review of purchases
- Supplier invoices and receipts
- Expense linked to project, room and stage

## Out of scope

- Inventory, warehouses and stock balances
- Journal entries, payments and supplier accounts (PHASE-09)
- Engineer App screens (PHASE-11)

## Requirement references

- ERP_COMPANY.md: §5 (إدارة المشتريات والموردين (Purchasing & Suppliers))
- ENGINEER_APP.md: §16 (Purchase Requests)

## Depends on

- PHASE-00: monorepo, shared packages, CI
- PHASE-01: identity, roles, audit log
- PHASE-02: approvals engine, media, notifications, outbox, idempotency
- PHASE-03: employees and managers
- PHASE-06: projects, units, rooms, stages

## Layer impact (L1–L5)

- L1 UI: erp-web request, supplier, comparison, approval and invoice screens
- L2 API: DTOs, Zod validation, problem+json, idempotency keys
- L3 business: request state rules, approval limits, separation of duties
- L4 data: Drizzle repositories, outbox
- L5 DB: `procurement_db` migrations

## Backend deliverables

- `procurement` service with `/v1/purchase-requests`, `/v1/suppliers`, `/v1/quotes`, `/v1/approvals`, `/v1/expenses`
- Events published: `procurement.request.created`, `procurement.request.approved`, `procurement.request.rejected`, `procurement.invoice.created`
- Events consumed: `projects.stage.approved`, `finance.payment.recorded`

## Data model

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted: Submit
    Submitted --> UnderReview: Review
    UnderReview --> Approved: Approve
    UnderReview --> Rejected: Reject
    Approved --> Purchased: Purchase Order Placed
    Purchased --> Delivered: Delivered
    Purchased --> Closed: Closed
    Rejected --> [*]
```

- PurchaseRequest, Supplier, SupplierQuote, QuoteComparison, SupplierInvoice, Receipt, Expense
- All identifiers are UUIDv7; money is numeric(19,4)

## Web deliverables

- Request list and review, supplier management, quote comparison, approval queue, invoice and receipt entry

## Mobile deliverables

- None. The Engineer App purchase request screens are built in PHASE-11.

## Security & authorization rules

- An engineer creates and follows requests for assigned projects only
- An engineer cannot approve their own request and sees no supplier prices, invoices or company financials
- Approval requires the role and limit defined in the role × permission matrix
- Customers and workers have no access to `procurement`
- Every endpoint has negative authorization tests

## Test plan

- Unit tests for states and approval limits
- Integration tests for migrations, idempotency and events
- Authorization tests: unassigned engineer, self-approval, customer role, expired token
- Playwright test for comparison and approval

## Acceptance criteria

- [ ] A request cannot be created without a project and records its requester and reason
- [ ] Suppliers can be created and updated
- [ ] At least two quotes can be recorded and compared
- [ ] Only the defined state transitions are accepted
- [ ] A request above a limit requires the matching approver; self-approval is rejected
- [ ] Finance can review purchases before the expense is recorded
- [ ] Invoices and receipts are stored with their files
- [ ] An expense is created from an invoice or accrual, never from a request or order, and keeps its project, room and stage

## Risks & open decisions

- Approval limits are not defined in the requirements: owner decision needed before step 8.3
- Whether Delivered and Closed are parallel or sequential is not defined

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

8.1 Service, migrations and suppliers.
CI: build, layers and migration integration test.

8.2 Purchase requests and states.
CI: state and ownership tests.

8.3 Quotes, comparison and approvals.
CI: limit and self-approval tests.

8.4 Invoices, receipts and expenses.
CI: expense rule and event tests.

8.5 erp-web screens.
CI: Playwright test for approval flow.
