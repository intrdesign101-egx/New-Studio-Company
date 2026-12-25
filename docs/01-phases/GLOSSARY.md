# Glossary

This file contains all domain-specific terms referenced across the three applications and their requirements.

## Authentication & Authorization

| Term           | Definition                                                                         | Reference       |
| -------------- | ---------------------------------------------------------------------------------- | --------------- |
| Argon2id       | Memory-hard password hashing function; used for password storage per §0.9          | §0.9, CLAUDE.md |
| EdDDA/RS256    | Asymmetric JWT signing algorithms; EdDSA for fast signing, RS256 for compatibility | §0.9, CLAUDE.md |
| JWKS           | JSON Web Key Set; public keys endpoint for JWT verification                        | §0.9, CLAUDE.md |
| UUIDv7         | UUID version 7; time-sorted unique identifiers used across the system              | CLAUDE.md       |
| problem+json   | RFC 9457 standard format for error responses                                       | CLAUDE.md       |
| correlation id | Unique identifier propagated across all requests for tracing                       | CLAUDE.md       |

## Number Formats

| Term                | Definition                                                                        | Reference           |
| ------------------- | --------------------------------------------------------------------------------- | ------------------- |
| E.164 phones        | International phone format: +20 followed by national number                       | CLAUDE.md           |
| Arabic-Indic digits | Eastern Arabic numerals (٠١٢٣٤٥٦٧٨٩); accepted on input and normalized            | CLAUDE.md           |
| numeric(19,4)       | Database precision for money amounts; integer minor units or decimal              | ADR-0013, CLAUDE.md |
| Banker's rounding   | Rounding mode that rounds to nearest even number; used for financial calculations | CLAUDE.md           |

## Localization & Display

| Term                 | Definition                                                                            | Reference |
| -------------------- | ------------------------------------------------------------------------------------- | --------- |
| Africa/Cairo display | Timezone display; UTC stored, Africa/Cairo displayed                                  | CLAUDE.md |
| RTL                  | Right-to-left layout driven by locale; logical CSS properties (ms-_, ps-_, start/end) | CLAUDE.md |
| dir="rtl"            | HTML attribute for RTL layout driven by locale                                        | CLAUDE.md |

## Money & Finance

| Term                       | Definition                                                        | Reference |
| -------------------------- | ----------------------------------------------------------------- | --------- |
| Money: integer minor units | Amounts stored as smallest currency unit (e.g., piasters for EGP) | CLAUDE.md |
| Money: numeric(19,4)       | Alternative money representation with 4 decimal places            | CLAUDE.md |
| Banker's rounding          | Rounding rule defined once in packages/contracts and tested       | CLAUDE.md |

## Security

| Term                     | Definition                                                                                         | Reference                    |
| ------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------- |
| AES-256-GCM              | Advanced Encryption Standard in Galois/Counter Mode; used for field-level encryption (national ID) | §0.9, CLAUDE.md              |
| Key manager              | Service that provides encryption keys for AES-256-GCM                                              | §0.9                         |
| CSPRNG                   | Cryptographically secure pseudo-random number generator; used for tokens                           | §0.9                         |
| gitleaks                 | Secret scanning tool in CI pipeline                                                                | §0.9, security.yml           |
| Semgrep CE               | Static analysis engine, free for private repos, replaces CodeQL                                    | §0.9, ADR-0022, security.yml |
| Trivy fs                 | Filesystem vulnerability scanner; detects High/Critical findings                                   | §0.9, security.yml           |
| pnpm audit               | Dependency vulnerability audit; any advisory fails the run                                         | §0.9, security.yml           |
| minimumReleaseAge: 10080 | pnpm config: minimum age 10080 minutes (7 days) for new dependencies                               | pnpm-workspace.yaml          |
| minimumReleaseAgeExclude | pnpm config: list of locked deps younger than 7 days                                               | pnpm-workspace.yaml          |
| allowBuilds              | pnpm config: allow-list for dependency install scripts with reasons                                | pnpm-workspace.yaml          |

## Architecture

