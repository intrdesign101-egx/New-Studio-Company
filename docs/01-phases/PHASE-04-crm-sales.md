# PHASE-04: CRM & Sales (Part 1)

## Status

PLANNED

## Goal

Build the sales service (leads, customers, assignment to reps, calls/meetings log, pipeline, source, conversion metrics, commission), and inbound lead ingestion from Customer App contract request. This phase establishes the pipeline from lead to closed contract, enabling the sales workflow that feeds contracts in Phase 5.

## In scope

- Sales service: lead CRUD, customer assignment to rep, calls/meetings log, pipeline stage tracking (customizable stages), source tracking (referral/website/partner/phone), conversion metrics (lead→qualified→won→lost rates), commission entity calculation (percentage of won deal), inbound lead ingestion from Customer App contract request
- Pipeline stage: configurable stages (e.g., New → Contacted → Qualified → Proposal → Negotiation → Won → Lost); stage progression requires authz
- Source tracking: enum of acquisition sources with counts per source
- Conversion metrics: calculated per rep, per team, per time period; stored as aggregated entities
- Commission: calculated on won deals; stored with payment status (pending/paid); linked to sales rep and contract
- Inbound lead ingestion: when Customer App creates a contract request → lead auto-created and assigned to sales rep; linked to customer eventually

## Out of scope

- Sales quota tracking (Phase 2+)
- Sales commission payout automation (calculation only; payout in Phase 9 finance)
- External CRM integration (config-driven only; provider later)
- Advanced analytics (BI dashboard Phase 13+)
- Sales forecasting (Phase 13+)

## Requirement references

- ERP_COMPANY.md: §2 (CRM & Sales — leads, customers, pipeline, source, conversion, commission)
- CUSTOMER_APP.md: §2 (Explore Company), §3 (Contract Request), §4 (Contract Request details)
- ENGINEER_APP.md: §3 (My Assigned Projects — linked to sold projects), §4 (My Work Today — linked to won deals)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — resource authz), §7 Step E gate

## Layer impact (L1–L5)

- L1 UI: erp-web: leads pipeline view, customer detail page, sales rep assignment UI, calls/meetings log, conversion metrics dashboard, commission calculator; mobile apps: explore company screen (CUS §2), contract request initiation, lead/customer view
- L2 API: sales API endpoints (lead CRUD, customer assignment, calls/meetings log, pipeline stage tracking, source tracking, conversion metrics, commission calculation, inbound lead ingestion); DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware. No business logic.
- L3 business: sales use cases (lead progression through pipeline; commission calculation; customer assignment; inbound lead ingestion); source tracking; conversion metrics calculation. Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: sales repos (PostgreSQL: leads, customers, pipeline_stages, sources, conversion_metrics, commissions); RabbitMQ adapters for lead routing; Redis for metrics caching. Implements business/ports. Parameterised SQL only.
- L5 db: leads table (id, account_id, name, email, phone, source, status, pipeline_stage, estimated_value, converted_customer_id, lost_reason, created_at, updated_at); customers table (id, account_id, name, email, phone, source, linked_lead_id, created_at, updated_at); pipeline_stages table (id, name, order, win_probability, created_at); sources table (id, name, enum, created_at); conversion_metrics table (id, rep_id, period, lead_count, qualified_count, won_count, lost_count, created_at, updated_at); commissions table (id, sale_id, rep_id, percentage, amount, payment_status, paid_at, created_at, updated_at).

## Backend deliverables

