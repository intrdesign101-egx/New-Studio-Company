# PHASE-12: Customer App

## Status

PLANNED

## Goal

Build the Customer mobile app (Expo 58 / React Native 0.89 / expo-router 58.1.2 / NativeWind 4.2.7) covering Sign Up, Login, Explore Company, Contract Request, and all 13 sections. Online-only: no offline edits, drafts, queues or persisted offline cache. Idempotency keys prevent duplicates on retry. Customer sees no internal costs, profit, or internal notes. EAS Build + EAS Submit.

## In scope

- Customer App: Sign Up; Login; Explore Company; Contract Request; non-contracted user rules; Customer Activation; Account States (Registered/Contract Pending/Contracted/Suspended/Deactivated)
- 13 sections: 1 Home Dashboard; 2 My Property & 3D View; 3 Project Progress; 4 Costs & Payments; 5 Documents; 6 Customer Service; 7 Handover; 8 Warranty & Maintenance; 9 Notifications Center; 10 Appointments & Visits; 11 My Account; 12 Contact Us & FAQ; 13 Activity History
- Online-only enforcement: server confirmation required before showing success; no offline edits, drafts, queues or persisted offline cache; connectivity status indicator always visible
- Idempotency keys on all write operations (Contract Request, appointment booking, ticket submission, etc.)
- Customer sees no internal costs, profit, or internal notes (per domain rules — backend enforcement, not just UI hiding)
- 3D load failure must not block basic unit data (Room ID linking by stable Room ID)
- Arabic-first i18n (AR/EN); RTL layout with logical CSS properties
- E.164 phone validation (+20); Arabic-Indic digit normalization
- expo-secure-store for tokens; no sensitive data in AsyncStorage

## Out of scope

- Offline-first mode (offline edits, drafts, queues) — explicitly prohibited
- Persisted offline cache
- Background sync when offline
- Push notification content creation (Phase 2+)
- Biometric authentication beyond device capability (Phase 2+)

## Requirement references

- CUSTOMER_APP.md: all sections (Sign Up, Login, Explore Company, Contract Request, non-contracted user rules, Customer Activation, Account States; §1–§13)
- ERP_COMPANY.md: (customer-facing requirements)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — customer authZ), §7 Step E gate

## Depends on

- P00 (foundation: project structure, monorepo, workspace layout)
- P01 (identity/access/tenancy: customers, accounts, authN/authZ)
- P05 (quotations/contracts: contract_requests link to contracts)
- P06 (projects/properties/units: unit data, Room ID mapping)

## Layer impact (L1–L5)

- L1 UI: customer-mobile: all screens per CUSTOMER_APP.md; NativeWind 4.2.7 styling; RTL layout; NativeWind design tokens; expo-router navigation; online-only status bar; idempotency-key handling on all writes; no internal costs/profit/internal notes shown to customer; 3D viewer integration with Room ID mapping; fallback when 3D load fails
- L2 API: customer-mobile API via gateway; no direct service calls from mobile; DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware; no business logic.
- L3 business: customer app use cases (sign up, login, contract request, ticket submission, appointment booking, warranty claim, document access). Pure TS: no framework/IO/ORM imports. Depends only on its own ports/.
- L4 data: customer repos (PostgreSQL: customers, customer_account_states, contract_requests, customer_tickets, customer_appointments, customer_warranty_claims, customer_documents, customer_activity_history); Redis for online status; RabbitMQ outbox for customer events.
- L5 db: customers table (id, email UNIQUE, password_hash, name, phone E164 (+20), account_state: enum [registered/contract_pending/contracted/suspended/deactivated], contract_id FK, verified_at, created_at, updated_at); contract_requests table (id, customer_id FK, status: enum [pending/approved/rejected], requested_at, approved_at, project_id FK); customer_tickets table (id, customer_id FK, status, title, description, created_at); customer_appointments table (id, customer_id FK, scheduled_date, status); customer_warranty_claims table (id, customer_id FK, status, claim_date); customer_documents table (id, customer_id FK, document_type, url, uploaded_at); customer_activity_history table (id, customer_id FK, action, target_type, target_id, timestamp)

## Backend deliverables

