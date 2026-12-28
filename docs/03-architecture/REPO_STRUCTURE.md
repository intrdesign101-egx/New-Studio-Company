# Repository Structure

Full tree per §6 of the master build prompt, with the purpose of every folder. Layout:

```
.
├─ CLAUDE.md              # session contract + project instructions (Claude Code only auto-loads from root)
├─ README.md              # repo index + how to navigate
├─ package.json           # root workspace scripts (dev, build, lint, typecheck, test, format, format:check, layers, stack:*, db:migrate, gen:service, doctor)
├─ pnpm-workspace.yaml    # workspace catalog + pinned shared versions (React, TypeScript, Zod, …)
├─ turbo.json             # Turborepo pipeline: dependsOn, outputs, inputs, env, globalEnv, remote-cache-ready, persistent dev tasks
├─ .npmrc                 # node-linker=hoisted if required by Expo/Metro
├─ .nvmrc                 # Node 24.24 LTS pin (Active LTS; verify on nodejs.org before changing)
├─ .editorconfig  .gitignore  .gitattributes  .prettierrc.json  .prettierignore  cspell.json
├─ eslint.config.mjs      # flat config shared via packages/config-eslint (base, node, nest, next, expo + security rules)
├─ commitlint.config.mjs  # Conventional Commits enforcement
├─ .lintstagedrc.json     # lint-staged hooks
├─ .dependency-cruiser.json  # five-layer import rules (severity error; pnpm layers) — open decision: BOOTSTRAP_PROMPT §6 names `.dependency-cruiser.cjs` but disk has `.json`
├─ .husky/                # husky + commitlint + lint-staged
├─ .claude/settings.json  # gate hook (blocks writes to NEXT_ACTION.md until tree is committed, pushed, green) — committed, never edited after install
├─ .vscode/               # extensions.json, settings.json (format on save, ESLint flat config, TS SDK, Tailwind cn/cva, files.eol \n, cSpell ar+en), launch.json, tasks.json
├─ .github/
│  ├─ workflows/
│  │  ├─ ci.yml           # frozen-lockfile install + format:check + lint + typecheck + test + build + layers + docs + mobile job; SHA-pinned actions
│  │  ├─ security.yml     # CodeQL, gitleaks, Trivy, pnpm audit
│  │  ├─ release.yml      # SBOM + image scanning on release
│  │  ├─ deploy-staging.yml
│  │  ├─ deploy-production.yml  # manual-approval GitHub Environment, rollback on failed health checks
│  │  └─ outdated.yml     # weekly scheduled outdated report
│  ├─ dependabot.yml      # npm, docker, github-actions
│  ├─ CODEOWNERS
│  ├─ pull_request_template.md
│  └─ ISSUE_TEMPLATE/
├─ apps/
│  ├─ erp-web/            # Next.js 16 App Router + Tailwind, React 19, RTL-aware (dir="rtl" driven by locale), i18n ar/en, TanStack Query cache, talks only to gateway via packages/api-client
│  ├─ customer-mobile/    # Expo 58 + React Native 0.89 + expo-router 58.1.2 + NativeWind 4.2.7, i18n + RTL, online-only (no offline edits/drafts/queues/persisted cache)
│  └─ engineer-mobile/    # same stack as customer-mobile, online-only, idempotent writes, resumable photo upload with retry
├─ services/              # ~11 bounded-context services, each: src/{api,business,data} + db/ (one PostgreSQL database + role per service; no cross-DB reads)
│  ├─ gateway/            # NestJS+Fastify: /health, readiness; JWT verify (JWKS), routing, rate limiting from P1
│  ├─ identity/           # NestJS+Fastify + Drizzle: /health/live, /health/ready (DB check), first migration (outbox + idempotency tables), accounts, JWT signing + JWKS rotation
│  ├─ org/                # HR & organization: employees, departments, managers, skills, project assignments, leave/attendance (flagged)
│  ├─ sales/              # CRM & contracts: leads, customers, quotes + versions, contracts + change log, Customer Activation
│  ├─ projects/           # Core operations: projects, properties, units, rooms (stable Room ID), stage templates, stages, tasks, change orders, 3D node mapping, site reports
│  ├─ procurement/        # Purchasing: purchase requests, supplier quotes, approvals by financial limits, expense linking project/room/stage (no inventory module)
│  ├─ finance/            # Accounting: chart of accounts, GL, double-entry journal, AR/AP, invoices, collections, payments, project cost, ETA e-invoice adapter interface
│  ├─ support/            # Customer service: tickets + SLA + escalation, handover, warranty, maintenance, appointments with conflict prevention
│  ├─ notifications/      # Messaging: push (FCM/APNs via Expo), email, SMS adapters, delivery log, retries, preferences
│  ├─ media/              # Files & rendering: S3-compatible uploads (keeping originals), signed URLs, per-resource authz, PDF rendering (Arabic shaping/bidi, embedded fonts)
│  └─ reporting/          # Analytics: read models fed by events, ERP dashboard blocks 1–8, executive dashboard, exports by permission
│  └─ <each service>/     # src/api/ (L2), src/business/ (L3: services + domain + ports), src/data/ (L4), db/ (L5: Drizzle schema + SQL migrations)
├─ packages/              # shared libraries, exported via package `exports` (no relative cross-package imports)
│  ├─ config-typescript/  # tsconfig bases: strict, noUncheckedIndexedAccess, noImplicitOverride
│  ├─ config-eslint/      # flat-config presets: base, node, nest, next, expo (+ security rules)
│  ├─ contracts/          # Zod: ids (UUIDv7), money (integer minor units / numeric(19,4)), pagination, problem+json, shared enums; Arabic search normaliser; typed event catalog; money utilities + rounding rules
│  ├─ service-kit/        # Nest bootstrap, zod-validated config, pino logger, request context, problem+json filter, health module, idempotency interceptor, outbox schema+publisher, authz policy library (from P1), graceful shutdown
│  ├─ i18n/               # ar/en resources + RTL helpers (web + native)
│  ├─ ui-web/             # Tailwind preset/tokens + primitives (restyle point for web); design tokens only, cn/cva
│  ├─ ui-native/          # NativeWind tokens + primitives (restyle point for mobile); design tokens only, cn/cva
│  └─ api-client/         # OpenAPI-generated typed client, wired to every existing endpoint (L1 talks to gateway only through this)
├─ infra/
│  ├─ docker/
│  │  ├─ compose.dev.yml  # postgres, redis, rabbitmq(+management), minio, mailpit — healthchecks, named volumes, init script creating one DB + role per service
│  │  ├─ postgres/init/   # Postgres init scripts (one DB + role per service)
│  │  └─ service.Dockerfile   # multi-stage, turbo prune --docker, pinned base tag + digest, non-root, HEALTHCHECK, .dockerignore
│  ├─ k8s/                # Kustomize base + overlays/{staging,production} (from P15; skeleton earlier)
│  └─ cloudflare/         # documented edge config (WAF/rate-limit rules, DNS records) as code or docs
├─ tools/                 # Node .mjs: gen-service.mjs, check-env.mjs, wait-for-stack.mjs, check-traceability.mjs, convert-requirements.mjs, phase-gate.mjs, check-layers.mjs, db-migrate.mjs, doctor.mjs, seed-synthetic.mjs, check-docs.mjs
└─ docs/
   ├─ README.md                                   # docs index + reading order
   ├─ 00-requirements/
   │   ├─ erp_company.docx  Customer_Application.docx  engineer_application.docx   # Word originals — never edit
   │   ├─ ERP_COMPANY.md  CUSTOMER_APP.md  ENGINEER_APP.md                        # Markdown conversions (§0.5); .docx stays the source of truth
   │   ├─ GAPS_AND_OPEN_DECISIONS.md      # open decisions log (each: impact, default assumed, owner to decide, blocking phase)
   │   ├─ TRACEABILITY.md                 # every numbered section/heading of the 3 requirement files → phase (100% mapped)
   │   └─ GLOSSARY.md                     # AR/EN domain glossary (Unit, Room, Stage, Quote, ChangeOrder, …)
   ├─ 01-phases/
   │   ├─ PHASE-00-foundation.md
   │   ├─ PHASE-01-identity-access-tenancy.md
   │   ├─ PHASE-02-platform-services.md
   │   ├─ PHASE-03-hr-organization.md
   │   ├─ PHASE-04-crm-sales.md
   │   ├─ PHASE-05-quotations-contracts.md
   │   ├─ PHASE-06-projects-properties-units.md
   │   ├─ PHASE-07-engineering-quality.md
   │   ├─ PHASE-08-procurement-suppliers.md
   │   ├─ PHASE-09-finance-accounting.md
   │   ├─ PHASE-10-support-warranty-maintenance-appointments.md
   │   ├─ PHASE-11-engineer-app.md
   │   ├─ PHASE-12-customer-app.md
   │   ├─ PHASE-13-executive-dashboard-reporting.md
   │   ├─ PHASE-14-hardening-observability-security.md
   │   └─ PHASE-15-release-operations.md
   ├─ 02-roadmap/
   │   └─ ROADMAP.md
   ├─ 03-architecture/
   │   ├─ ARCHITECTURE.md   # principles, C4 context + container diagrams, request flow, sync vs async rules, failure handling, ADR summary
   │   ├─ LAYERS.md         # §2.1 in full: 5 layers, import rules, worked request, cross-cutting concern placement, enforcement config
   │   ├─ SERVICES.md       # service catalog: responsibility, owned data, public API groups, events published/consumed, phase introduced, merge/split notes
   │   ├─ DATA.md           # ids, timestamps (UTC, timestamptz), money, soft-delete vs append-only policy, audit columns, naming, indexing rules, migration policy (expand/contract), ERD per service
   │   ├─ SECURITY.md       # STRIDE per product, token lifetimes, session/device model, authorization model, file access, secrets, rate limiting, PII handling (Egypt PDPL — verify with counsel), OWASP ASVS L2, audit
   │   ├─ API_STANDARDS.md  # URL conventions /v1/..., errors catalog, pagination, filtering, idempotency, optimistic concurrency, rate-limit headers, OpenAPI → generated packages/api-client
   │   ├─ EVENTS.md         # exchange/queue topology, envelope, naming, versioning, outbox, DLQ/retry, initial event catalog
   │   ├─ DOMAIN_RULES.md   # cross-cutting invariants + state machines (stage, purchase request, ticket, appointment, quote/contract, account states, handover) as Mermaid
   │   ├─ FRONTEND.md       # web + mobile architecture, design tokens + restyle contract, RTL rules, component strategy, auth handling, error/loading states, accessibility, mobile specifics
   │   ├─ DEVOPS.md         # environments, pipelines, Docker strategy, migrations in deploy, secrets, backups/RPO/RTO, version table, hosting options (open decision)
   │   ├─ TESTING.md        # pyramid, tools, coverage gates, contract tests, e2e scope, mobile testing, local-then-CI model + residual risk
   │   ├─ REPO_STRUCTURE.md # this file: §6 tree + purpose of every folder
   │   └─ NFR.md            # availability, latency budgets, scale assumptions (each marked assumption), data retention
   ├─ 04-adr/
   │   ├─ README.md  TEMPLATE.md  ADR-0001 … ADR-0022   # each: Context, Decision, Alternatives, Consequences; status Accepted or Proposed
   │   └─ ...
   ├─ 05-status/
   │   ├─ CURRENT_STATUS.md   # progress + verified/not-verified tables + changelog
   │   └─ NEXT_ACTION.md      # the single next step (gate hook blocks writes until tree is committed, pushed, green)
   └─ api/http/               # REST Client (.http) files, one per service, for every existing endpoint
```

