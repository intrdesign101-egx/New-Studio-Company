# Next Action

## Step G — Shared Packages ✅ COMPLETE

**Goal**: Build the shared packages under `packages/` per §2.3/§6: `config-typescript`, `config-eslint`, `contracts`, `service-kit`, `i18n`, `ui-web`, `ui-native`, `api-client`.

**What was done**:

1. ✅ Created and wired shared packages: `config-typescript`, `config-eslint`, `contracts`, `service-kit`, `i18n`, `ui-web`, `ui-native`, `api-client`.
2. ✅ Implemented `contracts` unit tests (money rounding per ADR-0013, cursor pagination, problem+json).
3. ✅ Implemented `service-kit` core: NestJS bootstrap, zod-validated config, pino logger, correlation id, problem+json exception filter, health module, idempotency interceptor, outbox schema.
4. ✅ Fixed `ProblemExceptionFilter` to preserve canonical codes/titles for 404 (`NOT_FOUND`) and 409 (`CONFLICT`, `IDEMPOTENCY_IN_PROGRESS`, `IDEMPOTENCY_CONFLICT`).
5. ✅ Added real HTTP integration test in `bootstrap.test.ts` asserting 404 problem+json response with `code: "NOT_FOUND"`.
6. ✅ Scoped idempotency keys by `tenantId`, `userId`, `method`, and `route` to prevent cross-resource collisions.
7. ✅ Resolved gitleaks CI failures by adding `[extend] useDefault = true` and allowlisting the historical test fixture commit.
8. ✅ All gate checks green on SHA `6d61fae` (all 9 workflows success: PR #13), and docs update green on SHA `13070b3`.

**Gate**: CI green on exact SHA `13070b3` (PR #13). ✅

---

## Step H — Services & Gateway ✅ NEXT ACTION (single next step)

**Goal**: Build the first services (`gateway`, `identity`) following the five-layer architecture (L1–L5) and the service generator `gen-service.mjs`.

**Exact files/areas to touch**:

- **Generator**: `tools/gen-service.mjs` (scaffold `api/`, `business/`, `data/`, `db/` with Drizzle schema and Zod DTOs).
- **Identity Service** (`services/identity`):
  - L5: Drizzle schema (`users`, `tenants`, `roles`, `permissions`, `outbox`, `audit_trail`).
  - L4: Repositories (Drizzle) + Outbox relay.
  - L3: Use cases (Auth, User Management, Tenant Provisioning) + RBAC assignment policies.
  - L2: REST API (Fastify) + Argon2id password hashing + JWT EdDSA signing + JWKS.
- **Gateway Service** (`services/gateway`):
  - L2: Request proxying, global rate limiting (Redis), correlation ID propagation.
  - Auth: JWT verification via Identity JWKS.
- **Integration**:
  - `pnpm db:migrate` — apply Identity migrations.
  - Integration tests against Postgres service container.

**Commands**:

```
pnpm install --frozen-lockfile
pnpm gen:service identity
pnpm -r lint
pnpm -r typecheck
pnpm -r test
pnpm -r build
pnpm layers
pnpm traceability
pnpm doctor
git add -A
git commit -m "feat(phase-00-step-h): identity gateway services and generator"
git push origin main
```

**Acceptance criteria**:

- `gen-service.mjs` creates a valid service that builds and passes `layers` check.
- `identity` service has real auth endpoints (login, me, refresh) with negative AuthZ tests.
- `gateway` proxies requests and propagates correlation IDs.
- Integration tests pass against a real Postgres container.
- `pnpm layers` reports 0 violations.

**What NOT to do**:

- Do not start Step I (ERP Web App) until Step H is green on CI.
- Do not bypass `layers` or `traceability` checks.
- Do not merge PR #13 yet (Step G completion is being committed to the same branch).
