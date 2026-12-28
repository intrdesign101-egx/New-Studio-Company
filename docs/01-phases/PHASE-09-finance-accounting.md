# PHASE-09: Finance Accounting

## Status

PLANNED

## Goal

Establish the double-entry bookkeeping and financial accounting system for Neo-Studio Platform. This phase covers journal entries, general ledger, financial reports, double-entry validation, append-only audit trail, and Egypt-specific financial rules.

## In scope

- Double-entry bookkeeping: every transaction has debit and credit entries; balanced; append-only audit trail; users cannot edit or delete history
- Journal entries: linked to source documents (PO, contract, invoice, stage submission); mandatory fields; auto-numbering; eng_manager_approval for postings
- General ledger: account chart (assets, liabilities, equity, revenue, expenses); per-project coding; account balance tracking; period closing
- Accounts payable: linked to purchase orders; invoice receipt; matching (3-way: PO → receipt → invoice); payment scheduling; status (pending/paid/overdue)
- Accounts receivable: linked to contracts/quotations; invoice issuance; payment tracking; status (pending/partial/paid); aging reports
- Financial reports: income statement; balance sheet; cash flow; per-project breakdown; period comparison; export to CSV/Excel
- Egypt-specific rules: VAT (value-added tax); EGP currency; tax reporting; withholding tax on contracts; local compliance
- ETA e-invoice adapter: e-invoice requests to tax authority are formatted correctly; response is parsed and stored; audit log entry created for each submission
- CI checks: pnpm format:check, lint, typecheck, build pass for finance-related packages
- Gate: all finance accounting tests pass in CI

## Out of scope

- Bank integration or external payment processing (Phase 2+)
- Payroll processing (separate Phase or handled externally)
- Tax filing beyond reporting (Phase 2+)
- Audit external engagement (Phase 2+)

## Requirement references

- ERP_COMPANY.md: §7 (Finance & Accounting — double-entry, journal entries, audit trail, VAT, EGP)
- CUSTOMER_APP.md: (no direct finance references — customer sees no internal costs/profit/internal notes per domain rules)
- ENGINEER_APP.md: (no direct finance references — engineer sees no internal costs/profit)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — financial data isolation), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for finance service setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before finance can enforce financial data isolation per project.
- P06 (Projects, Properties & Units): Project and unit data from PHASE-06 is required for per-project account coding and source-document linkage.
- P08 (Procurement): Purchase orders from PHASE-08 feed accounts payable invoices (3-way matching).

## Layer impact (L1–L5)

- L1 UI: erp-web: general ledger chart of accounts; journal entry creator (linked to source); financial reports dashboard (income statement, balance sheet, cash flow); per-project financial breakdown; VAT summary; account search; export; account permissions
  - customer-mobile: (per domain rules: customer sees no internal costs, profit, or internal notes) — only view project-linked invoices status (paid/unpaid) and payment due alerts; cannot access general ledger
  - engineer-mobile: (per domain rules: engineer sees only assigned projects/units) — view own project's invoice status; cannot access general ledger or financial reports
- L2 API: finance service (DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware); journal entry use cases (create linked to source, post with approval); ledger use cases (chart of accounts, balance tracking, period closing); report use cases (income statement, balance sheet, cash flow, per-project breakdown); AP/AR use cases (invoice matching, payment scheduling, aging); Egypt-specific use cases (VAT calc, tax reporting, withholding)
- L3 business: finance use cases (double-entry bookkeeping; journal entry creation with source linkage; ledger management; financial report generation); AP/AR workflow; Egypt-specific rules (VAT, withholding tax, compliance). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: finance repos (PostgreSQL: accounts, journal_entries, general_ledger, ap_invoices, ar_invoices, payments, tax_rates, tax_reports); source_document_links; account hierarchies. Implements business/ports. Parameterised SQL only.
- L5 db: accounts table (id, code, name, type: enum [asset/liability/equity/revenue/expense], parent_code, project_code, is_mandatory, created_at, updated_at); journal_entries table (id, debit_account_id, credit_account_id, amount, currency, source_type: enum [PO/contract/invoice/stage_submission], source_id, description, eng_manager_approval, approved_at, posted_at, created_at, updated_at); general_ledger table (id, account_id, period, debit, credit, balance, running_balance, created_at, updated_at); ap_invoices table (id, purchase_order_id, vendor_id, amount, currency, vat_rate, total_amount, status: pending/partial/paid, invoice_date, due_date, paid_at, created_at, updated_at); ar_invoices table (id, contract_id or quotation_id, amount, currency, vat_rate, total_amount, status: pending/partial/paid, invoice_date, due_date, received_from, created_at, updated_at); tax_rates table (id, rate, type: enum [VAT/withholding], description, effective_from, expired, created_at, updated_at); tax_reports table (id, period, vat_output, vat_input, withholding_tax, net_amount, submitted, created_at, updated_at); accounts table has self-referencing hierarchy for parent_code

