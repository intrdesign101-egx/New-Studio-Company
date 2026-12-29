# Next Action

## Step F — Status + CLAUDE.md (§8) ✅ COMPLETE

**Goal**: Update `docs/05-status/CURRENT_STATUS.md` changelog and verified table with verified state after Step E; run final gate checks; commit and push.

**What was done**:

1. ✅ Removed duplicated verified-table rows (old rows 23–39 repeated rows 7–22 verbatim) from CURRENT_STATUS.md.
2. ✅ Removed misleading "Step F/G/H complete" notes from lint/typecheck/build/test rows — Step F is the current step and not yet green on CI.
3. ✅ All gate checks pass locally: `pnpm format:check`, `pnpm lint` (oxlint@1.99.0), `pnpm -r typecheck` (TS 7.1.2), `pnpm build`, `pnpm traceability` (154/154), `pnpm doctor` (3 pre-existing warnings, exit 0), `pnpm docs` (check-docs.mjs), `pnpm layers` (0 violations).
4. ✅ Changelog entry added (2026-12-29) for Step F; all gate checks green on SHA `f390da9` (all 9 workflows success).
5. ✅ Committed as `f390da9` and pushed to `origin/main`.
6. ✅ CI green on `f390da9` then again on `2fcfecf` (docs-table fix commit): all 9 workflows success on exact SHA `2fcfecf` (run IDs 52445801467–52445801545).
7. ✅ Tree committed, pushed, green on HEAD — gate hook now permits writes to NEXT_ACTION.md.

**Gate**: CI docs green; all checks pass on exact SHA `2fcfecf`. ✅

---

## Step G — Shared Packages ✅ NEXT ACTION (single next step)

**Goal**: Build the shared packages under `packages/` per §2.3/§6: `config-typescript`, `config-eslint`, `contracts`, `service-kit`, `i18n`, `ui-web`, `ui-native`, `api-client`. Write unit tests for `contracts` (money, pagination, problem+json) and `service-kit` (config validation, request context, problem filter, idempotency). Wire `service-kit` (Nest bootstrap, zod-validated config, pino logger, request context, problem+json filter, health module, idempotency interceptor, outbox schema+publisher, authz policy lib stub) and `api-client` (OpenAPI-generated typed client) as the only gateway path for L1.

**Exact files/areas to touch** (by layer):

- L0 shared packages (no layer; infra for L1–L4):
  - `packages/config-typescript/` — tsconfig bases (strict, `noUncheckedIndexedAccess`, `noImplicitOverride`).
  - `packages/config-eslint/` — flat-config presets: base, node, nest, next, expo (+ security rules).
  - `packages/contracts/` — Zod schemas: ids (UUIDv7), money, pagination, problem+json (RFC 9457), shared enums. Unit tests for money rounding (banker's vs half-up per ADR-0013), pagination, problem+json.
  - `packages/service-kit/` — NestJS bootstrap, zod-validated config, pino structured logging with correlation id, request context, problem+json exception filter, health module, idempotency interceptor, outbox schema + publisher, authz policy library (stub from P1), graceful shutdown. Unit tests for config validation, request context, problem filter, idempotency.
  - `packages/i18n/` — ar/en resources + RTL helpers (web + native).
  - `packages/ui-web/` — Tailwind preset/tokens + primitives (`Button`, `Input`, `Select`, `Card`, `Table`, `Modal`, `Toast`, `EmptyState`, `ErrorState`, `Skeleton`...). Restyle point for web.
  - `packages/ui-native/` — NativeWind tokens + primitives. Restyle point for mobile.
  - `packages/api-client/` — OpenAPI-generated typed client, wired to every existing endpoint; the only gateway path for L1.

**Commands** (all run locally before push, then CI re-runs independently):

```
pnpm install --frozen-lockfile
pnpm format:check
pnpm -r lint          # per-workspace: oxlint for TS tiers, eslint JS tier only
pnpm -r typecheck     # TS 7.1.2 strict
pnpm -r test          # Vitest per workspace; contracts + service-kit unit tests
pnpm -r build         # all workspaces via Turborepo
pnpm layers           # dependency-cruiser: 0 violations
pnpm traceability     # 154/154 headings mapped
pnpm doctor           # exit 0
git add -A
git commit -m "feat(phase-00-step-g): shared packages contracts service-kit ui api-client"
git push origin main
gh run watch          # watch until green on exact SHA
```

**CI workflow expected green**: `ci.yml` (install, format:check, build, commitlint), `code-quality.yml` (type-aware lint via oxlint, typecheck), `tests.yml` (tests with 80% line/branch coverage — new packages must have tests or CI fails per §0.8), `monorepo-validation.yml` (layers, traceability), `security.yml`, `sast.yml`, `secret-scanning.yml`, `license-compliance.yml`, `docs-validation.yml` — all green on `main`.

**Acceptance criteria**:

- Every package under `packages/` has unit tests; CI `test` green on `./packages/*`.
- `pnpm -r lint`, `pnpm -r typecheck`, `pnpm -r build` all green.
- `pnpm layers` reports 0 violations (no cross-package relative imports — use package `exports` only; `business` never imports `data`/`api`/`db`).
- `pnpm traceability` still 100%.
- `api-client` is the only gateway path for L1 (verified by layers rule).
- No `any`, no `as unknown as`, no non-null `!`, no `@ts-ignore`, no blanket `eslint-disable`.
- No secrets in code/tests/docs/CI (only `.env.example` placeholders).

**What NOT to do**:

- Do not start Step H (services `gateway`/`identity` + `gen-service.mjs`) until Step G is green on CI on its exact SHA.
- Do not write the next step's files until this step is green.
- Do not weaken/delete/bypass any test or CI check to pass.
- Do not write versions from memory — verify via `npm view`/`gh api` and record source.
- Do not edit `tools/phase-gate.mjs` or `.claude/settings.json`.
- Do not write NEXT_ACTION.md through the shell — use the Write tool.

**After this → Step H**: Services (`gateway`, `identity`, layered folders) + `gen-service.mjs` + layer rules. Gate: CI builds both, integration tests against Postgres service container (`/health/live`, `/health/ready`), `layers` job green, generator test creates a throwaway service in CI that typechecks and builds.
