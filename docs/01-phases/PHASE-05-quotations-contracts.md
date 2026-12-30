# PHASE-05: Quotations & Contracts

## Status

Pending

## Goal

Build the quotes service (templates, versions, approvals) and contracts service (creation with customer↔project↔units link, e-signature adapter interface, change log), and Customer Activation (ownership verification → link user to contract).

## In scope

- Quotes service: template CRUD, versioning (draft -> approved -> sent -> signed -> closed), approval workflow (requires Engineering Manager approval).
- Contracts service: contract creation linking customer↔project↔units (by stable Room ID, never by name); change log on every modification.
- E-signature adapter interface (provider undecided — contract-agnostic model).
- Customer Activation: ownership verification before linking user to contract (CUSTOMER_APP.md: "سادساً: تحويل المستخدم إلى عميل متعاقد – Customer Activation").
- Contract↔customer↔project↔units linkage: units linked to contracts by stable Room ID.
- PDF generation for quotations and contracts from templates.
- Event publishing for contract status changes via transactional outbox.

## Out of scope

- E-signature provider integration (concrete adapter implemented in later phase).
- Automated contract renewal engine.
- Direct payment processing or invoice generation (PHASE-08).

## Requirement references

- ERP_COMPANY.md: 3. إدارة عروض الأسعار والعقود (Quotations & Contracts)
- CUSTOMER_APP.md: سادسًا: تحويل المستخدم إلى عميل متعاقد – Customer Activation

## Depends on

- PHASE-02: Platform Services (Identity, Auth)
- PHASE-03: Core Platform (Units, Projects structure)
- PHASE-04: CRM & Sales (Leads, Customers)

## Layer impact (L1–L5)

- **L1 UI**: Quotes list/detail with versioning, contract creation UI, Customer Activation dashboard in ERP Web and Mobile.
- **L2 API**: REST endpoints for Quotes, Contracts, E-signature adapter, and Customer Activation.
- **L3 Business**: Quote versioning rules, Engineering Manager approval checks, Contract state machine, Customer Activation ownership verification logic.
- **L4 Data**: Drizzle repositories for Quotes and Contracts; Event outbox for status updates.
- **L5 DB**: `quotes` and `contracts` PostgreSQL database schema; UUIDv7 primary keys.

## Backend deliverables

- `services/quotes` and `services/contracts` scaffolded with 5-layer architecture.
- REST API for Quote templates, versions, and approvals.
- REST API for Contract management, unit linkage, and change log.
- Customer Activation endpoints for ownership verification and user-contract linking.
- E-signature adapter interface definition.

## Data model

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> UnderReview : Submit for approval
    UnderReview --> Approved : Eng Manager approves
    Approved --> Sent : Send to Customer
    Sent --> Signed : E-signature complete
    Signed --> Active : Customer Activation (Verified)
    Active --> Terminated : Contract ended
    Terminated --> [*]
```

## Web deliverables

- Quote Management: Template editor, quote generator, version history viewer, approval workflow UI.
- Contract Management: Contract creation wizard, unit assignment (by Room ID), contract change log viewer.
- Customer Activation Admin: Verification override and linkage management dashboard.

## Mobile deliverables

- Customer App: View quotes, view contract details, initiate e-signature, view activation status.
- Engineer App: View assigned contracts and unit details (read-only).

## Security & authorization rules

- Customers can only view their own quotes and contracts (ownership enforced at L3).
- Quote approval strictly requires Engineering Manager role (`eng-manager`).
- Customer Activation requires valid ownership verification; users cannot self-link without verification.
- Internal costs, profit margins, and internal notes are strictly hidden from customers.
- Units are linked by stable Room ID (immutable) to prevent ambiguity.

## Test plan

- Unit tests for quote versioning and state transitions.
- AuthZ tests for quote approvals (sales rep vs. Eng Manager).
- Integration tests for Customer Activation ownership verification logic.
- AuthZ tests preventing cross-tenant access to contracts.
- E-signature adapter interface mock invocation tests.

## Acceptance criteria

- [ ] Quote created with template and versioning; status progresses draft -> approved -> sent -> signed -> closed.
- [ ] Contract created linking customer↔project↔units by stable Room ID (never by name); change log entries recorded.
- [ ] E-signature adapter interface implemented (provider-agnostic model) and tested with mock adapter.
- [ ] Customer Activation verifies ownership before linking user to contract; unverified users cannot link.
- [ ] Quotation and contract PDFs generated with proper Arabic font support and RTL layout.
- [ ] Contract status changes publish integration events via transactional outbox.
- [ ] All IDs use UUIDv7 and money fields use numeric(19,4).

## Risks & open decisions

- E-signature provider selection deferred; interface must remain strictly provider-agnostic.
- PDF generation rendering performance for complex contract documents.

## Definition of done

- L3-L5 implemented for Quotes and Contracts services.
- Customer Activation flow verified end-to-end.
- 80%+ test coverage across quotes and contracts services.
- Zero `pnpm layers` violations.
- Documentation updated and verified by `check-docs.mjs`.

## Step breakdown

5.1 Build quotes service (templates, versions, approvals).
CI: `pnpm test` for quotes service.
5.2 Build contracts service (creation, unit linking, change log).
CI: `pnpm test` for contracts service.
5.3 Define and implement E-signature adapter interface with mock implementation.
CI: `pnpm test` for e-signature adapter.
5.4 Implement Customer Activation ownership verification and user-contract linking.
CI: `pnpm test` for customer activation logic.
5.5 Develop ERP Web screens for Quotes, Contracts, and Customer Activation.
CI: Playwright tests for Web UI.
5.6 Develop Mobile App views for Quotes, Contracts, and Activation.
CI: `pnpm typecheck` for mobile packages.
5.7 End-to-end integration test for lead -> quote -> contract -> activation flow.
CI: Integration test suite passes.
