# Next Action

## Step H — Services & Gateway (single next step)

**Goal**: Build the first real services (`gateway`, `identity`) following the five-layer architecture (L1–L5), completing the deferred stubs owned by Step H (persistent idempotency store, DB outbox, security headers, CORS, rate limiting, framework-specific ESLint rules for Nest).

**What was done in previous steps (context only)**:

- Steps A–G complete on `main` (commit `c3ca9b6`, CI green on all 10 workflows). Shared packages `config-typescript`, `config-eslint`, `contracts`, `service-kit`, `i18n`, `ui-web`, `ui-native`, `api-client` are built and tested. `services/identity` exists as a skeleton (health endpoints + first migration tables). `gateway` skeleton exists (health only).

**Exact files/areas to touch**:

- **Generator**: `tools/gen-service.mjs` — scaffold `api/`, `business/`, `data/`, `db/` with Drizzle schema + Zod DTOs; add CI test that generates a throwaway service and typechecks/builds it.
- **Identity Service** (`services/identity`):
  - L5: Drizzle schema — `users`, `tenants`, `roles`, `permissions`, `outbox`, `audit_trail`, `idempotency_keys` (persistent, tenant+user+method+route scoped). Migrations via drizzle-kit.
  - L4: Drizzle repositories implementing `business/ports` (UserRepo, TenantRepo, RoleRepo, IdempotencyStore, OutboxRepo); outbox relay publisher.
  - L3: Use cases — Auth (login, refresh, logout, me), User Management, Tenant Provisioning, RBAC assignment policies. Pure TS domain core. AuthZ enforced here.
  - L2: Fastify controllers + Zod DTOs + Argon2id password hashing + EdDSA JWT signing + JWKS endpoint. RFC 9457 problem+json. Correlation id. AuthZ tests incl. negative cases.
- **Gateway Service** (`services/gateway`):
  - L2: Request proxying to identity, global rate limiting (Redis), correlation ID propagation, security headers (CSP, HSTS, etc.), CORS (no `*` with credentials), JWT verification via Identity JWKS.
- **Integration**:
  - `pnpm db:migrate` applies identity migrations to a real Postgres.
  - Integration tests against Postgres service container (`/health/live`, `/health/ready`, login/me/refresh happy + negative).
  - Persistent `IdempotencyStore` replaces the in-memory stub (deferred stub row "Completed in Step H").

**Commands**:

```
pnpm install --frozen-lockfile
pnpm gen:service identity   # only if regenerating; identity already scaffolded
pnpm -r lint
pnpm -r typecheck
pnpm -r test
pnpm -r build
pnpm layers
pnpm traceability
pnpm doctor
pnpm db:migrate
git add -A
git commit -m "feat(phase-00-step-h): identity gateway services and generator"
git push origin main
```

**Acceptance criteria**:

- `gen-service.mjs` creates a valid service that builds and passes the `layers` check (CI generator test).
- `identity` service has real auth endpoints (login, me, refresh) with negative AuthZ tests (other user's resource, wrong tenant, expired/rotated token).
- `gateway` proxies requests and propagates correlation IDs; applies security headers and rate limiting.
- Integration tests pass against a real Postgres container.
- Persistent idempotency store replaces the in-memory stub; outbox repository + relay exist.
- `pnpm layers` reports 0 violations; `pnpm traceability` 83/83.
- All deferred stubs tagged "Step H" in `CURRENT_STATUS.md` are either implemented or explicitly re-deferred with a reason.

**What NOT to do**:

- Do not start Step I (Infra / Docker build validation) until Step H is green on CI.
- Do not bypass `layers` or `traceability` checks.
- Do not weaken/delete/bypass tests or CI to pass.
- Do not collect or store National ID unless a requirement needs it (default: do not collect).
- Do not expose the internal scoped idempotency key in 409 responses (fix `idempotencyConflictProblem` / `idempotencyInProgressProblem` in `packages/service-kit/src/idempotency.ts`).

**After this → next step**: Step I — Infra (`compose.dev.yml`, Postgres init, Dockerfile, `stack:*`, `db:migrate`, k8s skeleton).
