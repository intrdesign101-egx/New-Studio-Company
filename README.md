# Neo-Studio Platform

Finishing / interior fit-out company in Egypt.

## Project Structure

- `apps/` - ERP web, customer mobile, and engineer mobile apps.
- `services/` - Backend services following a 5-layer architecture.
- `packages/` - Shared workspace packages.
- `docs/` - Documentation, phases, ADRs, and status.
- `infra/` - Docker, Kubernetes, and Cloudflare configuration.
- `tools/` - Development and CI tools.

## Tech Stack

- **Frontend**: Next.js (web), Expo/React Native (mobile).
- **Backend**: NestJS, Fastify, Drizzle ORM.
- **Database**: PostgreSQL, Redis, RabbitMQ.
- **Tools**: pnpm, Turborepo, TypeScript, Vitest, Playwright.

## Getting Started

1. Install dependencies: `pnpm install`
2. Start the stack: `pnpm stack:up`
3. Run tests: `pnpm test`
4. Check layers: `pnpm layers`

See `CLAUDE.md` for the session contract and protocol.
