# Neo-Studio Platform

Finishing / interior fit-out company in Egypt. Three products: an ERP web app for
the company's staff, a customer app, and an engineer app.

## Project structure

- `apps/` — (planned, Step G/H) ERP web, customer mobile, engineer mobile apps.
- `services/` — backend services following the five-layer architecture. Currently: `services/identity/` (skeleton, Step H).
- `packages/` — shared workspace packages: `contracts`, `service-kit`, `config-typescript`, `config-eslint`, `api-client`, `ui-web`, `ui-native`, `i18n`, `integration-tests`.
- `docs/` — documentation, phases, ADRs, and status.
- `infra/` — Docker, Kubernetes, and Cloudflare configuration.
- `tools/` — development and CI tools.

## Tech stack (pinned in `pnpm-workspace.yaml` catalog)

- Next.js 16 App Router (web), React 19, TypeScript 7.1.2 strict, pnpm 12.26, Turborepo 2.11, Node 24.24 LTS.
- NestJS on Fastify (services), Drizzle ORM, Zod, RabbitMQ + transactional outbox, Redis, S3-compatible storage.
- Expo 58 / React Native 0.89 / expo-router 58.1.2 / NativeWind 4.2.7.
- Tests: Vitest, Playwright (web e2e), Testcontainers (DB integration).

## Getting started

1. Install dependencies: `pnpm install --frozen-lockfile`
2. Start the stack: `pnpm stack:up`
3. Run tests: `pnpm test`
4. Check layers: `pnpm layers`

See `CLAUDE.md` for the session contract and protocol. See `docs/05-status/NEXT_ACTION.md` for the single next step.

## Status

Foundation (Step G) complete on branch `feat/step-g-fixes` — PR #13, CI green on SHA `6d61fae`. Step H (services `gateway`/`identity` + `gen-service.mjs`) is the next action. See `docs/05-status/CURRENT_STATUS.md`.