- sales service: NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis)
  - POST /leads → create lead (body: { name, email, phone, source: enum [referral/website/partner/phone], estimated_value? }); returns lead_id; authz: sales rep can create own leads plus assigned
  - GET /leads → list leads (query: pipeline_stage, source, rep_id, converted_customer_id, lost_reason; authz: rep sees own + assigned; manager sees all)
  - GET /leads/:id → return lead (authz: own + assigned; converter sees linked customer; engineer sees related project)
  - PATCH /leads/:id → update lead stage/status (body: { pipeline_stage: enum, lost_reason? }); authz: rep for own; manager can reopen lost
  - POST /leads/:id/calls → add call/meeting log (body: { date, type: call/meeting, duration, notes, follow_up_action }); returns call_id; authz: rep own + assigned
  - GET /leads/:id/calls → list calls/meetings for lead (authz: own + assigned)
  - POST /leads/:id/convert → convert lead to customer (body: { customer_data, linked_project_ids }); creates customer + linked leads; authz: rep + sales manager
  - GET /customers → list customers (query: linked_lead_id, rep_id; authz-dependent)
  - GET /customers/:id → return customer (authz: own; rep assigned; engineer linked project)
  - POST /customers/:id → update customer (authz: own or assigned rep)
  - GET /pipeline/stages → list pipeline stages (authz: all; configurable via admin)
  - POST /pipeline/stages → add new stage (authz: sales manager only)
  - GET /conversion-metrics → calculate conversion metrics (body: { period: start_date, end_date, group_by: rep/team }); returns aggregated entities
  - POST /commissions → create commission entry (body: { sale_id, rep_id, percentage, estimated_amount }); returns commission_id; authz: rep own + sales manager
  - GET /commissions → list commissions (query: rep_id, payment_status; authz: own or all)
  - POST /ingest/lead → inbound lead from Customer App contract request (body: { customer_name, email, phone, contract_details }); creates lead + assigns to default rep; returns lead_id
- source tracking enum: [referral, website, partner, phone, trade_show, advertisement]
- conversion metrics: calculated per rep/team per period; stored with lead_count, qualified_count, won_count, lost_count, win_rate
- commission: percentage of won deal amount; payment_status: pending/paid; linked to sale and rep

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> LeadCreated
    LeadCreated --> Contacted : rep makes first contact
    Contacted --> Qualified : qualification completed
    Qualified --> Proposal : proposal sent
    Proposal --> Negotiation : negotiations started
    Negotiation --> Won : deal closed
    Negotiation --> Lost : deal lost
    Won --> CommissionCalculated : auto on status → Won
    Lost --> [*]

    note right of Leads
      id, account_id, name, email, phone, source,
      status, pipeline_stage, estimated_value,
      converted_customer_id, lost_reason, created_at, updated_at
    end note

    note right of Customers
      id, account_id, name, email, phone, source,
      linked_lead_id, created_at, updated_at
    end note

    note right of Commissions
      id, sale_id, rep_id, percentage, amount,
      payment_status, paid_at, created_at, updated_at
    end note
