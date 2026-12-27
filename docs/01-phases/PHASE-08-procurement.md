# PHASE-08: Procurement

## Status

PLANNED

## Goal

Establish the procurement and supplier management system for Neo-Studio Platform. This phase covers purchase request workflow, supplier management, purchase order lifecycle, and procurement analytics — all within the project-based purchasing model (no inventory/warehouse module).

## In scope

- Purchase Request lifecycle: Draft → Submitted → Under Review → Approved → Rejected → Purchased → Delivered or Closed; each stage requires proper approvals
- Supplier management: supplier registry; contact info; performance ratings; contract terms per supplier
- Purchase Order creation: linked to purchase request; line items; vendor details; total amount; status tracking
- Procurement approval workflow: engineer can submit; manager approves/rejects; Engineering Manager approves above threshold; project owner visibility
- Project linkage: each purchase request/order linked to project/unit/contract; server-side ownership
- Change order integration: linked to existing projects/change orders; cost impact tracking
- Procurement analytics: spend per project; supplier performance; purchase order status; cost trends

## Out of scope

- Inventory/warehouse module (no warehouse: project-based purchasing only per domain rules)
- Accounting expense recognition (Phase 9 finance — expense recognised on invoice/accrual)
- External ERP integration beyond procurement service (Phase 2+)
- Supplier payment processing (beyond PO status; Phase 9 finance)

## Requirement references

- ERP_COMPANY.md: §6 (Purchasing & Suppliers — purchase requests, suppliers, purchase orders)
- CUSTOMER_APP.md: (no direct procurement references — customer-facing only)
- ENGINEER_APP.md: §16 (Purchase Requests: Draft/Submitted/Under Review/Approved/Rejected/Purchased/Delivered or Closed), §17 (Drawings & Technical Documents — linked to POs)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — procurement data isolation), §7 Step E gate

## Depends on

- P00 (Foundation): Mono-repo structure, shared packages, Docker Compose stack, CI/CD pipeline, and foundational ADRs established in PHASE-00 provide the foundation for procurement service setup.
- P01 (Identity Access Tenancy): User authentication and RBAC from PHASE-01 are required before procurement can enforce tenancy on purchase request/order data.
- P03 (HR & Organization): Employee data from PHASE-03 (engineers, project assignments) is needed for purchase request creation and requester assignment.
- P06 (Projects, Properties & Units): Project and unit data from PHASE-06 is required for purchase request/create linkage to specific projects/units and for change order integration.

## Layer impact (L1–L5)

- L1 UI: erp-web: purchase request creation form; supplier selector; line items; status tracker; purchase order list; change order integration; procurement analytics dashboard; supplier performance chart; spend per project; filter by project/unit
  - engineer-mobile: my purchase requests; submit new request; view own requests status; can submit change orders linked to own units
  - customer-mobile: read-only view of purchase requests linked to own contract; cannot submit or modify
- L2 API: procurement service (DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware); purchase request use cases (create, status progression, approval); purchase order use cases (create from request, line items, vendor details); supplier use cases (registry, performance); change order integration
- L3 business: procurement use cases (purchase request lifecycle; purchase order creation; supplier management); approval workflow; project linkage. Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: procurement repos (PostgreSQL: purchase_requests, purchase_orders, suppliers, procurement_activities); change order adapters; supplier performance tracking. Implements business/ports. Parameterised SQL only.
- L5 db: purchase_requests table (id, project_id, unit_id, title, description, status: enum [Draft/Submitted/Under Review/Approved/Rejected/Purchased/Delivered/Closed], requester_engineer_id, approver_id, created_at, updated_at); purchase_orders table (id, purchase_request_id, supplier_id, title, description, total_amount, currency, status: enum [Draft/Submitted/Approved/Rejected/Purchased/Delivered/Closed], line_items JSONB, vendor_details JSONB, created_at, updated_at); suppliers table (id, name, contact_name, contact_email, contact_phone (+20, normalised), country, performance_rating, contract_terms JSONB, created_at, updated_at); procurement_activities table (id, purchase_request_id or purchase_order_id, type: enum [request/po/change_order], title, description, logged_at, created_at, updated_at)

