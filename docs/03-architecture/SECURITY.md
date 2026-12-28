# Security Architecture

## Non-Negotiable Security Rules (§0.3)

- **Argon2id** for password hashing.
- **Asymmetric JWT** (EdDSA/RS256) with JWKS rotation.
- **National ID Protection**: AES-256-GCM field encryption, masked by default, dedicated permission required, audit logged, never in logs or analytics.
- **Zero Raw SQL**: Parameterised queries only via Drizzle ORM.
- **CORS & Headers**: Strict CSP, HSTS, frame-ancestors, SameSite httpOnly cookies for Web.

## Authorization Model

- **Server-Side Ownership Verification**: On every endpoint (e.g. `WHERE customer_id = :userId`).
- **RBAC Matrix**: Enforced in L3 via `packages/service-kit`.
- **No Self-Elevation**: Users cannot change their own roles or link themselves to contracts.

## Server-Side Ownership Verification — Expanded

- Every endpoint enforces ownership server-side: `WHERE customer_id = :userId` for customer resources, `WHERE engineer_id = :userId` for engineer resources, `WHERE tenant_id = :tenantId` for tenant-scoped resources.
- Hiding a section in the UI is not enough — permissions are enforced in the backend on every endpoint, including specific-resource ownership checks.
- Engineers see only assigned projects/units; workers only their tasks; customers only their own contract/unit/ticket data.
- Users cannot choose `tenantId`/`customerId`, link themselves to a contract/unit, or raise their own role.

## STRIDE Threat Summary per Product

| Threat class           | ERP web (L1 Next.js)                                               | Customer app (L1 Expo)                            | Engineer app (L1 Expo)                           | Services (L2–L4)                                                    |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------- |
| Spoofing               | Credential stuffing / session hijack via XSS                       | Device token theft from insecure storage          | Device token theft from insecure storage         | JWT forgery, credential replay                                      |
| Tampering              | UI-only field hiding bypassed; data tampering via forged API calls | Same: hidden sections are not security boundaries | Same: engineer cannot reassign tasks server-side | DTO/business-layer bypass; parameterised SQL only                   |
| Repudiation            | Missing correlation id / audit trail                               | Same                                              | Same                                             | Append-only audit trail; actions linked to user id + correlation id |
| Information disclosure | Internal cost/profit leaked to customer view                       | National ID unmasked in API responses             | Other engineer's task/unit data exposed          | Cross-tenant reads via missing ownership checks                     |
| Denial of service      | Unbounded pagination / query cost                                  | Same                                              | Same                                             | Missing rate limiting, no Redis backoff                             |
| Elevation of privilege | Role self-selection in frontend                                    | Same                                              | Same                                             | Allowing user-chosen tenantId/customerId/role                       |

## Token Lifetimes & Session / Device Model

- **Access tokens**: asymmetric JWT (EdDSA/RS256), short-lived, signed with keys from the key manager (KMS/Secret Manager per ADR-0021), JWKS rotated every 90 days.
- **Lifetimes (assumption, owner to confirm)**: access token 15 minutes; refresh token 30 days.
- **Refresh tokens**: rotation with reuse detection — reuse of a rotated refresh token revokes the whole token family; stored httpOnly + Secure + SameSite cookies on web, `expo-secure-store` on mobile.
- **CSPRNG tokens**: used for idempotency keys, password-reset tokens, email verification, invite tokens.
- **Identifiers**: UUIDv7 for all ids; no sequential or guessable ids.
- **Session/device model**: one device = one device_id; sessions tracked per (user, device) in `identity_db.SESSION` with `expires_at` and `revoked_at`; revocation on logout, password change, or suspicious activity.
- **Web**: httpOnly + Secure + SameSite cookies for auth; `expo-secure-store` for mobile (online-only apps; no offline token persistence beyond the secure store).
- **Constant-time comparisons** for all token/password checks.

## File Access (S3-compatible storage)

- All user-uploaded files (contracts, invoices, photos, PDFs) go to S3-compatible storage via the media service; services never read another service's storage.
- Direct public object URLs are forbidden; files are served through signed, short-lived URLs checked at the gateway/media service with server-side ownership checks.
- File metadata lives in `media_db.FILE` (storage_key, mime_type, size_bytes); soft-deleted files keep the object for audit until retention expires.
- No `eval`/`new Function`/unsafe dynamic require; no shelling out from services; no `dangerouslySetInnerHTML` without a vetted sanitizer; no `target="_blank"` without `rel="noopener noreferrer"`.