```

*Entities: leads (id, account_id, name, email, phone, source (enum), status, pipeline_stage, estimated_value, converted_customer_id, lost_reason, created_at, updated_at), customers (id, account_id, name, email, phone, source, linked_lead_id, created_at, updated_at), pipeline_stages (id, name, order, win_probability, created_at), sources (id, name, enum, created_at), conversion_metrics (id, rep_id, period, lead_count, qualified_count, won_count, lost_count, win_rate, created_at, updated_at), commissions (id, sale_id, rep_id, percentage, amount, payment_status, paid_at, created_at, updated_at)).

## Web deliverables

- erp-web:
  - Leads pipeline view: kanban-style board with stages; drag-and-drop stage progression; filter by source, rep, status
  - Customer detail page: full customer history, linked leads, conversion metrics
  - Sales rep assignment UI: assign lead/customer to rep; view assigned leads/customers
  - Calls/meetings log: add log entry per lead; list all logs for lead
  - Conversion metrics dashboard: pipeline conversion rates (lead→qualified→won→lost) per rep/team; time period selector
  - Commission calculator: view commissions per rep; filter by period; payment status
  - Inbound lead ingestion UI: manually trigger lead creation from CUS contract request; view result
  - Pipeline stage configuration: admin UI to add/edit pipeline stages (authz: sales manager only)
  - Global CSS with RTL-friendly properties
- Mobile deliverables exposure: explore company, contract request, lead view

## Mobile deliverables

- customer-mobile:
  - Explore Company screen (CUS §2): list companies/Projects with basic info; search; filter
  - Contract Request initiation: fill form → creates lead in sales service; assigned to default rep; returns lead_id
  - Lead/Customer view: read-only view of lead/customer details (assigned rep, pipeline stage, estimated value)
- engineer-mobile:
  - Lead/Customer view (read-only): linked to sold projects (§3); pipeline stage; estimated value

## Security & authorization rules

- Sales reps see only assigned leads/customers (server-side authz on every endpoint)
- Engineers see only assigned projects/units (linked to won deals); pipeline data visible only through project link
- Customers see their own contract data only (linked_lead_id → lead → rep); cannot view other customers
- Pipeline stage progression requires authz: rep can advance; manager can reopen lost; sales manager can configure stages
- Inbound lead ingestion: only from authenticated Customer App flow; linked to eventual customer; no self-creation by regular user
- Source tracking: authenticated; cannot spoof source on lead creation (validated enum only)
- Conversion metrics: read-only aggregated; cannot be manually inflated per rep
- Commission: calculated auto on won status; payment manually triggered; linked to rep and sale; cannot be transferred between reps

## Test plan

- Lead/customer CRUD tests: creation with valid data; source enum validation; FK constraints; authz per endpoint
- Pipeline stage transition tests: happy path progression; lost reason required on Lost; reopen lost by manager
- Call/meeting log tests: add log → stored with lead; list logs → filtered by authz
- Lead conversion tests: convert lead → customer → linked customer has linked_lead_id; commission auto-created
- Conversion metrics tests: calculate per rep/period; win_rate = won/lead; edge cases (zero leads → 0%)
- Commission calculation tests: percentage of estimated_value; payment_status tracking; payment triggered manually
- Inbound lead ingestion tests: from CUS contract request → lead created + assigned; customer linked correctly
- Negative authZ tests: other rep's leads → 403; engineer's unrelated project → 403; customer sees only own
- sales service typechecks/builds green across all layers

## Acceptance criteria

- Lead created with source enum and estimated_value; pipeline stage defaults to first stage
- Pipeline stage progresses through defined path (New→Contacted→Qualified→...→Won/Lost)
- Call/meeting log added per lead; list shows correct logs with authz filtering
- Lead conversion to customer creates customer + links lead → customer; commission auto-created
- Conversion metrics calculated correctly (win_rate = won/lead); stored per rep/period
- Commission calculated on won deals; payment_status pending → manually paid
- Inbound lead from CUS contract request creates lead + assigns to default rep + links eventually
- Sales reps see only assigned leads/customers; engineers see linked projects; customers see own data only
- Gate: all sales tests pass in CI

## Definition of done

- Sales service typechecks/builds green (TS strict, no errors)
- erp-web sales UI compiles (leads pipeline, customer detail, commission calculator, inbound ingestion)
- CUS contract request → lead ingestion works end-to-end (tested in CI)
- Gate: all sales tests pass in CI
- Step breakdown completed and verified:
  4.1 Build sales service (leads, customers, pipeline, commission)
  4.2 Implement calls/meetings logging
  4.3 Create source tracking and conversion metrics
  4.4 Build inbound lead ingestion from CUS contract request
  4.5 Create erp-web sales UI components
  4.6 Build mobile explore & contract request screens
  4.7 Write sales service test suite

## Step breakdown

4.1 Build sales service (leads, customers, pipeline, commission)
4.2 Implement calls/meetings logging
4.3 Create source tracking and conversion metrics
4.4 Build inbound lead ingestion from CUS contract request
4.5 Create erp-web sales UI components
4.6 Build mobile explore & contract request screens
4.7 Write sales service test suite