- customer-mobile API (via gateway): NestJS on Fastify, Drizzle ORM, Zod validation
  - GET /health/live → 200
  - GET /health/ready → 200 (depends on Redis/Postgres/RabbitMQ)
  - POST /customer/signup → customer registration (body: { email, password, phone }); returns tokens; auth: Argon2id password hash
  - POST /customer/login → customer login; httpOnly + Secure + SameSite cookie for tokens
  - POST /customer/logout → invalidate refresh token; clear httpOnly cookie
  - POST /customer/refresh → refresh token rotation + reuse detection
  - GET /customer/profile → return own customer profile (authz: own customer only)
  - PATCH /customer/profile → update own profile (body: { name, phone }); authz: own customer; cannot set tenantId/customerId/role
  - POST /customer/contract-request → create contract request (body: { project_id, request_details, idempotency_key }); idempotency key prevents duplicates; authz: own customer
  - GET /customer/contract-requests → list own contract requests (query: status; authz: own customer)
  - GET /customer/unit → return own unit data (authz: own contract's unit; Room ID mapping for 3D viewer)
  - GET /customer/project-progress → return own project progress (approved stages only; progress % = approved stages ÷ total stages)
  - GET /customer/costs-payments → return own invoices/payments (authz: own contract only; no internal costs/profit)
  - GET /customer/documents → list own documents (authz: own customer)
  - GET /customer/tickets → list own tickets (query: status; authz: own customer)
  - POST /customer/tickets → create ticket (body: { title, description, idempotency_key }); authz: own customer
  - GET /customer/appointments → list own appointments (query: status, date; authz: own customer)
  - POST /customer/appointments → book appointment (body: { scheduled_date, unit_id, idempotency_key }); authz: own customer
  - GET /customer/warranty-claims → list own warranty claims (query: status; authz: own customer)
  - POST /customer/warranty-claims → create warranty claim (body: { description, idempotency_key }); authz: own customer
  - GET /customer/notifications → list own notifications (authz: own customer)
  - GET /customer/activity-history → list own activity history (authz: own customer)
  - GET /customer/online-status → return connectivity/online status (authz: own customer)

## Data model (Mermaid ER diagram)

```mermaid
erDiagram
    CUSTOMER ||--|{ CONTRACT_REQUEST : requests
    CUSTOMER ||--|{ CUSTOMER_TICKET : tickets
    CUSTOMER ||--|{ CUSTOMER_APPOINTMENT : appointments
    CUSTOMER ||--|{ CUSTOMER_WARRANTY_CLAIM : claims
    CUSTOMER ||--|{ CUSTOMER_DOCUMENT : documents
    CUSTOMER ||--|{ CUSTOMER_ACTIVITY_HISTORY : history
    CONTRACT ||--|{ CUSTOMER : customers

    CUSTOMER {
        uuid id PK
        varchar email UNIQUE
        varchar password_hash
        varchar name
        varchar phone E164 (+20)
        varchar account_state (enum: registered/contract_pending/contracted/suspended/deactivated)
        uuid contract_id FK
        timestamp verified_at
        timestamp created_at
        timestamp updated_at
    }

    CONTRACT_REQUEST {
        uuid id PK
        uuid customer_id FK
        varchar status (enum: pending/approved/rejected)
        timestamp requested_at
        timestamp approved_at
        uuid project_id FK
        text request_details
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER_TICKET {
        uuid id PK
        uuid customer_id FK
        varchar title
        text description
        varchar status (enum: new/assigned/in_progress/resolved/closed)
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER_APPOINTMENT {
        uuid id PK
        uuid customer_id FK
        datetime scheduled_date
        varchar status (enum: scheduled/in_progress/completed/cancelled/no_show)
        text notes
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER_WARRANTY_CLAIM {
        uuid id PK
        uuid customer_id FK
        varchar claim_number UNIQUE
        text description
        varchar status (enum: submitted/under_review/approved/rejected)
        date claim_date
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER_DOCUMENT {
        uuid id PK
        uuid customer_id FK
        varchar document_type
        varchar url
        timestamp uploaded_at
        timestamp created_at
    }

    CUSTOMER_ACTIVITY_HISTORY {
        uuid id PK
        uuid customer_id FK
        varchar action
        varchar target_type
        uuid target_id
        timestamp timestamp
    }
```

*Entities: customers (with account state machine); contract_requests (link to contract phase); customer_tickets; customer_appointments; customer_warranty_claims; customer_documents; customer_activity_history (audit trail).

## Web deliverables

- erp-web: customer management dashboard; contract request approval/rejection; customer account state management; customer ticket management; document access control; customer communication log; customer activity history view

## Mobile deliverables

- customer-mobile: all CUSTOMER_APP screens (Sign Up, Login, Explore Company, Contract Request, 13 sections); online-only status bar; idempotent writes; Arabic RTL; E.164 phone input; Arabic-Indic digit normalization; no internal costs/profit/internal notes; 3D viewer with fallback

## Security & authorization rules

- Customers see only their own contract/unit/ticket data — server-side ownership checks on every endpoint including specific-resource ownership
- Customers cannot choose tenantId/customerId; cannot link themselves to a contract/unit; cannot raise their own role
- Customer sees no internal costs, profit, or internal notes — enforced in backend, not just UI hiding
- Contract Request: idempotency keys prevent duplicates on retry; server confirmation before showing success
- 3D load failure must not block basic unit data (Room ID by stable ID, never name)
- expo-secure-store for tokens; no sensitive data in AsyncStorage
- National ID: never collected by default; if collected, field-level encrypted (AES-256-GCM), masked in UI/API, dedicated permission, audited, never logged, never in events/analytics
- No CORS: * with credentials; no disabled TLS verification; containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI

## Test plan

- Sign up tests: valid registration; duplicate email rejected; phone validation (+20); Arabic-Indic digit normalization
- Login tests: valid credentials; invalid credentials rejected; account lockout after failures; token rotation
- Contract request tests: submission; idempotency key prevents duplicates; server confirmation before success; approval/rejection workflow
- Account state tests: Registered→Contract Pending→Contracted→Suspended→Deactivated transitions; invalid transitions rejected
- Project Progress tests: approved stages only; progress % = approved stages ÷ total stages
- Costs & Payments tests: customer sees only own invoices; no internal costs/profit shown
- Documents tests: customer can access own documents only; no access to other customers' documents
- AuthZ negative tests: customer → other customer's ticket → 403; customer → unassigned unit → 403; customer → internal financial data → 403
- Idempotency tests: same idempotency key twice → single server-side effect; each shown to fail when idempotency removed

## Acceptance criteria

- All CUSTOMER_APP sections implemented per requirements
- Online-only enforcement: server confirmation before success; no offline edits/drafts/queues/cache
- Idempotency keys on all write operations
- Customer sees no internal costs, profit, or internal notes (backend-enforced)
- 3D load failure does not block basic unit data
- Arabic RTL layout; E.164 phone (+20); Arabic-Indic digit normalization
- pnpm format:check, lint, typecheck, build pass for customer-mobile
- Gate: all customer app tests pass in CI
- Contract Request idempotency: same idempotency key twice yields a single server-side effect (shown to fail when idempotency removed)

## Risks & open decisions

| #   | Risk                                                                         | Mitigation                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Customer sees only own contract/unit/ticket data: tenancy boundary violation | Server-side ownership checks on every endpoint; tenancy enforced at DB level; no client-chosen account_id/customer_id; UI hiding is not enough — permissions enforced in backend |
| 2   | Customers see no internal costs/profit/internal notes: UI leak risk          | Never expose internal costs/profit in UI; server-side checks on every endpoint; UI masking for non-visible fields; audit log per access attempt                                  |
| 3   | 3D load failure must not block basic unit data                               | Fallback UI without 3D; Room ID ↔ node mapping by stable Room ID never by name; 3D failure treated as non-blocking                                                               |
| 4   | Costs & Payments §4: ensure customer never sees internal costs/profit        | Server-side checks on every endpoint; UI uses logical CSS properties; never ml/pl for directional spacing; financial data masked by default                                      |
| 5   | Open question: contract request flow without national ID                     | Define per ADR-0017; default: do not collect national ID in registration; if required, AES-256-GCM encryption                                                                    |
| 6   | Open question: activity history persistence                                  | Define retention policy per ADR; tested; audit log never editable/deletable by users                                                                                             |

## Definition of done

- Customer mobile app typechecks/builds green (TS strict, no errors)
- All CUSTOMER_APP screens implemented and verified
- Online-only enforcement verified (no offline mode; server confirmation before success)
- Idempotency keys verified on all write operations
- Customer data isolation verified (no cross-customer access)
- No internal costs/profit/internal notes visible to customer (backend enforcement)
- Arabic RTL layout verified; E.164 phone validation; Arabic-Indic digit normalization
- Gate: all customer app tests pass in CI

## Step breakdown

12.1 Scaffold customer-mobile (Expo 58, expo-router, NativeWind)
12.2 Implement Sign Up + Login + Account States (§1–5)
12.3 Implement Explore Company + Contract Request (§2, Contract Request sections)
12.4 Implement non-contracted user rules
12.5 Implement Customer Activation flow
12.6 Implement §1 Home Dashboard + §2 My Property & 3D View
12.7 Implement §3 Project Progress (approved stages only)
12.8 Implement §4 Costs & Payments (no internal costs/profit)
12.9 Implement §5 Documents + §6 Customer Service + §7 Handover
12.10 Implement §8 Warranty & Maintenance + §9 Notifications Center
12.11 Implement §10 Appointments & Visits + §11 My Account
12.12 Implement §12 Contact Us & FAQ + §13 Activity History
12.13 Write customer app test suite (Vitest + E2E)