## Backend deliverables

- procurement service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /purchase-requests → create purchase request (body: { project_id, unit_id, title, description }); authz: assigned engineer + project/unit owner
  - GET /purchase-requests → list purchase requests (query: project_id, unit_id, status; authz-dependent)
  - GET /purchase-requests/:id → return purchase request (authz: requester + project/unit owner + manager)
  - PATCH /purchase-requests/:id → update purchase request status (body: { status: draft/submitted/under_review/approved/rejected/purchased/delivered/closed }); authz: manager + eng manager; engineer can submit
  - POST /purchase-orders → create purchase order from approved request (body: { purchase_request_id, supplier_id, title, description, total_amount, currency, line_items, vendor_details }); authz: manager + eng manager; purchase request must be approved
  - GET /purchase-orders → list purchase orders (query: purchase_request_id, supplier_id, status; authz-dependent)
  - GET /purchase-orders/:id → return purchase order (authz: requester + project/unit owner + manager)
  - POST /suppliers → create supplier (body: { name, contact_name, contact_email, contact_phone, country, performance_rating, contract_terms }); authz: manager + eng manager
  - GET /suppliers → list suppliers (query: name, country, performance_rating; authz-dependent)
  - GET /suppliers/:id → return supplier (authz: manager + eng manager)
  - PATCH /suppliers/:id → update supplier (body: { contact_name, contact_email, contact_phone, country, performance_rating, contract_terms }); authz: manager + eng manager
  - Event publishing: on purchase request created → event "pr_created"; on status change → event "pr_status_changed"; on PO created → event "po_created"; on PO status change → event "po_status_changed"

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> PRCreated
    PRCreated --> PRSubmitted : engineer submits
    PRSubmitted --> PRUnderReview : manager reviews
    PRUnderReview --> PRApproved : eng manager + project owner approves (above threshold)
    PRApproved --> PRPurchased : purchase order created
    PRPurchased --> PRDelivered : delivered to site
    PRDelivered --> PRClosed : formal closeout
    PRCreated --> PRRejected : rejected at any stage
    PRUnderReview --> PRRejected : manager rejects
    PRApproved --> PRRejected : eng manager rejects

    note right of PurchaseRequests
      id, project_id, unit_id, title, description, status (8 enum: Draft/Submitted/Under Review/Approved/Rejected/Purchased/Delivered/Closed), requester_engineer_id, approver_id, created_at, updated_at
    end note

    note right of PurchaseOrders
      id, purchase_request_id, supplier_id, title, description, total_amount, currency, status (7 enum: Draft/Submitted/Approved/Rejected/Purchased/Delivered/Closed), line_items, vendor_details, created_at, updated_at
    end note

    note right of Suppliers
      id, name, contact_name, contact_email, contact_phone (E.164 +20, Arabic-Indic normalised), country, performance_rating, contract_terms, created_at, updated_at
    end note

    note right of ProcurementActivities
      id, purchase_request_id or purchase_order_id, type (3 enum: request/po/change_order), title, description, logged_at, created_at, updated_at
    end note