| Term        | Definition                                                                                            | Reference           |
| ----------- | ----------------------------------------------------------------------------------------------------- | ------------------- |
| Five layers | L1 UI → L2 API → L3 business → L4 data → L5 DB; enforced by dependency-cruiser                        | CLAUDE.md, ADR-0017 |
| L1 UI       | apps/* and packages/ui-*; talks to gateway via api-client only                                        | CLAUDE.md           |
| L2 API      | services/*/src/api; DTO mapping, Zod validation, problem+json, correlation id, authN/authZ middleware | CLAUDE.md           |
| L3 business | services/*/src/business; use cases + domain model; pure TS, no framework/IO/ORM                       | CLAUDE.md           |
| L4 data     | services/*/src/data; Drizzle repositories, Redis, RabbitMQ, adapters; implements business/ports       | CLAUDE.md           |
| L5 DB       | services/*/db; migrations, schema, roles; no business decisions                                       | CLAUDE.md           |
| RBAC        | Role-Based Access Control; server-side ownership checks on every endpoint                             | CLAUDE.md           |
| Outbox      | Transactional outbox pattern for RabbitMQ; ensures reliable event publishing                          | CLAUDE.md           |

## Frontend

| Term                                          | Definition                                                    | Reference |
| --------------------------------------------- | ------------------------------------------------------------- | --------- |
| Next.js 16 App Router                         | React 19, TypeScript 7.1.2 strict, pnpm 12.26, Turborepo 2.11 | CLAUDE.md |
| Expo 58 / React Native 0.89                   | Mobile framework; expo-router 58.1.2, NativeWind 4.2.7        | CLAUDE.md |
| Idempotency keys                              | Prevent duplicates on retry; critical for online-only apps    | CLAUDE.md |
| No relative imports across workspace packages | Use package exports instead                                   | CLAUDE.md |

## Domain Rules

| Term                                                    | Definition                                                                         | Reference           |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------- |
| Stage approval                                          | Stage shown to customer complete only after Engineering Manager approval           | ADR-0005, CLAUDE.md |
| Server-side ownership checks                            | Permissions enforced in backend; hiding UI section is not enough                   | CLAUDE.md           |
| Purchase Request ≠ accounting expense                   | Expense recognized on invoice/accrual, not on PO creation                          | CLAUDE.md           |
| No inventory/warehouse module                           | Project-based purchasing only                                                      | CLAUDE.md           |
| Finance double-entry                                    | Journal entries linked to source documents; append-only audit trail                | CLAUDE.md           |
| Engineer/Customer apps are online-only                  | Never show success before server confirmation; idempotency keys prevent duplicates | CLAUDE.md           |
| Customer sees no internal costs/profit/internal notes   | UI must filter what customer can see                                               | CLAUDE.md           |
| 3D load failure must not block basic unit data          | Fallback required when 3D fails                                                    | CLAUDE.md           |
| Rooms link to 3D nodes by stable Room ID, never by name | Stable identifiers for 3D mapping                                                  | CLAUDE.md           |

## Services & Packages

| Term                            | Definition                                                  | Reference |
| ------------------------------- | ----------------------------------------------------------- | --------- |
| NestJS on Fastify               | Backend framework for services; Fastify for performance     | CLAUDE.md |
| Drizzle ORM                     | Type-safe SQL ORM; PostgreSQL dialect                       | CLAUDE.md |
| RabbitMQ + transactional outbox | Message broker for inter-service communication              | CLAUDE.md |
| S3-compatible storage           | Object storage; MinIO in development                        | CLAUDE.md |
| Mailpit                         | Development email capture tool                              | CLAUDE.md |
| contracts                       | Shared package: contract definitions and DTOs               | CLAUDE.md |
| service-kit                     | Shared package: NestJS utilities and helpers                | CLAUDE.md |
| config-typescript               | Shared package: TypeScript configuration                    | CLAUDE.md |
| config-eslint                   | Shared package: ESLint configuration                        | CLAUDE.md |
| api-client                      | Shared package: TypeScript client for gateway communication | CLAUDE.md |
| ui-web                          | Shared package: Web UI components                           | CLAUDE.md |
| ui-native                       | Shared package: Native (Expo) UI components                 | CLAUDE.md |
| i18n                            | Internationalization package                                | CLAUDE.md |

## Testing

| Term                               | Definition                                                                                                     | Reference       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------- |
| Vitest                             | Unit test runner used in the project                                                                           | CLAUDE.md       |
| Playwright                         | End-to-end test framework for web                                                                              | CLAUDE.md       |
| Testcontainers                     | DB integration tests with real containers                                                                      | CLAUDE.md       |
| 80% line/branch coverage minimum   | CI fails if below threshold per step introduction                                                              | CLAUDE.md       |
| AuthZ tests for every endpoint     | Including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token) | §0.9, CLAUDE.md |
| Critical paths have negative tests | Auth, authZ, money, stage approval, data migrations                                                            | CLAUDE.md       |
| No skipped/.only/relaxed CI        | Tests must pass genuinely                                                                                      | CLAUDE.md       |