## Secrets Management

- JWT signing keys, encryption keys, DB credentials, S3 credentials, RabbitMQ credentials, and mail credentials come from environment variables injected at runtime (ADR-0021) — never in code, tests, docs, or Dockerfiles.
- National ID: collected only where a requirement needs it; field-level encrypted with **AES-256-GCM** (keys from the key manager per ADR-0021); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect.
- Only `.env.example` with placeholders is committed; production secrets live in GitHub Environments / secret manager.
- Dependency audit + secret scanning in CI; SBOM + image scanning on release.

## Rate Limiting

- Redis-backed rate limiting per (identity, endpoint) with sliding-window counters.
- Rate-limit headers on every response: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (RFC-style).
- Stricter limits on auth endpoints (login, password reset, invite) and idempotency-key reuse.
- 429 responses use RFC 9457 problem+json with the retry-after detail.

## PII Handling — Egypt PDPL Law 151/2020

- Personal data (name, phone E.164 `+20`, email, National ID, address) is collected only where a requirement requires it; purpose-limited and minimised.
- National ID is field-level encrypted (AES-256-GCM), masked by default, behind a dedicated permission, audited, never logged, never in events/analytics.
- Data subject rights: access, correction, and deletion flows exist per phase acceptance criteria (account deletion criterion in PHASE-01).
- **Verify with counsel**: PDPL Law 151/2020 applicability, retention periods, cross-border transfer rules, and breach-notification timelines must be confirmed with legal counsel before production launch.

## Security Target

- **OWASP ASVS Level 2** is the target for all services and both mobile/web frontends.
- Security headers on web and gateway: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors.
- No `CORS: *` with credentials; no disabled TLS verification; containers must not run as root; pinned image digests; no `latest` tags; no `curl | sh` in Dockerfiles/CI.

## Audit Requirements

- Append-only audit trail: every state-changing action records actor user id, correlation id, timestamp (UTC), target entity id, and before/after diff.
- Users cannot edit or delete history; finance/audit tables are append-only with DB-enforced triggers.
- AuthZ tests for every endpoint including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token).
- Audit logs are themselves append-only and linked to source documents (journal entries, invoices, tickets, stage submissions).

## PDPL Mapping and Retention

Applicability of PDPL Law 151/2020 and all retention periods: verify with counsel.

| Data type                    | Protection                                              | Retention                 | On account deletion                  |
| ---------------------------- | ------------------------------------------------------- | ------------------------- | ------------------------------------ |
| Personal data                | Purpose-limited and minimised                           | TBD (verify with counsel) | Erased or anonymised unless required |
| National ID                  | AES-256-GCM, masked, dedicated permission, never logged | TBD (verify with counsel) | Erased or anonymised unless required |
| Contracts                    | Ownership checks                                        | TBD (verify with counsel) | Retained where legally required      |
| Invoices / financial records | Append-only                                             | TBD (verify with counsel) | Retained where legally required      |
| Audit logs                   | Append-only                                             | TBD (verify with counsel) | Retained where legally required      |
| Application logs / traces    | No PII, tokens or national IDs                          | TBD (verify with counsel) | Not applicable                       |
| Backups                      | Restore tested in Phase 15                              | TBD (verify with counsel) | TBD (verify with counsel)            |
| Soft-deleted files (media)   | Permission-checked access                               | TBD (verify with counsel) | TBD (verify with counsel)            |

## Product Analytics (Customer App only)

- Google Analytics 4 through Firebase Analytics; not used in ERP web or the Engineer App.
- Collection is off until the user consents, and consent can be withdrawn.
- No PII: no name, phone, email, national ID, internal ids of customers or contracts, or free text.
- Typed event catalog in `packages/contracts`; a test rejects unknown events and parameters.
- Behind a feature flag.
- Firebase project and config files are owner-provided, never committed, injected at build time.
- Declared in the store privacy labels / data-safety answers.

## Open Decisions & Assumptions

- **90-day JWKS rotation**: assumed per ADR-0021; confirm rotation window and compromise-response procedure with infra/security owner.
- **Rate-limit thresholds** (requests per minute per endpoint): unspecified — recorded as open decisions in `GAPS_AND_OPEN_DECISIONS.md`.
- **Audit retention period**: unspecified — recorded as an open decision.
- **PDPL legal review**: flagged "verify with counsel" — not a technical decision; requires external legal input.