```

*Entities: purchase_requests (8-stage lifecycle), purchase_orders, suppliers, procurement_activities.

## Web deliverables

- erp-web:
  - Purchase request creation form: title + description; project/unit selector; line items (items + quantities); supplier selector (registry); status tracking; submit to review
  - Purchase order list: linked to purchase requests; status (Draft/Submitted/Approved/Rejected/Purchased/Delivered/Closed); create PO from approved request; view PO details
  - Supplier management: supplier registry; add/edit supplier; contact info; performance ratings; contract terms; filter by country/name
  - Change order integration: link PO to existing project/change order; cost impact tracking; view linked change orders
  - Procurement analytics: spend per project; supplier performance chart; purchase order status breakdown; cost trends over time; export to CSV
  - Approval workflow: list pending requests; engineer can submit; manager approves/rejects; eng manager approves above threshold; project owner visibility; audit entry on each action

## Mobile deliverables

- engineer-mobile:
  - My purchase requests: list own requests; can submit new; view status progression; can submit change orders for own units
  - Purchase order view: own POs; status; can view details; linked to unit
  - Change order submission: create linked to own unit; view status; can submit for review
- customer-mobile: (read-only)
  - Purchase requests linked to contract: list; status; cannot submit or modify; view PO status

## Security & authorization rules

- Engineers see only assigned projects/units; purchase requests linked to own projects/units only (server-side ownership on every endpoint)
- Purchase requests: requester must be assigned engineer + project/unit owner; approval requires manager + eng manager (threshold-dependent); project owner can view all requests for own project
- Purchase orders: linked to specific purchase request + supplier; cannot create PO for another's request; vendor details owned by request
- Change orders: linked to project/unit; engineer can submit for own units; manager + eng manager approve/reject; project owner can view all
- Supplier data: each supplier owned by project/organization; cannot create supplier for another's project
- Project linkage: each PR/PO linked to project/unit/contract; cannot cross-project; server-side ownership
- E.164 phone validation (+20); Arabic-Indic digits accepted on input and normalised
- No CORS: * with credentials; no disabled TLS verification

## Test plan

- Purchase request lifecycle tests: Draft → Submitted → Under Review → Approved → Purchased → Delivered → Closed; rejections at each stage; approval thresholds
- Purchase order creation tests: from approved request; supplier selection; line items; total amount; status flow
- Supplier management tests: add/edit supplier; performance ratings; contract terms; visibility rules
- Approval workflow tests: engineer submits → manager reviews → eng manager approves (threshold); project owner visibility; audit entry
- Cross-tenant data tests: engineer → other project's PR → 403; customer → other contract's PO → 403; engineer → change order for unassigned unit → 403
- Change order integration tests: link PO to project/change order; cost impact tracking; status flow

## Acceptance criteria

- Purchase request lifecycle: all 8 stages (Draft→Submitted→Under Review→Approved→Rejected→Purchased→Delivered→Closed) with proper approvals
- Purchase order creation: from approved request; supplier; line items; total amount; status flow
- Supplier management: registry; add/edit; performance ratings; contract terms
- Approval workflow: all transitions tested; thresholds; audit entries
- Cross-tenant data access tests pass
- pnpm format:check, lint, typecheck, build pass for procurement-related packages
- Gate: all procurement tests pass in CI

## Risks & open decisions

| #   | Risk                                                                          | Mitigation                                                                                                    |
| --- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Purchase request: ensure no national ID collected unless requirement needs it | Default: do not collect; if required, AES-256-GCM encryption; masked in UI/API; dedicated permission; audited |
| 2   | Purchase order amounts: rounding and currency conversion                      | Define rules in packages/contracts per ADR-0013; tested; integer minor units or numeric(19,4)                 |
| 3   | Open question: supplier onboarding flow                                       | Define per ADR; default: manual review for first-time suppliers; automated after approval                     |
| 4   | Open question: purchase order approval limits                                 | Financial limits defined in packages/contracts; tested; workflow for overrides                                |

## Definition of done

- Procurement service typechecks/builds green (TS strict, no errors)
- Purchase request lifecycle verified end-to-end in CI
- Purchase order creation from approved request verified
- Supplier management: registry + performance tracking
- Approval workflow: all transitions + thresholds + audit entries
- Cross-tenant data access tests pass
- Gate: all procurement tests pass in CI

## Step breakdown

8.1 Build purchase request use case (8-stage lifecycle)
8.2 Implement purchase order creation from approved request
8.3 Build supplier management registry
8.4 Implement approval workflow (thresholds + audit)
8.5 Build erp-web procurement UI (requests, POs, suppliers, analytics, approval workflow)
8.6 Write procurement test suite