## Backend deliverables

- finance service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis/Postgres)
  - POST /accounts → create chart-of-accounts entry (body: { code, name, type, parent_code?, project_code? }); authz: finance manager + eng manager
  - GET /accounts → list accounts (query: type, project_code; authz-dependent)
  - GET /accounts/:id → return account (authz: finance + manager + eng manager)
  - PATCH /accounts/:id → update account (authz: finance manager; cannot reparent across projects)
  - POST /journal-entries → create journal entry linked to source document (body: { debit_account_id, credit_account_id, amount, currency, source_type, source_id, description }); eng_manager_approval required; auto-balance validation; authz: finance manager + eng manager
  - GET /journal-entries → list journal entries (query: account_id, period, source_type, source_id; authz-dependent)
  - GET /journal-entries/:id → return journal entry (authz: finance + manager + eng manager; append-only, no edit/delete)
  - POST /general-ledger → post period balance (body: { account_id, period, debit, credit }); authz: finance manager; period closing only
  - GET /general-ledger → list ledger entries (query: account_id, period; authz-dependent)
  - POST /ap-invoices → create accounts payable invoice linked to PO (body: { purchase_order_id, vendor_id, amount, currency, vat_rate, total_amount, invoice_date, due_date }); authz: finance manager + eng manager
  - GET /ap-invoices → list AP invoices (query: vendor_id, status, period; authz-dependent)
  - GET /ap-invoices/:id → return AP invoice (authz: finance + manager + eng manager)
  - PATCH /ap-invoices/:id → update payment status (body: { status: pending/partial/paid, paid_at? }); authz: finance manager
  - POST /ar-invoices → create accounts receivable invoice linked to contract/quotation (body: { contract_id?, quotation_id?, amount, currency, vat_rate, total_amount, invoice_date, due_date, received_from }); authz: finance manager + eng manager
  - GET /ar-invoices → list AR invoices (query: contract_id, quotation_id, status; authz-dependent)
  - GET /ar-invoices/:id → return AR invoice (authz: finance + manager + eng manager)
  - POST /payments → record payment (body: { invoice_id, amount, currency, payment_date, method }); authz: finance manager
  - GET /payments → list payments (query: invoice_id, period; authz-dependent)
  - POST /tax-rates → create tax rate (body: { rate, type: VAT/withholding, description, effective_from, expired? }); authz: eng manager
  - GET /tax-rates → list tax rates (query: type, period; authz-dependent)
  - POST /tax-reports → generate tax report for period (body: { period }); authz: eng manager
  - GET /tax-reports → list tax reports (query: period; authz-dependent)
  - POST /reports/income-statement → generate income statement (body: { period, project_code? }); authz: finance + eng manager
  - POST /reports/balance-sheet → generate balance sheet (body: { period, project_code? }); authz: finance + eng manager
  - POST /reports/cash-flow → generate cash flow statement (body: { period }); authz: finance + eng manager
  - POST /reports/vat-summary → generate VAT summary (body: { period }); authz: finance + eng manager

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    ACCOUNT ||--|{ JOURNAL_ENTRIES : debit
    ACCOUNT ||--|{ JOURNAL_ENTRIES : credit
    ACCOUNT ||--|{ GENERAL_LEDGER : ledger
    ACCOUNT ||--o{ AP_INVOICES : vendor_id
    ACCOUNT ||--o{ AR_INVOICES : customer_id

    ACCOUNT {
        int id PK
        varchar code
        varchar name
        varchar type "enum: asset/liability/equity/revenue/expense"
        varchar parent_code FK "self-referencing"
        varchar project_code
        bool is_mandatory
        timestamp created_at
        timestamp updated_at
    }

    JOURNAL_ENTRIES {
        int id PK
        int debit_account_id FK
        int credit_account_id FK
        numeric amount
        varchar currency
        varchar source_type "enum: PO/contract/invoice/stage_submission"
        int source_id FK
        text description
        bool eng_manager_approval
        timestamp approved_at
        timestamp posted_at
        timestamp created_at
        timestamp updated_at
    }

    GENERAL_LEDGER {
        int id PK
        int account_id FK
        varchar period
        numeric debit
        numeric credit
        numeric balance
        numeric running_balance
        timestamp created_at
        timestamp updated_at
    }

    AP_INVOICES {
        int id PK
        int purchase_order_id FK
        int vendor_id FK
        numeric amount
        varchar currency
        numeric vat_rate
        numeric total_amount
        varchar status "enum: pending/partial/paid"
        timestamp invoice_date
        timestamp due_date
        timestamp paid_at
        timestamp created_at
        timestamp updated_at
    }

    AR_INVOICES {
        int id PK
        int contract_id FK
        int quotation_id FK
        numeric amount
        varchar currency
        numeric vat_rate
        numeric total_amount
        varchar status "enum: pending/partial/paid"
        timestamp invoice_date
        timestamp due_date
        timestamp received_from
        timestamp created_at
        timestamp updated_at
    }

    TAX_RATES {
        int id PK
        numeric rate
        varchar type "enum: VAT/withholding"
        varchar description
        timestamp effective_from
        bool expired
        timestamp created_at
        timestamp updated_at
    }

    TAX_REPORTS {
        int id PK
        varchar period
        numeric vat_output
        numeric vat_input
        numeric withholding_tax
        numeric net_amount
        bool submitted
        timestamp created_at
        timestamp updated_at
    }
```

*Entities: accounts (chart of accounts with self-referencing hierarchy), journal_entries (double-entry with source linkage and eng_manager_approval), general_ledger (period balances with running balance), AP_invoices (accounts payable), AR_invoices (accounts receivable), tax_rates (VAT/withholding rates), tax_reports (periodic tax filings).

## Web deliverables

- erp-web:
  - Chart of accounts: searchable; filter by type; add/edit account; parent account hierarchy; project coding; mandatory flag; view account balance; permissions per account
  - Journal entry creator: linked to source document (PO/contract/invoice/stage submission); auto-numbering; amount + currency; debit/credit auto; eng_manager_approval required; view audit trail; cannot edit/delete history
  - General ledger: period selector; account-wise drilldown; debit/credit/balance; running balance; period closing; export to CSV/Excel
  - Financial reports dashboard: income statement; balance sheet; cash flow statement; per-project breakdown; period comparison; VAT summary; export; date range picker
  - Accounts payable: invoice list per vendor; matching (3-way: PO → receipt → invoice); payment scheduling; status (pending/partial/paid/overdue); vendor performance; export
  - Accounts receivable: invoice list per contract/quotation; payment tracking; aging reports; status (pending/partial/paid); payment history; export
  - Egypt-specific: VAT calculator; tax reports; withholding tax per contract; EGP currency formatting; local compliance checklist; tax rate management

## Mobile deliverables

- customer-mobile: (per domain rules)
  - View project-linked invoices status (paid/unpaid); payment due alerts; cannot access general ledger or financial reports per domain rules
  - VAT-visible summaries only (masked internal costs/profit)
- engineer-mobile:
  - View own project's invoice status; payment due alerts; cannot access general ledger or financial reports per domain rules

## Security & authorization rules

- Customers see no internal costs, profit, or internal notes (per domain rules — UI hiding is not enough, permissions enforced in backend)
- Engineers see only assigned projects/units' invoice status; cannot access general ledger or financial reports
- Journal entries: append-only audit trail; users cannot edit or delete history; eng_manager_approval required for postings
- Financial data isolation: per-project coding; cannot reparent budget across projects; no cross-project expense reparenting
- VAT: calculated per Egyptian rules; masked in UI for non-authorized viewers; reported in EGP
- No CORS: * with credentials; no disabled TLS verification
- Containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI

## Test plan

- Double-entry bookkeeping tests: every transaction has balanced debit + credit; append-only audit trail; cannot edit/delete history
- Journal entry tests: create linked to source; eng_manager_approval required; audit trail visible; version chain
- General ledger tests: period closing; balance tracking; running balance correctness; period comparison
- Financial reports tests: income statement accuracy; balance sheet balancing; cash flow reconciliation; VAT summary correctness
- AP tests: 3-way matching (PO → receipt → invoice); payment scheduling; status flow; vendor performance
- AR tests: invoice issuance; payment tracking; aging reports; status flow
- Egypt-specific tests: VAT calculation per Egyptian rules; withholding tax per contract; tax report format; EGP currency formatting
- Cross-tenant data tests: customer → other project's financial data → 403; engineer → other project's ledger → 403; user → edit another's journal entry → 403

## Acceptance criteria

- Double-entry bookkeeping operational: every transaction balanced; audit trail; cannot edit/delete
- Journal entries: linked to source documents; eng_manager_approval for postings; audit trail
- General ledger: chart of accounts; period balances; running balance; period closing
- Financial reports: income statement, balance sheet, cash flow; per-project breakdown; VAT summary
- Accounts payable: 3-way matching; payment scheduling; status flow
- Accounts receivable: invoice tracking; payment aging; status flow
- Egypt-specific: VAT calculator; tax reports; withholding tax; EGP formatting
- ETA e-invoice adapter: e-invoice requests to tax authority are formatted correctly; response is parsed and stored; audit log entry created for each submission
- pnpm format:check, lint, typecheck, build pass for finance-related packages
- Gate: all finance accounting tests pass in CI

## Risks & open decisions

| #   | Risk                                                                          | Mitigation                                                                                                                     |
| --- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Double-entry bookkeeping: ensure balance; every debit has matching credit     | Auto-balance validation in L3 business; tested; parameterised SQL only; no string-concatenate SQL                              |
| 2   | Journal entries: append-only audit trail; users cannot edit or delete history | Enforce at DB level (soft-delete with version column); L3 business never modifies past entries; audit log entry on any attempt |
| 3   | Egypt-specific: VAT and withholding tax compliance                            | Define rates per ADR-0013; tested per Egypt tax law; tax reports generated per period; never estimated                         |
| 4   | Open question: chart of accounts hierarchy depth                              | Document in ADR; default: 5 levels max; periodic review; no unlimited nesting                                                  |
| 5   | Open question: financial period close process                                 | Define per ADR; automated close with reconciliation; manual review for adjustments                                             |

## Definition of done

- Finance service typechecks/builds green (TS strict, no errors)
- Double-entry bookkeeping verified end-to-end in CI (every transaction balanced; audit trail)
- Journal entry creation with source linkage verified
- General ledger: chart of accounts + period closing works
- Financial reports: income statement, balance sheet, cash flow generate correctly
- AP: 3-way matching; payment scheduling; status flow
- AR: invoice tracking; payment aging; status flow
- Egypt-specific: VAT; withholding tax; tax reports; EGP formatting
- Gate: all finance accounting tests pass in CI

## Step breakdown

9.1 Build double-entry bookkeeping use case
9.2 Implement journal entry creation with source linkage
9.3 Implement general ledger and chart of accounts
9.4 Build financial reports dashboard (IS, BS, CF, VAT)
9.5 Build accounts payable (3-way matching, payment scheduling)
9.6 Build accounts receivable (invoice tracking, payment aging)
9.7 Implement Egypt-specific rules (VAT, withholding tax, compliance)
9.8 Build erp-web finance UI (GL, journals, reports, AP, AR, Egypt rules)
9.9 Write finance accounting test suite
