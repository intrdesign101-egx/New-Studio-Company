# PHASE-04: CRM & Sales (Part 1)

## Status

Pending

## Goal

Establish the CRM foundation for tracking leads, customers, and sales activities, including inbound lead capture from the customer app and commission tracking for sales representatives.

## In scope

- Lead management (creation, update, status tracking: New, Contacted, Qualified, Lost, Converted).
- Inbound lead generation from Customer App "Contract Request" (CUSTOMER_APP.md: "رابعًا: طلب التعاقد مع الشركة – Contract Request").
- Lead assignment to Sales Representatives (ERPs).
- Customer entity creation upon lead conversion.
- Activity logging for sales interactions (Calls, Meetings, Notes).
- Sales pipeline visualization and conversion metrics.
- Commission entity for tracking potential earnings per representative.
- Sales representative performance reporting.

## Out of scope

- Quotation generation and management (PHASE-05).
- Contract drafting and e-signature (PHASE-05).
- Financial accounting and double-entry (PHASE-08).
- Project management and execution (PHASE-06).

## Requirement references

- ERP_COMPANY.md: 2. إدارة العملاء والمبيعات (CRM & Sales)
- CUSTOMER_APP.md: رابعًا: طلب التعاقد مع الشركة – Contract Request

## Depends on

- PHASE-02: Platform Services (Identity, Auth)
- PHASE-03: Core Platform (Units, Projects structure)

## Layer impact (L1–L5)

- **L1 UI**: CRM dashboard in ERP Web; Lead/Customer management screens; Activity logs.
- **L2 API**: Sales service endpoints for Lead, Customer, Activity, and Commission CRUD.
- **L3 Business**: Lead conversion logic; Assignment policies; Commission calculation rules.
- **L4 Data**: Drizzle repositories for Sales service; PostgreSQL schema for Sales.
- **L5 DB**: `sales` database migrations; UUIDv7 primary keys.

## Backend deliverables

- `services/sales` scaffolded with 5-layer architecture.
- REST API for Lead/Customer management with Zod validation.
- Integration with `services/customer-gateway` to receive inbound contract requests as leads.
- Background worker for activity notifications and assignment alerts.
- Commission calculation logic based on converted lead value (placeholder for actual contract value).

## Data model

```mermaid
erDiagram
    LEAD {
        uuidv7 id PK
        string full_name
        string phone
        string email
        string source
        string status
        uuidv7 assigned_rep_id FK
        timestamp created_at
    }
    CUSTOMER {
        uuidv7 id PK
        uuidv7 lead_id FK
        string full_name
        string phone
        string email
        timestamp converted_at
    }
    ACTIVITY {
        uuidv7 id PK
        string type
        text description
        timestamp scheduled_at
        uuidv7 lead_id FK
        uuidv7 customer_id FK
        uuidv7 rep_id FK
    }
    COMMISSION {
        uuidv7 id PK
        uuidv7 rep_id FK
        uuidv7 customer_id FK
        numeric amount
        string status
    }

    LEAD ||--o| CUSTOMER : converts_to
    LEAD ||--o{ ACTIVITY : has
    CUSTOMER ||--o{ ACTIVITY : has
    CUSTOMER ||--o{ COMMISSION : generates
```

## Web deliverables

- Lead Management: List view with filters (source, status, rep), detail view, creation form.
- Customer List: View of converted customers and their history.
- Activity Feed: Timeline of interactions for each lead/customer.
- Sales Dashboard: Funnel visualization (New -> Contacted -> Qualified -> Converted).
- Commission Report: View of pending and earned commissions for reps.

## Mobile deliverables

- None for this phase (Customer App "Contract Request" is already defined in PHASE-03 integration, here we focus on the ERP/Backend side of CRM).

## Security & authorization rules

- Sales reps can only see and edit leads/customers assigned to them.
- Sales Managers can see all leads/customers and perform reassignments.
- RBAC enforced at L3 (Business) layer for all CRM operations.
- PII (Phone, Email) masking for non-assigned representatives.
- Audit log for lead status changes and assignments.

## Test plan

- Unit tests for lead conversion business logic.
- Integration tests for inbound lead creation from `customer-gateway`.
- AuthZ tests for record-level ownership (rep assignment).
- API tests for Lead/Customer CRUD with Zod validation.
- Commission calculation validation tests.

## Acceptance criteria

- [ ] Inbound "Contract Request" from Customer App creates a Lead record in "New" status.
- [ ] Sales Managers can assign/reassign Leads to Sales Representatives.
- [ ] Sales Representatives can log calls and meetings against Leads/Customers.
- [ ] Converting a Lead to a Customer creates a Customer record and closes the Lead.
- [ ] Pipeline dashboard correctly reflects lead status distribution.
- [ ] Commissions are correctly created upon lead conversion (with placeholder amounts).
- [ ] Sales representatives cannot view leads assigned to others.
- [ ] All IDs use UUIDv7 and money fields use numeric(19,4).

## Risks & open decisions

- Lead source tracking from marketing campaigns (UTM parameters).
- Notification channel for new assignments (Email vs. Push).

## Definition of done

- L3-L5 implemented for Sales service.
- 80%+ test coverage.
- ERP Web CRM screens functional.
- Zero `pnpm layers` violations.
- Documentation updated and verified by `check-docs.mjs`.

## Step breakdown

4.1 Scaffold `services/sales` and define database schema.
CI: `pnpm build` passes for sales service.
4.2 Implement Lead CRUD and assignment logic.
CI: `pnpm test` for lead management.
4.3 Implement inbound lead handler for Customer App "Contract Request".
CI: Integration test for gateway -> sales lead creation.
4.4 Implement Activity log (Calls/Meetings) and CRM timeline.
CI: `pnpm test` for activities.
4.5 Implement Lead-to-Customer conversion workflow.
CI: `pnpm test` for conversion use case.
4.6 Implement Commission entity and basic calculation logic.
CI: `pnpm test` for commissions.
4.7 Develop ERP Web Lead and Customer management screens.
CI: Playwright tests for CRM UI.
4.8 Develop Sales Dashboard and Pipeline visualization.
CI: Playwright tests for reporting UI.
