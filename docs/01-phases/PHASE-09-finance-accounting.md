# PHASE-09: Finance & Accounting

## Status

PLANNED

## Goal

Deliver the `finance` service: double-entry accounting, receivables, payables, project cost, financial reports and the customer financial view.

**Ownership note (P08 vs P09):** P08 owns Purchase Request/Order and supplier invoices/receipts (the operational purchase documents and their lifecycle). P09 owns the accounting consequence only: expense is recognised on invoice/accrual, and finance owns the general ledger, journal entries linked to source documents, and the GL-side accounts payable/payables. P08 must not post GL entries or assume an accounting policy; P09 consumes procurement events (e.g. `procurement.invoice.created`) and sales events (e.g. `sales.contract.signed`) to record revenue/cost. No inventory/warehouse module exists: project-based purchasing only. National ID is not collected by finance unless a specific requirement needs it (default: do not collect).

## In scope

- Chart of accounts and general ledger
- Double-entry journal with entries linked to source documents
- Customer invoices, receivables, due dates and collections
- Supplier accounts, payables and payments
- Expense recording and project cost
- Revenue and cost recording and project profitability
- P&L and cash flow reports
- Reports: total contract value, project cost, profitability, expenses, collections, outstanding debts, supplier and customer accounts
- Append-only financial audit trail
- VAT with a configurable effective-dated rate, default 14%, and one rounding rule (EGP pounds decimal strings, numeric(19,4) per ADR-0013; rounding rules defined once in packages/contracts)
- Egyptian e-invoice adapter interface behind a feature flag
- Customer financial view: contract value, customer-visible costs per contract (never internal expenses or company profit), due, paid, overdue and remaining amounts, payment history, receipts and approved claims

## Out of scope

- A concrete e-invoice provider (after selection and accounting and tax review)
- Online payment gateway
- Payroll
- Customer App screens (PHASE-12)

## Requirement references

- ERP_COMPANY.md: §6 (الإدارة المالية والمحاسبة (Finance & Accounting))
- CUSTOMER_APP.md: §4 (التكاليف والمدفوعات)
- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: monorepo, money utilities, feature flags, CI
- PHASE-01: identity, roles, audit log
- PHASE-02: media, PDF rendering, notifications, outbox, idempotency
- PHASE-05: contracts and values
- PHASE-06: projects
- PHASE-08: supplier invoices and expenses

## Layer impact (L1–L5)

- L1 UI: erp-web accounting, invoice, collection, payment and report screens
- L2 API: DTOs, Zod validation, problem+json, idempotency keys
- L3 business: balancing, posting, VAT, rounding and visibility rules
- L4 data: Drizzle repositories, outbox, e-invoice adapter behind a port
- L5 DB: `finance_db` migrations with constraints that protect posted entries

## Backend deliverables

- `/v1/accounts`, `/v1/journal-entries`, `/v1/invoices`, `/v1/payments`, `/v1/collections`, `/v1/reports/p-l`, `/v1/reports/cash-flow`
- Events published: `finance.journal_entry.posted`, `finance.invoice.created`, `finance.payment.recorded`
- Events consumed: `procurement.invoice.created`, `sales.contract.signed`, `projects.stage.approved`
- Customer read endpoints returning only allowed items of the caller's own account

## Data model

```mermaid
erDiagram
    ACCOUNT {
        uuid id PK
        string code UK
        string type
    }
    JOURNAL_ENTRY {
        uuid id PK
        uuid source_id
        string source_type
        date posted_on
        uuid created_by
    }
    JOURNAL_LINE {
        uuid id PK
        uuid entry_id FK
        uuid account_id FK
        numeric(19,4) debit
        numeric(19,4) credit
    }
    INVOICE {
        uuid id PK
        uuid party_id
        uuid project_id
        numeric(19,4) total
        numeric(19,4) vat
        date due_date
        string status
    }
    SETTLEMENT {
        uuid id PK
        uuid invoice_id FK
        numeric(19,4) amount
        date settled_on
    }
    JOURNAL_ENTRY ||--o{ JOURNAL_LINE : has
    ACCOUNT ||--o{ JOURNAL_LINE : receives
    INVOICE ||--o{ SETTLEMENT : settled_by
```

## Web deliverables

- Chart of accounts, journal and ledger screens
- Invoices, collections and payments
- Financial reports with export by permission

## Mobile deliverables

- None. The Customer App costs and payments screens are built in PHASE-12. The Engineer App has no financial data.

## Security & authorization rules

- Workers and engineers have no access to any financial endpoint
- A customer sees only their own account, without internal expenses or company profit
- A posted entry cannot be edited or deleted; corrections are reversing entries
- Every financial change records its actor and time
- Every endpoint has negative authorization tests

## Test plan

- Unit tests for balancing, VAT and rounding
- Integration tests for database constraints, idempotent posting and events
- Tests that fail when the balance check or immutability rule is removed
- Authorization tests: other customer, engineer, worker, expired token
- Playwright test for invoice and collection

## Acceptance criteria

- [ ] Accounts form a chart and the ledger is produced from journal lines
- [ ] An unbalanced entry is rejected and every entry links to a source document
- [ ] Invoices show due, paid, overdue and remaining amounts
- [ ] Supplier balances reflect invoices and payments
- [ ] An expense is recognised from an invoice or accrual and added to project cost
- [ ] Revenue, cost and profitability are reported per project
- [ ] P&L and cash flow reconcile with the ledger
- [ ] Each listed report is available to authorised roles
- [ ] Posted entries cannot be updated or deleted
- [ ] VAT uses the rate effective on the document date and the shared rounding rule
- [ ] With the e-invoice flag off, nothing is sent; the adapter is tested with a test double
- [ ] A customer sees only allowed items of their own account

## Risks & open decisions

- E-invoice provider and tax treatment need accountant review
- Revenue recognition policy is not defined in the requirements
- Which costs a customer may see depends on the contract and transparency policy

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

9.1 Chart of accounts and journal.
CI: balance, constraint and immutability tests.

9.2 Invoices, VAT and receivables.
CI: VAT and rounding tests.

9.3 Payables, payments and expense events.
CI: idempotent consumer tests.

9.4 Project cost and reports.
CI: reconciliation tests.

9.5 E-invoice adapter interface.
CI: flag and adapter contract tests.

9.6 Customer financial view.
CI: ownership and visibility tests.

9.7 erp-web screens.
CI: Playwright test for invoice and collection.
