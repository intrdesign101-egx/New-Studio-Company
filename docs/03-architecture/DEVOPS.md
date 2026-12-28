# DevOps & Infrastructure

## Environments

| Environment  | Purpose      | Deploy Trigger      |
| ------------ | ------------ | ------------------- |
| `local`      | Development  | Manual              |
| `ci`         | Quality Gate | Every Push / PR     |
| `staging`    | UAT / Pilot  | Auto on `main` push |
| `production` | Production   | Manual Approval     |

## CI/CD Workflows (§0.10)

| Workflow                      | Content                                                                                       | Status in repo                 |
| ----------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------ |
| `ci.yml`                      | install, format check, build, commitlint                                                      | Present                        |
| `code-quality.yml`            | type-aware lint, typecheck                                                                    | Present                        |
| `tests.yml`                   | tests with 80% line and branch coverage                                                       | Present                        |
| `monorepo-validation.yml`     | layers, traceability                                                                          | Present                        |
| `secret-scanning.yml`         | gitleaks                                                                                      | Present                        |
| `sast.yml`                    | Semgrep CE                                                                                    | Present                        |
| `security.yml`                | Trivy fs, pnpm audit                                                                          | Present                        |
| `license-compliance.yml`      | dependency license allowlist                                                                  | Present                        |
| `.github/dependabot.yml`      | npm + github-actions, weekly, 7-day cooldown, ignores major updates for Expo/RN/React/Node 25 | Present                        |
| `docs-validation.yml`         | required docs, no empty sections, Mermaid parses                                              | Present                        |
| `db-migration-validation.yml` | migrations on a real Postgres                                                                 | Not present (planned Step I)   |
| `docker-validation.yml`       | image build and health check                                                                  | Not present (planned Step I)   |
| `e2e.yml`                     | Playwright                                                                                    | Not present (planned Step J)   |
| `release.yml`                 | versioning, changelog, tagged release, SBOM                                                   | Not present (planned Step K)   |
| `api-contract.yml`            | OpenAPI drift and breaking changes                                                            | Not present (planned Phase 1)  |
| `deploy-staging.yml`          | automatic staging deploy                                                                      | Not present (planned Phase 15) |
| `deploy-production.yml`       | production deploy with manual approval                                                        | Not present (planned Phase 15) |

## CI/CD Pipeline

- Primary tool: **GitHub Actions** (actions pinned to full commit SHA with version in comment, §0.2).
- Caching: Turbo Remote Cache (assumption: remote cache availability and token setup not yet configured in repo).
- Containers: **Docker multi-stage builds** (planned, Step I; `infra/docker/` not present yet).
- Registry: GHCR (assumption: registry target per §2.3 CI/CD default).

## Deployment

- Strategy: health-check-gated rollout with automatic rollback (§2.5 / Phase 15); blue/green or rolling update is an open choice (assumption).
- Migrations: run as pre-deploy jobs in expand/contract mode (no downtime).
- Containers answer `/health/live` and `/health/ready` separately.

## Docker Strategy

- Multi-stage builds (`turbo prune`), non-root container user, pinned base image tags with digests.
- No `latest` tags; no `curl | sh` in Dockerfiles or CI (§0.3).
- Planned (Step I); `infra/docker/` not present yet.

## Secrets and Key Management

- Secrets live in GitHub Environments / secret manager, never in the repo; only `.env.example` with placeholders is committed.
- JWT signing keys held in a KMS/secret manager (provider-portable interface); local dev uses generated ephemeral keys, never committed (§2.5 #10, ADR-0021).
- National-ID field-level encryption (AES-256-GCM) keys from the key manager (§2.5 #9).
- Refresh tokens stored hashed with rotation and reuse detection.

## Backups and RPO/RTO

- RPO: 15 minutes; RTO: 1 hour (NFR.md; assumption — validate with owner).
- Backup schedule and tested restore is a Phase 15 deliverable; not yet implemented.

## Version Table (§0.2)

Versions are pinned in `pnpm-workspace.yaml` catalog; values below are taken from that file only.

| Package           | Version | Source                                                    |
| ----------------- | ------- | --------------------------------------------------------- |
| typescript        | 7.1.2   | `pnpm-workspace.yaml` catalog                             |
| react / react-dom | 19.3.1  | `pnpm-workspace.yaml` catalog                             |
| next              | 16.5.3  | `pnpm-workspace.yaml` catalog                             |
| expo              | 58.1.5  | `pnpm-workspace.yaml` catalog                             |
| expo-router       | 58.1.2  | `pnpm-workspace.yaml` catalog                             |
| zod               | 4.6.7   | `pnpm-workspace.yaml` catalog                             |
| vitest            | 4.1.12  | `pnpm-workspace.yaml` catalog                             |
| prettier          | 3.10.3  | `pnpm-workspace.yaml` catalog                             |
| turbo             | 2.11.17 | `pnpm-workspace.yaml` catalog                             |
| pnpm              | 12.26.0 | `pnpm/action-setup` version in `.github/workflows/ci.yml` |
| Node.js           | 24.24.0 | `actions/setup-node` in `.github/workflows/ci.yml`        |

## Supply Chain (§0.9)

- gitleaks secret scanning, Semgrep CE static analysis, Trivy filesystem scanning, `pnpm audit` on every push and pull request.
- GitHub Actions pinned to full commit SHA.
- `ignoreScripts: true` with allow-listed builds (`turbo`).
- `minimumReleaseAge: 10080` (7 days) for new/updated dependencies.
- `blockExoticSubdeps: true` and `trustPolicy: no-downgrade`.
- No CodeQL or dependency-review workflow while the repository is private without GitHub Code Security.

## Cost Notes

- Hosting provider undecided; design container-portable (assumption: cost comparison not yet performed).
- Managed services (Postgres, Redis, RabbitMQ) vs self-hosted is an open decision pending hosting choice.

## Hosting (open decision)

- Hosting/cloud provider is undecided (§5 #15); design is container-portable so any Kubernetes-capable provider works.
- Default orchestration: Kubernetes manifests via Kustomize (base + staging/prod overlays) (§2.3).
- Cloudflare is used for DNS, TLS, WAF, CDN and rate-limit rules in front of production (§2.3); `infra/cloudflare/` not present yet (planned).

Options (no choice made; no pricing):

| Option                    | Pros                                                      | Cons                                    |
| ------------------------- | --------------------------------------------------------- | --------------------------------------- |
| Managed Kubernetes        | Native fit for Kustomize manifests; autoscaling; portable | Higher complexity; needs ops skill      |
| VPS / single server       | Simple; low overhead                                      | Manual scaling; single point of failure |
| PaaS (container platform) | Fastest to ship; managed infra                            | Less control; vendor lock-in risk       |

PDPL data residency (Egypt) must be considered when choosing a region/provider.