## Folder Purpose (top-level)

| Folder      | Purpose                                                                                                                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.claude/`  | Claude Code session settings + gate hook; committed, never edited after install                                                                                                                       |
| `.github/`  | CI/CD workflows, Dependabot, CODEOWNERS, PR/issue templates                                                                                                                                           |
| `.vscode/`  | Editor config shared with the team (Prettier format-on-save, ESLint flat config, TS SDK, Tailwind `cn/cva`, cSpell ar+en)                                                                             |
| `apps/`     | L1 UI products: erp-web (Next.js), customer-mobile + engineer-mobile (Expo). No business rules; talk only to the gateway via `packages/api-client`.                                                   |
| `services/` | L2–L5 bounded-context services; each service owns one PostgreSQL database + role; `src/api/`, `src/business/`, `src/data/`, `db/`. A service never reads another service's DB.                        |
| `packages/` | Shared libraries consumed via package `exports` (no relative cross-package imports): configs, contracts (Zod), service-kit, i18n, ui-web, ui-native, api-client.                                      |
| `infra/`    | Infrastructure: Docker Compose dev stack, service Dockerfile, Postgres init, Kustomize k8s base + overlays, Cloudflare edge config.                                                                   |
| `tools/`    | Repo tooling: service generator, env check, stack wait, traceability check, requirement conversion, phase gate, layer check, DB migrate, doctor, synthetic seed, docs check.                          |
| `docs/`     | All documentation: requirements (read-only Word originals + Markdown conversions), phases, roadmap, architecture (13 docs), ADRs (22), status (CURRENT_STATUS.md, NEXT_ACTION.md), REST Client files. |

## Cross-Folder Import Rules (machine-enforced)

- L1 (`apps/*`, `packages/ui-*`) never imports `services/*/src/` (`l1-may-not-import-services-src`, `ui-packages-may-not-import-services-src`).
- L1 talks to the gateway only via `packages/api-client`.
- No relative imports across workspace packages — use package `exports`.
- `business` never imports `data`, `api` or `db`; `domain` imports nothing but itself and its ports; `api` may import `business`; `data` implements `business/ports`; `db` imports nothing above it.
- A service never reads another service's DB; cross-service state flows through RabbitMQ events (outbox + idempotent consumers).
