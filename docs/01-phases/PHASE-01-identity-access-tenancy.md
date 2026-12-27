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
- RBAC: roles (super-admin, admin, manager, eng-manager, engineer, customer); assignment/ownership policies; role × permission matrix
- Correlation id on every request
- RFC 9457 problem+json errors
- National ID: field-level encrypted (AES-256-GCM, keys from key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics; default: do not collect
- MFA hook: user can enroll second factor; linking point for TOTP integration (not full TOTP implementation); fallback codes invalidated on use
- Arabic-Indic digits accepted on input and normalised
- E.164 phones (+20) validation and normalisation
- RTL: dir="rtl" driven by locale; logical CSS properties (ms-_/ps-_/start/end)

## Out of scope

- Social login (Phase 2+)
- Password reset via email (Phase 2+)
- OAuth2 / OpenID Connect (Phase 2+)

## Requirement references

- ERP_COMPANY.md: §1 (HR & Workforce — user roles, authentication)
- CUSTOMER_APP.md: §1 (Login & Account Security), §13 (Activity History)
- ENGINEER_APP.md: §1 (Login & Account Security), §21 (Profile & Settings)
- BOOTSTRAP_PROMPT.md: §0.3 (security rules — authN/authZ, JWT, passwords)

## Depends on

- P00 (Foundation): Mono-repo structure and shared packages established in PHASE-00 provide the foundation for identity/access setup.

## Layer impact (L1–L5)

- L1 UI: erp-web login/register pages; customer/app login; engineer/app login; locale selector (AR/EN); RTL layout; authN/authZ UI; correlation id display
- L2 API: authN middleware (JWT verification, Argon2id password check); authZ middleware (RBAC enforcement per endpoint); correlation id injection; problem+json error responses; idempotency-key middleware
- L3 business: authentication use cases (login, register, refresh token, revoke); authorization use cases (role checks, tenancy validation, ownership verification); token rotation + reuse detection; national ID field encryption/decryption
- L4 data: user repos (PostgreSQL: users, sessions, refresh_tokens, national_ids); role repos; tenancy validation; correlation id logging
- L5 db: users table (id: UUIDv7, name, email, phone (+20, normalised Arabic-Indic), national_id (encrypted), password_hash (Argon2id), role (enum), email_verified, phone_verified, created_at, updated_at); sessions table (id, user_id, token_version, revoked, created_at, updated_at, device_fingerprint); refresh_tokens table (id, user_id, token_hash, expires_at, revoked, created_at, updated_at); national_ids table (id, user_id, encrypted_value, key_manager_version, created_at, updated_at); roles table (id, name, permissions JSONB); tenancy table (id, tenant_id, name, created_at, updated_at) — tenants immutable, users assigned at onboarding

## Backend deliverables

- auth service: NestJS on Fastify, Drizzle ORM, Zod validation
  - POST /auth/register → register new user (body: { name, emailOrPhone, password }); authz: public (no auth required)
  - POST /auth/login → login with credentials (body: { emailOrPhone, password }); authz: public
  - POST /auth/refresh → refresh token rotation + reuse detection (body: { refreshToken }); authz: public
  - POST /auth/revoke → revoke all user sessions (body: { refreshToken }); authz: user
  - GET /auth/me → get current user profile (no body); authz: user (JWT required)
  - GET /auth/roles → list all roles with permissions (no body); authz: super-admin
  - PUT /auth/password → change password (body: { currentPassword, newPassword }); authz: user
  - GET /auth/national-id-status → check national ID collection status (no body); authz: user
  - PUT /auth/national-id → set/clear national ID consent (body: { consent: boolean }); authz: user
  - GET /auth/health/live → 200
  - GET /auth/health/ready → 200 (depends on Redis)
- Account deletion/consent flow: user-initiated delete flow with consent confirmation; data is fully removed per retention policy; audit log entry created

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> UserOnboarding
    UserOnboarding --> UserRegistered : register with email/phone
    UserRegistered --> UserLoggedIn : login with credentials
    UserLoggedIn --> TokenRefreshed : refresh token rotation
    TokenRefreshed --> SessionRevoked : logout or revoke
    SessionRevoked --> UserOnboarding : re-onboard after revoke

    note right of Users
      id: UUIDv7, name, email, phone (E.164 +20, Arabic-Indic normalised),
      national_id (AES-256-GCM encrypted), role (enum: super-admin/admin/manager/eng-manager/engineer/customer),
      email_verified, phone_verified, created_at, updated_at
    end note

    note right of Sessions
      id, user_id, token_version, revoked, created_at, updated_at, device_fingerprint
    end note

    note right of RefreshTokens
      id, user_id, token_hash, expires_at, revoked, created_at, updated_at
    end note

    note right of NationalIDs
      id, user_id, encrypted_value, key_manager_version, created_at, updated_at
    end note

    note right of Roles
      id, name, permissions (JSONB)
    end note
```

*Entities: users, sessions, refresh_tokens, national_ids (encrypted), roles, tenancy.

## Web deliverables

- erp-web:
  - Login page: email/phone + password; remember me (httpOnly cookie); locale selector (AR/EN); RTL layout
  - Register page: name, email/phone, password (argon2id); optional national ID (field-level encrypted); role selection (disabled, auto-assigned); terms
  - Dashboard (post-login): locale switcher; RTL-aware layout; correlation id displayed in footer; user profile view
  - Profile management: name/email/phone update; national ID mask/unmask with dedicated permission; role view (read-only); session activity view; logout (revokes all sessions)
  - Global navigation with logical CSS properties (ms-_/ps-_/start/end); never ml/pl for directional spacing
  - Arabic-Indic digits accepted on input and normalised to Western numerals

## Mobile deliverables

- customer-mobile:
  - Login screen: email/phone + password; remember me (expo-secure-store); locale selector; RTL layout
  - Register screen: name, email/phone, password; optional national ID; terms
  - Profile screen: name/email/phone update; national ID mask view; role read-only; session activity; logout
- engineer-mobile:
  - Login screen: email/phone + password; remember me; locale selector; RTL layout
  - Register screen: name, email/phone, password; optional national ID; terms
  - Profile screen: same as customer-mobile

## Security & authorization rules

- Argon2id for all password hashing; never store plain-text passwords
- Asymmetric JWT (EdDSA/RS256) with JWKS + rotation; no alg: none; no HS256 shared across services
- httpOnly + Secure + SameSite cookies for web; expo-secure-store for mobile
- CSPRNG tokens for session management; UUIDv7 ids
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from the key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.
- Users cannot choose tenantId/customerId, link themselves to a contract/unit, or raise their own role. Hiding a section in the UI is not enough — permissions are enforced in the backend.
- Correlation id on every request; problem+json RFC 9457 errors
- No CORS: * with credentials; no disabled TLS verification
- Containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI
- AuthZ tests for every endpoint including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token)

## Test plan

- AuthN tests: login with valid credentials → 200; invalid password → 401; locked account → 403; national ID encryption/decryption works
- AuthZ tests: engineer's unrelated project → 403; customer sees no internal costs/profit; wrong tenant → 403; expired/rotated token → 401; other customer's resource → 403; role × permission matrix enforcement — no permission escalation possible; admin cannot assign permissions they do not hold
- National ID encryption tests: encrypt → decrypt roundtrip; key rotation works; masking in UI/API; never logged
- Problem+json error tests: valid error response format; correlation id present; no internal leakage
- RTL/i18n tests: login page renders in AR/EN; logical CSS properties; Arabic-Indic digits normalised
- Phone validation tests: E.164 +20 format; Arabic-Indic digits accepted and normalised

## Acceptance criteria

- Register flow works without nationalId in the request body; user is created with auto-assigned role.
- Login → JWT issuance → token verification → refresh → revoke flow tested in CI.
- RBAC enforcement on all endpoints, including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token).
- National ID: default "do not collect"; encryption/decryption works; masking; audit logging.
- Gate: all authN/authZ tests pass in CI.
- Registration rejects duplicate email/phone; E.164 (+20) phone validation enforced; Arabic-Indic digits normalised on input.
- Correlation id present on every request; RFC 9457 problem+json errors contain no internal leakage.
- Users cannot choose tenantId/customerId; role auto-assigned, cannot be raised by the user.
- National ID never logged; never in events/analytics; dedicated permission required to view/mask.
- Web auth uses httpOnly + Secure + SameSite cookies; mobile uses expo-secure-store; no sensitive data in AsyncStorage.
- Containers run non-root; image digests pinned; no latest tags; no curl | sh in Dockerfiles/CI.
- UUIDv7 ids are generated and validated on user creation and authentication across all services.
- Per-tenant data isolation is verified: users can only access their own tenant's data; cross-tenant access returns 403.
- MFA hook enrollment works; fallback codes are invalidated on use (linking point for TOTP integration, not full TOTP implementation).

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

| #   | Risk                                                             | Mitigation                                                                                                                                           |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | National ID collection expands beyond explicit requirements      | Default: do not collect; collect only where explicit requirement needs it; field-level encryption from day 1; dedicated permission audited quarterly |
| 2   | JWT key rotation causes token invalidation across services       | JWKS with automatic rotation; reuse detection; short-lived access tokens; refresh-token rotation policy                                              |
| 3   | RBAC rules become too permissive over time                       | Enforce least-privilege from day 1; quarterly review of role permissions; authZ tests for every endpoint including negative cases                    |
| 4   | Open question: National ID — which endpoints truly need it       | Document per-endpoint necessity in ADRs; default: mask in UI/API; never log; never in events/analytics                                               |
| 5   | Open question: Cookie vs. token-based auth for different clients | Web: httpOnly+Secure+SameSite cookies; Mobile: expo-secure-store; consistent authN/authZ across both                                                 |
