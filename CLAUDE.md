# Neo-Studio Platform

Finishing / interior fit-out company in Egypt. Three products: an ERP web app for
the company's staff, a customer app, and an engineer app.

This file is the session contract. Read it, then work only on `docs/05-status/NEXT_ACTION.md`.

## Project

- 3 apps: `apps/erp-web` (Next.js), `apps/customer-mobile` + `apps/engineer-mobile` (Expo). Online-only: no offline edits, drafts, queues or persisted offline cache.
- ~11 services under `services/<name>/` with `api/`, `business/`, `data/`, `db/` layout. One database per service.
- Shared packages under `packages/`: `contracts`, `service-kit`, `config-typescript`, `config-eslint`, `api-client`, `ui-web`, `ui-native`, `i18n`.
- PostgreSQL, Redis, RabbitMQ, S3-compatible storage. Containers: Docker + Kustomize.

## Stack (pinned in `pnpm-workspace.yaml` catalog; never invent versions)

- Next.js 16 App Router (web), React 19, TypeScript 7.1.2 strict, pnpm 12.26, Turborepo 2.11, Node 24.24 LTS.
- NestJS on Fastify for services, Drizzle ORM + drizzle-kit, Zod validation, RabbitMQ + transactional outbox, Redis cache/rate limit, S3-compatible storage, Mailpit in dev.
- Expo 58 / React Native 0.88.2 / expo-router 58.1.2 / NativeWind 4.2.7, EAS Build + EAS Submit.
- Tests: Vitest, Playwright for web e2e, Testcontainers/CI service containers for DB integration.

## The five layers and import rules (ADR-0017, enforced by `pnpm layers` -> dependency-cruiser)

- L1 UI: `apps/*` and `packages/ui-*`. No business rules. Talks to the gateway only via `packages/api-client`.
- L2 API: `services/*/src/api`. DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware. No business logic.
- L3 business: `services/*/src/business`. Use cases + domain model. Pure TS: no framework/IO/ORM imports. Depends only on its own `ports/`. RBAC + assignment/ownership policies.
- L4 data: `services/*/src/data`. Drizzle repositories, Redis, RabbitMQ, adapters. Implements `business/ports`. Parameterised SQL only.
- L5 DB: `services/*/db`. Migrations, schema, roles. No business decisions.
- Hard rules: `business` never imports `data`, `api` or `db`; `domain` imports nothing but itself and its ports; `api` may import `business`; `data` implements `business/ports`; `db` imports nothing above it; L1 only talks to the gateway; a service never reads another service's DB.

## Repo map

- `docs/00-requirements/` — the three Word originals (read-only) and their Markdown conversions.
- `docs/01-phases/` — phase definitions and acceptance criteria (PHASE-00 … PHASE-15).
- `docs/02-roadmap/ROADMAP.md`, `docs/03-architecture/` — architecture, layers, services, data, security, API standards, events, domain rules, frontend, DevOps, testing, repo structure, NFR.
- `docs/04-adr/` — 22 architecture decision records.
- `docs/05-status/` — `CURRENT_STATUS.md` (progress + verified/not-verified tables + changelog) and `NEXT_ACTION.md` (the single next step). The gate hook blocks writes to `NEXT_ACTION.md` until the tree is committed, pushed and green.
- `api/http/` — REST Client files for every existing endpoint.
- `infra/docker/` (compose.dev, Postgres init, service.Dockerfile), `infra/k8s` (Kustomize), `infra/cloudflare`.
- `tools/` — `phase-gate.mjs`, `gen-service.mjs`, `check-traceability.mjs`, `check-layers.mjs`, `db-migrate.mjs`, `doctor.mjs`, `wait-for-stack.mjs`, `check-env.mjs`.

## Commands (all CI-executed unless marked otherwise)

