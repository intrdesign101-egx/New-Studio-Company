# PHASE-00: Foundation

## Status

In progress

## Goal

Establish the mono-repo structure, shared packages, infrastructure baseline, and foundational architecture documents for the Neo-Studio Platform. This phase sets up the technical foundation upon which all other phases build.

**Ownership note (P00 vs P15):** P00 provides the infra baseline (Docker Compose, Kustomize manifests, Cloudflare DNS scaffolding). Production deployment, K8s rollout, DNS cutover and release operations are owned by PHASE-15. No production secrets in repo.

## In scope

- Mono-repo setup with pnpm workspaces (12+ packages under packages/)
- Shared packages: contracts, service-kit, config-typescript, config-eslint, api-client, ui-web, ui-native, i18n
- Infrastructure: Docker + Kustomize, Kubernetes manifests, Cloudflare DNS
- PostgreSQL, Redis, RabbitMQ, S3-compatible storage (MinIO) configuration
- CLAUDE.md project instructions and session protocol
- Five-layer architecture (ADR-0017) with dependency-cruiser enforcement
- OpenAPI/Zod contracts in packages/contracts
- CI/CD pipeline foundation (GitHub Actions workflows)
- BOOTSTRAP_PROMPT.md master build prompt
- Gateway + identity service skeletons (health endpoints only)
- Design-token system for web and mobile (the owner's restyle point)

**Ownership note (P00 vs P01):** P00 provides only configuration, wiring and skeletons for identity/auth primitives (JWKS config placeholders, Argon2id dependency wiring, reserved routes, gateway skeleton). All operational identity behavior — account creation, login/logout/sessions, password hashing in use, JWT signing/validation in production, refresh-token rotation, RBAC, tenancy, national-ID encryption, audit log, and gateway JWKS verification — is owned by P01. No requirement is removed; P00's role is to make those primitives installable and wired.

- Crash reporting: unhandled promise rejections and JS errors are reported to the error service with stack traces
- App config / force-update: feature-flag-infused config reload works without restart; force-update endpoint returns 200 when triggered
- Seed data: database seeds run cleanly; seed scripts are idempotent and versioned
- Feature flags: toggle flags can be set via API; flag changes propagate to running services within 5s
- Performance budgets: LCP < 2.5s, CLS < 0.1, INP < 200ms are monitored and reported; budgets fail CI when exceeded; TBT < 150ms per §2.5 item 11

## Out of scope

- Application-specific business logic (apps and services)
- Mobile app feature implementation
- Customer-facing functionality
- Production deployment and scaling
- Domain-specific ADRs beyond foundational decisions

## Requirement references

- BOOTSTRAP_PROMPT.md: §0 (ROLE, OWNER DIRECTIVES, NON-NEGOTIABLE RULES)

## Depends on

None — this is the foundational phase; all other phases depend on it.

## Layer impact (L1–L5)

- L1 UI: Foundational UI shell structure; package exports; i18n routing setup
- L2 API: Gateway service foundation; correlation id middleware; authN/authZ middleware skeleton (operational JWT verification owned by P01)
- L3 business: Domain model foundations; port definitions; use case skeleton
- L4 data: Drizzle ORM setup; repository pattern foundation; Redis/RabbitMQ adapters
- L5 db: Schema migrations foundation; roles and permissions setup; database-per-service pattern

## Backend deliverables

- pnpm workspace configuration with all 12+ shared packages
- Dependency-cruiser configuration for five-layer enforcement
- Docker Compose local development stack (Postgres, Redis, RabbitMQ, Mailpit, MinIO)
- Kustomize overlays for Kubernetes deployment
- GitHub Actions CI/CD pipeline scaffolding
- OpenAPI 3.1 specification skeleton in packages/contracts
- Drizzle ORM configuration and migration tooling
- JWKS and EdDSA/RS256 asymmetric JWT setup (skeleton only: crypto library wiring, signing-key config placeholders, reserved JWKS route; operational signing/validation belongs to P01)
- Argon2id password hashing configuration (skeleton only: dependency wiring and config placeholders; operational hashing belongs to P01)

## Data model (Mermaid stateDiagram-v2)

```mermaid
stateDiagram-v2
    [*] --> ProjectSetup
    ProjectSetup --> RepoStructure : pnpm install --frozen-lockfile
    RepoStructure --> CIWorkflow : GitHub Actions configured
    CIWorkflow --> DockerStack : docker-compose up -d
    DockerStack --> InfraDeploy : Kustomize apply

    note right of ProjectSetup
      pnpm-workspace.yaml, package.json per package,
      tools/, scripts/, .github/workflows/
    end note

    note right of RepoStructure
      LAYERS.md, SERVICES.md, DOMAIN_RULES.md,
      SECURITY.md, API_STANDARDS.md, EVENTS.md,
      TESTING.md, REPO_STRUCTURE.md, NFR.md
    end note

    note right of CIWorkflow
      monorepo-validation, ci, tests, docs-validation,
      license-compliance, security, sast, code-quality,
      secret-scanning workflows
    end note

    note right of DockerStack
      compose.dev, service.Dockerfile, Postgres init,
      MinIO, Mailpit configuration
    end note
```

*Entities: workspace root config, shared packages (contracts, service-kit, config-typescript, config-eslint, api-client, ui-web, ui-native, i18n), infrastructure (Docker, K8s, Cloudflare), CI pipelines, architectural ADRs (21 foundational decisions).

## Web deliverables

- erp-web: Shell proving end-to-end wiring — home calls gateway `/health` through `packages/api-client`, renders the result localized (Arabic default, RTL), and shows a clear error state when the gateway is down; package health checks; CI status display

## Mobile deliverables

- customer-mobile: Shell proving end-to-end wiring — home calls gateway `/health` through `packages/api-client`, renders localized (Arabic default, RTL), blocking "no connection" state when offline (online-only, no persisted offline cache)
- engineer-mobile: Shell proving end-to-end wiring — home calls gateway `/health` through `packages/api-client`, renders localized (Arabic default, RTL), blocking "no connection" state when offline (online-only, no persisted offline cache)

## Security & authorization rules

- Argon2id for all password hashing; no plain-text passwords
- Asymmetric JWT (EdDSA/RS256) with JWKS + rotation; no alg: none; no HS256 shared across services
- httpOnly + Secure + SameSite cookies for web; expo-secure-store for mobile
- CSPRNG tokens for session management; UUIDv7 ids
- National ID: collected only where a requirement needs it; field-level encrypted (AES-256-GCM, keys from key manager); masked in UI/API by default; dedicated permission; audited; never logged; never in events/analytics. Default: do not collect
- Security headers on web and gateway: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors
- No CORS: * with credentials; no disabled TLS verification
- Containers must not run as root; pin image digests; no latest tags; no curl | sh in Dockerfiles/CI
- Engineer sees no prices/financial data; customer sees only own contract/unit/ticket data; server enforces ownership on every endpoint, including specific-resource ownership

## Test plan

- Workspace structure verification: pnpm install success; layer enforcement (dependency-cruiser)
- Docker Compose stack up/down/tests: all services start; health checks pass
- CI pipeline runs: monorepo-validation; ci; tests (minimal); docs-validation
- OpenAPI contract validation: pnpm typecheck on contracts package
- JWT token generation/validation: skeleton wiring only (config + reserved route); operational Argon2id password hash and EdDSA signature verification belong to P01

## Acceptance criteria

- [ ] Mono-repo structure complete with all 12+ shared packages
- [ ] Dependency-cruiser enforces five-layer rules (business never imports data/api/db)
- [ ] Docker Compose stack up: all 5 services (Postgres, Redis, RabbitMQ, Mailpit, MinIO) health checks pass
- [ ] CI pipeline: all 9 workflows pass on fresh clone
- [ ] OpenAPI contracts validated; typecheck passes with strict TypeScript 7.1.2
- [ ] JWKS configured; asymmetric JWT signing/validation works (skeleton wiring only; operational signing/validation owned by P01)
- [ ] Argon2id password hashing operational (skeleton configuration only; operational hashing owned by P01)
- [ ] CLAUDE.md session protocol documented and operational (BOOTSTRAP_PROMPT.md §0)
- [ ] BOOTSTRAP_PROMPT.md master build prompt version-checked (§0, §10 gate files)
- [ ] Design-token system implemented for web and mobile (the owner's restyle point)
- [ ] Gateway + identity service skeletons return health endpoints (200 on /health/live, /health/ready)
- [ ] Crash reporting: unhandled promise rejections and JS errors are reported to the error service with stack traces
- [ ] App config / force-update: feature-flag-infused config reload works without restart; force-update endpoint returns 200 when triggered
- [ ] Seed data: database seeds run cleanly; seed scripts are idempotent and versioned
- [ ] Feature flags: toggle flags can be set via API; flag changes propagate to running services within 5s
- [ ] Performance budgets: LCP < 2.5s, CLS < 0.1, INP < 200ms are monitored and reported; budgets fail CI when exceeded; TBT < 150ms per §2.5 item 11

## Risks & open decisions

| #   | Risk                                                      | Mitigation                                                                                                   |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Mono-repo structure complexity as more packages are added | Enforce five-layer rules early via dependency-cruiser; document package boundaries in ADRs                   |
| 2   | Docker Compose stack conflicts between services           | Use dedicated Docker networks; pin image versions; no `latest` tags                                          |
| 3   | CI pipeline growth slowing feedback loops                 | Time-box spikes; parallelize jobs; use caching strategically                                                 |
| 4   | Foundational ADRs become outdated as stack evolves        | Schedule ADR review per phase gate; treat ADRs as living documents                                           |
| 5   | Open question: National ID collection scope               | Default: do not collect; collect only where explicit requirement needs it; field-level encryption from day 1 |
| 6   | Open question: Initial CI job naming convention           | Document convention in BOOTSTRAP_PROMPT.md §0.10; enforce via CI config                                      |

## Definition of done

- Mono-repo structure verified (all packages installable via pnpm install --frozen-lockfile)
- Five-layer architecture enforced (pnpm layers passes)
- Docker Compose stack: up + health checks green
- CI: all 9 workflows pass on main branch
- CLAUDE.md session protocol documented and operational
- BOOTSTRAP_PROMPT.md master build prompt version-checked
- Step breakdown completed and verified:
  0.1 Build mono-repo structure with pnpm workspaces
  0.2 Configure shared packages (contracts, service-kit, config-typescript, config-eslint, api-client, ui-web, ui-native, i18n)
  0.3 Set up infrastructure (Docker Compose, Kustomize, Cloudflare)
  0.4 Establish CI/CD pipeline (GitHub Actions, 9 workflows)
  0.5 Write foundational ADRs (ADR-0001 through ADR-0021)
  0.6 Document CLAUDE.md and BOOTSTRAP_PROMPT.md session protocol
  0.7 Run pnpm format:check, lint, typecheck, build across workspace
  0.8 Run pnpm doctor and pnpm traceability

## Step breakdown

0.1 Build mono-repo structure with pnpm workspaces  
CI: pnpm install --frozen-lockfile; pnpm format:check; pnpm lint; pnpm typecheck

0.2 Configure shared packages (contracts, service-kit, config-typescript, config-eslint, api-client, ui-web, ui-native, i18n)  
CI: pnpm build --filter=@neo-studio/contracts --filter=@neo-studio/service-kit --filter=@neo-studio/config-typescript --filter=@neo-studio/config-eslint --filter=@neo-studio/api-client --filter=@neo-studio/ui-web --filter=@neo-studio/ui-native --filter=@neo-studio/i18n

0.3 Set up infrastructure (Docker Compose, Kustomize, Cloudflare)  
CI: docker compose -f infra/docker/compose.dev.yml up -d; pnpm stack:logs; health checks for Postgres, Redis, RabbitMQ, Mailpit, MinIO

0.4 Establish CI/CD pipeline (GitHub Actions, 9 workflows)  
CI: GitHub Actions workflows (monorepo-validation.yml, ci.yml, tests.yml, docs-validation.yml, license-compliance.yml, security.yml, sast.yml, code-quality.yml, secret-scanning.yml) pass on push

0.5 Write foundational ADRs (ADR-0001 through ADR-0021)  
CI: pnpm traceability validates ADR references; pnpm format:check on docs/04-adr/

0.6 Document CLAUDE.md and BOOTSTRAP_PROMPT.md session protocol  
CI: pnpm doctor validates gate files; pnpm format:check

0.7 Run pnpm format:check, lint, typecheck, build across workspace  
CI: pnpm format:check; pnpm lint; pnpm typecheck; pnpm build

0.8 Run pnpm doctor and pnpm traceability  
CI: pnpm doctor; pnpm traceability
