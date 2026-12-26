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
