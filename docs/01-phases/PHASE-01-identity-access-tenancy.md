# PHASE-01: Identity Access Tenancy

## Status

PLANNED

## Goal

Establish the identity and access management system, authentication flows, authorization policies, and tenancy model for the Neo-Studio Platform. This phase covers user onboarding, authentication, RBAC, and per-tenant data isolation.

## In scope

- User registration and login flows (web + mobile)
- Asymmetric JWT (EdDSA/RS256) with JWKS + rotation
- Argon2id password hashing
- httpOnly + Secure + SameSite cookies for web; expo-secure-store for mobile
- UUIDv7 ids for all user identifiers
- Tenancy model: per-tenant data isolation; users cannot choose tenantId/customerId
- RBAC: roles (super-admin, admin, manager, eng-manager, engineer, customer); assignment/ownership policies
- Correlation id on every request
- RFC 9457 problem+json errors
- National ID: field-level encrypted (AES-256-GCM, keys from key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics; default: do not collect
- Arabic-Indic digits accepted on input and normalised
- E.164 phones (+20) validation and normalisation
- RTL: dir="rtl" driven by locale; logical CSS properties (ms-_/ps-_/start/end)
- Multi-factor authentication: user enrollment of second factor; TOTP/HOTP generation and verification; fallback codes invalidated on use

## Out of scope

- Social login (Phase 2+)
- Password reset via email (Phase 2+)

## Requirement references

- ERP_COMPANY.md: §2.5
- CUSTOMER_APP.md: §1.2
- ENGINEER_APP.md: §1.1

## Depends on

- P00

## Layer impact (L1–L5)

- L1 UI: none
- L2 API: imports business for authN/authZ middleware
- L3 business: pure TS; depends only on its own ports
- L4 data: implements business/ports (Drizzle repos, Redis, RabbitMQ)
- L5 DB: no imports above it

## Backend deliverables

- AuthN service: registration, login, JWT issuance, refresh, revoke flows
- AuthZ middleware: correlation id, RFC 9457 errors, RBAC enforcement
- National ID field-level encryption service
- Role assignment and ownership policy engine

## Data model

- users table with UUIDv7 primary key
- roles table with permission hierarchy
- tenant isolation configuration
- national_id encrypted fields

## Web deliverables

- Auth page: login, register, profile
- Correlation id propagation in web requests

## Mobile deliverables

- Auth flow: login, register, profile via expo-secure-store
- MFA enrollment and TOTP generation

## Security & authorization rules

- Customers see no internal costs, profit, or internal notes (per domain rules — UI hiding is not enough, permissions enforced in backend)
- Engineers see only assigned projects/units; workers only their tasks
- Users cannot choose tenantId/customerId; role auto-assigned, cannot be raised by the user
- Journal entries: append-only audit trail; users cannot edit or delete history
- Financial data isolation: per-project coding; cannot reparent budget across projects
- VAT: calculated per Egyptian rules; masked in UI for non-authorized viewers; reported in EGP
- No CORS: * with credentials; no disabled TLS verification
- Containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI

## Test plan

- AuthN tests: login with valid credentials → 200; invalid password → 401; locked account → 403; national ID encryption/decryption works
- AuthZ tests: engineer's unrelated project → 403; customer sees no internal costs/profit; wrong tenant → 403; expired/rotated token → 401; other customer's resource → 403
- National ID encryption tests: encrypt → decrypt roundtrip; key rotation works; masking in UI/API; never logged
- Problem+json error tests: valid error response format; correlation id present; no internal leakage
- RTL/i18n tests: login page renders in AR/EN; logical CSS properties; Arabic-Indic digits normalised
- Phone validation tests: E.164 +20 format; Arabic-Indic digits accepted and normalised

## Acceptance criteria

- Register flow works without nationalId in the request body; user is created with auto-assigned role.
- Login → JWT issuance → token verification → refresh → revoke flow tested in CI.
- RBAC enforcement on all endpoints, including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token).
- MFA hook: user can enroll second factor; TOTP/HOTP generation and verification works; fallback codes are invalidated on use.
- Account deletion: user-initiated delete flow with consent confirmation; data is fully removed per retention policy; audit log entry created.
- Role × permission matrix: every role-permission assignment is validated; no permission escalation possible; admin cannot assign permissions they do not hold.
- National ID: default "do not collect"; encryption/decryption works; masking; audit logging.
- Gate: all authN/authZ tests pass in CI.
- Registration rejects duplicate email/phone; E.164 (+20) phone validation enforced; Arabic-Indic digits normalised on input.
- Correlation id present on every request; RFC 9457 problem+json errors contain no internal leakage.
- Users cannot choose tenantId/customerId; role auto-assigned, cannot be raised by the user.
- National ID never logged; never in events/analytics; dedicated permission required to view/mask.
- Web auth uses httpOnly + Secure + SameSite cookies; mobile uses expo-secure-store; no sensitive data in AsyncStorage.
- Containers run non-root; image digests pinned; no latest tags; no curl | sh in Dockerfiles/CI.

## Risks & open decisions

| #   | Risk                                                             | Mitigation                                                                                                                                           |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | National ID collection expands beyond explicit requirements      | Default: do not collect; collect only where explicit requirement needs it; field-level encryption from day 1; dedicated permission audited quarterly |
| 2   | JWT key rotation causes token invalidation across services       | JWKS with automatic rotation; reuse detection; short-lived access tokens; refresh-token rotation policy                                              |
| 3   | RBAC rules become too permissive over time                       | Enforce least-privilege from day 1; quarterly review of role permissions; authZ tests for every endpoint including negative cases                    |
| 4   | Open question: National ID — which endpoints truly need it       | Document per-endpoint necessity in ADRs; default: mask in UI/API; never log; never in events/analytics                                               |
| 5   | Open question: Cookie vs. token-based auth for different clients | Web: httpOnly+Secure+SameSite cookies; Mobile: expo-secure-store; consistent authN/authZ across both                                                 |

## Definition of done

- AuthN flow: register → login → JWT issuance → token verification → refresh → revoke (tested in CI)
- AuthZ flow: RBAC enforcement on all endpoints (tested in CI, negative cases included)
- National ID: encryption/decryption works; masking; audit logging; default: do not collect
- JWT: EdDSA/RS256 with JWKS rotation; reuse detection
- pnpm format:check, lint, typecheck, build pass for auth-related packages
- Gate: all authN/authZ tests pass in CI
- Step breakdown completed and verified:
  1.1 Build authentication use cases (login, register, refresh, revoke)
  1.2 Implement RBAC with role-based access control
  1.3 Set up tenancy model (per-tenant data isolation)
  1.4 Implement national ID field-level encryption
  1.5 Build erp-web auth UI (login, register, profile)
  1.6 Build mobile auth UI (login, register, profile)
  1.7 Write authN/authZ test suite

## Step breakdown

1.1 Build authentication use cases (login, register, refresh, revoke)
1.2 Implement RBAC with role-based access control
1.3 Set up tenancy model (per-tenant data isolation)
1.4 Implement national ID field-level encryption
1.5 Build erp-web auth UI (login, register, profile)
1.6 Build mobile auth UI (login, register, profile)
1.7 Write authN/authZ test suite
