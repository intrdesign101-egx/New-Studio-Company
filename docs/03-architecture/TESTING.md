# Testing Strategy

## Testing Pyramid

1. **Unit Tests**: Pure business logic (L3) and contracts. High coverage (>80%).
2. **Integration Tests**: Repositories (L4) against real DB containers (Testcontainers).
3. **E2E Tests**: Playwright for Web core flows; component tests for Mobile.
4. **Contract Tests**: Verify API drift between services and clients.

## Tools by Layer

- Unit: Vitest — Present (`packages/contracts`, `packages/service-kit`, `services/identity`); Jest only where Nest/Expo tooling requires it (planned).
- Integration: Testcontainers / CI service containers for Postgres, Redis, RabbitMQ — Planned (no integration tests present yet).
- E2E: Playwright (web) — Planned (`e2e.yml`, Step J); component tests (mobile) — Planned (assumption: tooling not yet defined).
- Contract: OpenAPI drift checks — Planned (`api-contract.yml`, Phase 1).
- Layer enforcement: `pnpm layers` (dependency-cruiser) — Present (`monorepo-validation.yml`).

## Coverage Gates

- 80% line and branch coverage enforced in `tests.yml` (`pnpm -r test`).
- Applies to every package/service/app from the step that introduces it.
- No skipped, `.only`, or flaky tests; a test passing only on retry is a failure.

## AuthZ Negative Tests

- Every endpoint has authZ tests including negative cases: other customer's resource, unassigned engineer, wrong tenant, expired/rotated token.
- Critical paths (auth, authZ, money, stage approval, data migrations) have negative tests shown to fail when their protection is removed.

## Contract Tests

- OpenAPI drift between services and generated `packages/api-client` (planned, `api-contract.yml`, Phase 1).
- Arabic normaliser parity test (contracts vs SQL function) (planned, Phase 1/4).

## E2E Scope

- Web: Playwright core flows (login, RTL, error state) in CI (planned `e2e.yml`, Step J).
- Mobile: component tests in CI; device/emulator profiles where feasible.

## Mobile Testing

- Component tests in CI (assumption: tooling to be defined with Expo).
- `expo-doctor` and `expo export` run in the mobile CI job (planned).

## §2.5 Required CI Tests

- Arabic PDF visual-regression tests (render to image, compare baselines) (planned, Phase 2).
- Arabic search normaliser parity (planned, Phase 1/4).
- Performance budgets: Lighthouse CI, `size-limit`, bundle size, k6 (planned, P0/P14).
- Product analytics (Customer App only): GA4 typed event catalog test rejects unknown events/parameters (planned, Phase 12).

## Local-then-CI Model and Residual Risk (§0.4)

- Claude runs all checks locally before push: prettier --check, eslint, tsc --noEmit, unit tests, integration tests, next build, expo-doctor, expo export, migrations, and (when available) docker compose stacks and Playwright e2e.
- If something cannot run locally (e.g. no Docker daemon), mark it `NOT VERIFIED LOCALLY` and rely on CI; never claim "verified" without evidence.
- CI is the independent final gate; results are recorded in CURRENT_STATUS.md (Verified/Not verified tables with run URL, commit SHA, result, date).
- Residual risk: local vs CI environment drift. Mitigations: strict TypeScript, exhaustive tests in CI, integration tests against real service containers, Playwright e2e in CI, contract tests, staging smoke tests before production deploy, manual-approval production environment, automatic rollback on failed health checks.

## Prohibited

- No skipped tests, `.only`, or retries to pass. No weakening/deleting/bypassing tests or CI checks.