- `pnpm install --frozen-lockfile` — CI and local.
- `pnpm format:check` — Prettier over the repo.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` — per workspace package via Turborepo.
- `pnpm layers` — dependency-cruiser against the five-layer rules.
- `pnpm traceability` — every requirement heading mapped to a phase in `TRACEABILITY.md`.
- `pnpm stack:up` / `stack:down` / `stack:logs` — local Docker Compose stack (Postgres, Redis, RabbitMQ, Mailpit, MinIO).
- `pnpm db:migrate` — apply migrations with the service role.
- `pnpm gen:service <name>` — scaffold a service with `api/`, `business/`, `data/`, `db/`.
- `pnpm run doctor` (plain `pnpm doctor` is a pnpm built-in) — verify toolchain and gate files.

## Session protocol

1. Read `BOOTSTRAP_PROMPT.md` §0 and §7, then `docs/05-status/CURRENT_STATUS.md` and `NEXT_ACTION.md`.
2. Work only on the single next action in `NEXT_ACTION.md`. Do not write next-step files while the current step is not green.
3. Implement, write tests, run every check (`format:check`, `lint`, `typecheck`, `test`, `build`, `layers`, `traceability` where in scope) and the relevant integration tests. Then a fresh-context review agent that did not write the code reviews the diff against §0.3, §2.1 and the acceptance criteria. Fix all findings and rerun.
4. Commit (Conventional Commits; one commit per coherent step plus its status commit), push, watch CI until green. Not green = not done.
5. Update `CURRENT_STATUS.md` (change log + verified table) and only then, if green on the exact SHA, update `NEXT_ACTION.md` — the gate hook enforces this.

## Execution policy

- The owner runs nothing locally. Claude Code runs all verification itself before every push. CI is the final gate.
- If something cannot run locally (e.g. Docker daemon unavailable), mark it `NOT VERIFIED LOCALLY` and rely on CI. Never claim verified unless a CI run or machine check actually passed.

## Coding standards

- Strict TypeScript; no `any`, no `as unknown as`, no non-null `!` to dodge types, no `@ts-ignore`, no blanket `eslint-disable`.
- Zod at every boundary; parameterised queries only; never string-concatenate SQL.
- RFC 9457 problem+json errors; no internal leakage to clients; correlation id on every request.
- Money: EGP pounds as decimal strings ("135.00"), 2 decimals, `numeric(19,4)` in DB, `decimal.js` exact arithmetic, half-up rounding (ADR-0013 owner-approved override; no minor units/piastres, no JS numbers). Rounding rules defined once in `packages/contracts` and tested.
- UTC storage, Africa/Cairo display, E.164 phones (`+20`), Arabic-Indic digits accepted on input and normalised.
- RTL: `dir="rtl"` driven by locale, logical CSS properties (`ms-*`, `ps-*`, `start`/`end`), never `ml/pl` for directional spacing. Design tokens only (`cn`/`cva`).
- No relative imports across workspace packages — use package `exports`.
- No secrets in code/tests/docs/Dockerfiles/CI. Only `.env.example` with placeholders. Production secrets in GitHub Environments / secret manager.

## Non-negotiable domain rules (ADR-0005, ADR-0013; enforced in L3 and L5 where possible)

- Stage shown to a customer complete only after Engineering Manager approval. Progress % = approved stages only. Completion notifications only after approval. Approved stages immutable except formal reopen.
- Engineers see only assigned projects/units; workers only their tasks; customers only their own contract/unit/ticket data. Server-side ownership checks on every endpoint, including specific-resource ownership.
- Users cannot choose `tenantId`/`customerId`, link themselves to a contract/unit, or raise their own role. Hiding a section in the UI is not enough — permissions are enforced in the backend.
- Purchase Request/Order is not an accounting expense; expense is recognised on invoice/accrual.
- No inventory/warehouse module: project-based purchasing only.
- Finance double-entry; journal entries linked to source documents; append-only audit trail; users cannot edit or delete history.
- Engineer and Customer Apps are online-only. Never show success before server confirmation. Idempotency keys prevent duplicates on retry.
- Customer sees no internal costs, profit or internal notes. 3D load failure must not block basic unit data. Rooms link to 3D nodes by stable Room ID, never by name.

## Security rules (§0.3)

- Argon2id for passwords; asymmetric JWT (EdDSA/RS256) with JWKS + rotation; no `alg: none`; no HS256 shared across services; short-lived access tokens with refresh-token rotation and reuse detection; CSPRNG tokens; UUIDv7 ids.
- httpOnly + Secure + SameSite cookies for web; `expo-secure-store` for mobile.
- Constant-time comparisons; dependency audit + secret scanning in CI; SBOM + image scanning on release.
- Security headers on web and gateway: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors.
- National ID: collected only where a requirement needs it, field-level encrypted (AES-256-GCM, keys from the key manager), masked in UI/API by default, dedicated permission, audited, never logged, never in events/analytics. Default: do not collect.
- No `eval`/`new Function`/unsafe dynamic require; no shelling out from services; no `dangerouslySetInnerHTML` without a vetted sanitizer; no `target="_blank"` without `rel="noopener noreferrer"`.
- No `CORS: *` with credentials; no disabled TLS verification; containers must not run as root; pin image digests; no `latest` tags; no `curl | sh` in Dockerfiles/CI.
- AuthZ tests for every endpoint including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token).

## Testing rules

- Every endpoint has authz tests, including negative cases.
- From the step that introduces a package/service/app, CI fails if there are no tests or <80% line/branch coverage.
- Critical paths (auth, authZ, money, stage approval, data migrations) have negative tests, each shown to fail when its protection is removed.
- A test that passes only on retry is a failure. No skipped/`.only`/relaxed CI to pass.

## Definition of done (the §0.8 hard gate)

Implement → write tests → run all checks/tests → fresh-context review by an agent that did not write the code → fix findings → rerun → commit → push → CI `success` on that exact SHA → update `CURRENT_STATUS.md` and `NEXT_ACTION.md` → commit → push → CI `success` again → next step. Not green = not done. Do not write the next step's files until the current step is green.

## Pointers

- Requirements: `docs/00-requirements/ERP_COMPANY.md`, `CUSTOMER_APP.md`, `ENGINEER_APP.md`.
- Phases: `docs/01-phases/` (PHASE-00 … PHASE-15).
- Architecture: `docs/03-architecture/ARCHITECTURE.md`, `LAYERS.md`, `SERVICES.md`, `DOMAIN_RULES.md`, `SECURITY.md`, `API_STANDARDS.md`, `EVENTS.md`, `FRONTEND.md`, `DEVOPS.md`, `TESTING.md`, `REPO_STRUCTURE.md`, `DATA.md`, `NFR.md`.
- ADRs: `docs/04-adr/ADR-0001.md` … `ADR-0022.md`.
- Open decisions: `docs/01-phases/GAPS_AND_OPEN_DECISIONS.md`.

## Never

- Never weaken/delete/bypass a test or CI check to pass. No `--force`, `--legacy-peer-deps`, `@ts-ignore`, `eslint-disable`, `.only`, skipped tests, loosened CI.
- Never edit `tools/phase-gate.mjs` or `.claude/settings.json` after installing, and never write `NEXT_ACTION.md` through the shell.
- Never write a version from memory — verify with `npm view`/`gh api` and record the source.
