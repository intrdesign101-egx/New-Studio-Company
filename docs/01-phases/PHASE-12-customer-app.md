# PHASE-12: Customer App

## Status

PLANNED

## Goal

Deliver `apps/customer-mobile`: sign up, login, exploring the company, contract request and all 13 customer sections, online-only.

**Ownership note (P01 vs P12):** Account deletion identity flow (erasure, consent, retention) is owned by PHASE-01; this phase delivers the in-app deletion request/verification UI and the public company content + FAQ endpoints (erp-web publishes, customer app consumes). Notifications/media are owned by PHASE-02.

## In scope

- Sign up with verification and acceptance of terms and privacy policy
- Login, password recovery, sessions and devices
- Explore company pages for users without a contract
- Contract request with reference number and status
- Non-contracted user behaviour and account states
- Home dashboard, property, units and 3D view
- Project progress from approved stages
- Costs, payments and documents
- Customer service tickets, handover, warranty and maintenance
- Notifications center, appointments, contact and FAQ
- My account, activity history and in-app account deletion
- GA4 funnel analytics only after consent
- Arabic and English, RTL, force update and crash reporting

## Out of scope

- Offline editing, drafts, queues or persisted offline cache
- Online payment gateway
- Editing the 3D model or any project data
- Internal costs, profit or internal notes

## Requirement references

- CUSTOMER_APP.md: أولًا: إنشاء حساب جديد – Sign Up
- CUSTOMER_APP.md: ثانيًا: تسجيل الدخول – Login
- CUSTOMER_APP.md: ثالثًا: استكشاف الشركة – Explore Company
- CUSTOMER_APP.md: رابعًا: طلب التعاقد مع الشركة – Contract Request
- CUSTOMER_APP.md: خامسًا: التعامل مع المستخدم غير المتعاقد
- CUSTOMER_APP.md: سادسًا: تحويل المستخدم إلى عميل متعاقد – Customer Activation
- CUSTOMER_APP.md: سابعًا: حالات الحساب – Account States
- CUSTOMER_APP.md: §1 (الرئيسية)
- CUSTOMER_APP.md: §2 (وحدتي والعرض ثلاثي الأبعاد)
- CUSTOMER_APP.md: §3 (مراحل التشطيب)
- CUSTOMER_APP.md: §4 (التكاليف والمدفوعات)
- CUSTOMER_APP.md: §5 (المستندات)
- CUSTOMER_APP.md: §6 (خدمة العملاء)
- CUSTOMER_APP.md: §7 (الاستلام)
- CUSTOMER_APP.md: §8 (الضمان والصيانة)
- CUSTOMER_APP.md: §9 (الإشعارات)
- CUSTOMER_APP.md: §10 (المواعيد والزيارات)
- CUSTOMER_APP.md: §11 (حساب العميل)
- CUSTOMER_APP.md: §12 (التواصل والأسئلة الشائعة)
- CUSTOMER_APP.md: §13 (سجل النشاط)
- BOOTSTRAP_PROMPT.md: §2.5 (Production-readiness requirements)

## Depends on

- PHASE-00: app shell, design tokens, app-config
- PHASE-01: customer accounts and consent
- PHASE-02: media and notifications
- PHASE-04: contract requests
- PHASE-05: contracts and activation
- PHASE-06: units, rooms and 3D mapping
- PHASE-07: approved progress and released content
- PHASE-09: customer financial view
- PHASE-10: tickets, handover, warranty, appointments

## Layer impact (L1–L5)

- L1 UI: Expo screens in `apps/customer-mobile`
- L2 API: customer read endpoints verified in each owning service
- L3 business: activity timeline rules in the owning read model
- L4 data: activity timeline projection fed by events
- L5 DB: timeline and FAQ tables

## Backend deliverables

- Public company content and FAQ endpoints
- Activity timeline projection from domain events, excluding internal events
- Account deletion request, verification and erasure with legally required records retained

## Data model

```mermaid
stateDiagram-v2
    [*] --> Registered
    Registered --> ContractPending: contract request under review
    ContractPending --> Contracted: activation
    Contracted --> Suspended: suspend
    Suspended --> Contracted: reactivate
    Contracted --> Deactivated: deactivate
    Suspended --> Deactivated: deactivate
```

## Web deliverables

- erp-web screens to publish company content and FAQ

## Mobile deliverables

- All public screens and the 13 sections with loading, empty, error and no-connection states
- 3D viewer with room selection by stable Room ID

## Security & authorization rules

- A customer reads only their own records, enforced by the server
- A file link alone never grants access
- No personal or internal identifiers in analytics events; collection off until consent
- Push notification text carries no sensitive financial or personal data
- Tokens stored only in expo-secure-store
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.

## Test plan

- Component tests for every section
- Authorization tests between two customers
- Test that unknown analytics events and parameters are rejected
- 3D load failure test
- Expo build check in CI

## Acceptance criteria

- [ ] Sign up verifies phone or email, records consent version and prevents duplicates
- [ ] Login, recovery and session revocation work
- [ ] A user without a contract can browse company content
- [ ] A contract request shows its reference and status
- [ ] The contract screen can be dismissed and is not forced again; each account state shows only its allowed sections
- [ ] A 3D load failure still shows basic unit data
- [ ] Progress counts approved stages only
- [ ] Due, paid and overdue amounts are distinct; only approved documents are listed and download as PDF
- [ ] Tickets, handover acceptance, warranty and maintenance show only the owner's records
- [ ] Notifications open their record; booking prevents conflicts; FAQ is searchable
- [ ] Activity history is ordered and excludes internal events; account deletion completes from the app
- [ ] No analytics event is sent before consent or after withdrawal
- [ ] Screens render in Arabic RTL and English; outdated versions are blocked

## Risks & open decisions

- 3D model format must be decided (glTF/GLB expected)
- Authorised representative feature is not yet approved
- SMS provider and legal texts are owner-provided

## Definition of done

- All acceptance criteria pass in CI with at least 80% coverage
- format:check, lint, typecheck, test, build, layers and traceability are green on the exact SHA

## Step breakdown

12.1 Sign up, login and consent.
CI: auth and consent tests.

12.2 Explore, contract request and account states.
CI: screen and state tests.

12.3 Home, property, 3D and progress.
CI: ownership and 3D failure tests.

12.4 Costs and documents.
CI: visibility and download authorization tests.

12.5 Service, handover, warranty and appointments.
CI: cross-customer tests.

12.6 Notifications, account, deletion and history.
CI: deletion workflow tests.

12.7 Analytics, localization and build.
CI: event catalog tests and Expo build check.
