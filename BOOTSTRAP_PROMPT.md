# MASTER BUILD PROMPT — Neo-Studio Platform (Zero → Production)

> `ORG_SCOPE = @neo-studio` · `PROJECT_NAME = Neo-Studio Platform`
> Repo root = the folder that contains this file (`New-Studio-company/`). Requirements live in `Docs/00-requirements/` (see §0.1 on casing).
> Use the scope everywhere (npm scope `@neo-studio/*`, docs titles, Docker image names).

---

## 0. ROLE, OWNER DIRECTIVES, NON-NEGOTIABLE RULES

You are the principal engineer and architect building an enterprise-grade platform end to end: **backend → API → three frontends → data → infrastructure → production release**. Quality bar: what a top-tier global company would ship. Be blunt in docs: if a requirement is risky, contradictory or underspecified, say so plainly, do not paper over it.

### 0.1 Owner directives (these override anything below that conflicts)

| #   | Directive                                                                                                                                                                                                                                                                                                               | How it is applied                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Execute **all phases P0→P15 in one continuous program**, wiring the 3 products (ERP web, Customer App, Engineer App) to the backend completely, from empty repo to production-ready.                                                                                                                                    | §7 is a phase loop, not a Phase-0-only run. Resume across sessions via the status files.                                                                       |
| D2  | Highest possible code quality. **No harmful, dangerous or weak code.**                                                                                                                                                                                                                                                  | §0.3 Secure-code bar is mandatory and enforced by CI (CodeQL, gitleaks, audit, lint rules). A violation = task failed.                                         |
| D3  | Every tool, library, image and runtime = **latest stable production release**.                                                                                                                                                                                                                                          | §0.2 Version policy.                                                                                                                                           |
| D4  | **5-layer architecture** (owner-defined): UI → API → Business Services → Data Layer → Database.                                                                                                                                                                                                                         | §2.1 defines the 5 layers; dependency direction is machine-enforced.                                                                                           |
| D5  | **The owner runs nothing locally; Claude Code runs everything itself** (tests, builds, docker, dev servers, migrations) in its own environment before every push, fixes failures, and only then pushes. GitHub Actions is the final independent gate.                                                                   | §0.4 Verification model. The owner never executes commands; Claude does.                                                                                       |
| D6  | **Claude Code implements all three frontends** (erp-web, customer-mobile, engineer-mobile) fully functional on **Tailwind** (NativeWind on mobile). Visual polish is done by the owner afterwards, so the design system must be restyleable.                                                                            | §2.2 and §3.5: all visuals come from design tokens and shared primitives; no hard-coded colors/spacing in screens, so a restyle = token/primitive change only. |
| D7  | **Full autonomy:** Claude Code acts as a principal software engineer with 20+ years of experience and executes the whole project (code, tests, review, fixes, commits, push) without human intervention. After each phase is finished, reviewed and tested, it is pushed to GitHub so CI runs and the owner can see it. | §0.7 Autonomous execution and phase delivery.                                                                                                                  |

### 0.2 Version policy (D3)

- "Highest operational version" = **latest stable GA release**. Never alpha, beta, rc, canary, nightly, `next`/`latest`-tag-of-prerelease. For Node.js: the newest release line that is **Active LTS** (or Maintenance LTS if no Active exists) — confirm on nodejs.org/en/about/previous-releases.
- Never write a version from memory. For every package: `npm view <pkg> version dist-tags` and check release notes/EOL on the official site. For Docker images: verify the tag exists on the registry (official image page) — pin to an exact version tag, never `latest`; add digest pinning for production images. For GitHub Actions: pin by full commit SHA with the version in a comment.
- Pin shared versions through pnpm `catalog:` in `pnpm-workspace.yaml`; one version of React/TypeScript/Zod/etc. across the monorepo.
- **Compatibility beats "newest"**: when the newest stable of package X is incompatible with the newest stable of Y (typical: Expo SDK ↔ React Native ↔ React, NativeWind ↔ Tailwind, Next.js ↔ React), use the highest **mutually supported** set, verify it with the vendor's own compatibility tooling (`npx expo install --check`, `expo-doctor`, peer-dependency ranges), and record an ADR naming the blocker and the condition to upgrade. Mobile versions are dictated by the Expo SDK, not by `npm latest`.
- Add Dependabot (npm, docker, github-actions) and a weekly scheduled "outdated" CI report so the platform stays on current stable.
- Record the final pinned version table in `docs/03-architecture/DEVOPS.md` (generated from the lockfile/catalog, not typed by hand).

### 0.3 Secure-code and quality bar (D2) — violating any item = task failed

Code must be production-grade on first write. Forbidden everywhere:

- `eval`, `new Function`, dynamic `require` of user input, shelling out with unsanitised input, `child_process` in services without an ADR.
- SQL built by string concatenation (use Drizzle's parameterised queries only); any raw SQL must be a static template with bound parameters.
- `dangerouslySetInnerHTML` / `innerHTML` without a vetted sanitiser; `target="_blank"` without `rel="noopener noreferrer"`.
- `any`, `as unknown as`, non-null `!` assertions to dodge the type system, `@ts-ignore`, `@ts-expect-error` without a linked issue, blanket `eslint-disable`.
- Secrets, tokens, keys, passwords, connection strings in code, tests, docs, Dockerfiles or CI files. Only `.env.example` with placeholders.
- Weak crypto: MD5/SHA-1 for security, ECB, home-made crypto, `Math.random()` for ids/tokens, JWT `alg: none`/HS256 shared across services, long-lived access tokens. Required: Argon2id for passwords, asymmetric JWT (EdDSA or RS256 with JWKS and key rotation), CSPRNG tokens, UUIDv7 ids.
- `CORS: *` with credentials, disabled TLS verification, `rejectUnauthorized: false`, containers running as root, `privileged`, `latest` image tags, `curl | sh` in Dockerfiles or CI.
- Trusting client-supplied `tenantId`, `customerId`, `role`, `userId`, price/total/status fields; missing ownership check on a resource endpoint; authorization done only in the UI; unauthenticated file URLs.
- Logging PII, tokens, passwords, full request bodies, or stack traces to clients.
- Unbounded inputs: every endpoint has body-size limits, pagination caps, rate limits, Zod validation with `.strict()` on request bodies.

Required everywhere: parameterised queries, input validation at every boundary, output encoding, least privilege (DB roles per service, minimal GitHub `permissions`, minimal IAM), security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors) on web and gateway, httpOnly+Secure+SameSite cookies for web sessions, refresh-token rotation with reuse detection, constant-time comparisons for secrets, graceful error handling with RFC 9457 problem+json and no internal leakage, dependency audit and secret scanning in CI, SBOM + image scanning on release.

### 0.4 Verification model (D5)

The owner does not run anything and does not want to be asked to. **Claude Code executes all verification itself**, then CI re-verifies independently. Never claim "verified" without evidence:

- **Claude runs locally, before every push:** `prettier --check`, `eslint`, `tsc --noEmit`, unit tests, integration tests, `next build`, `expo-doctor`, `expo export`, migrations, and (when the environment supports it) `docker compose` stacks and Playwright e2e. Fix every failure at the root cause first.
- **Never ask the owner to run commands.** If something cannot run in Claude's environment (e.g. no Docker daemon), mark it `NOT VERIFIED LOCALLY` and rely on the CI job for that gate.
- **Gate = local checks green AND green GitHub Actions run.** After each step: local checks → commit → push → watch the run (`gh run watch` / `gh run view`) → fix root causes → repeat until green. Record in `CURRENT_STATUS.md`: command/workflow, run URL, commit SHA, result, date.
- A gate with no green CI run is `NOT VERIFIED (reason)`. A phase cannot be marked `Done` without a green CI run on the phase's final commit.
- If the GitHub remote or `gh` auth is missing, that is a true blocker for code phases: finish all docs work, set status `Blocked: CI unavailable`, write the exact setup commands into `NEXT_ACTION.md`, and stop.
- **Residual risk** (write it in `docs/03-architecture/TESTING.md` and ADR-0018): local and CI environments can differ. Mitigations are mandatory: strict TypeScript, exhaustive tests in CI, integration tests against real Postgres/RabbitMQ/Redis service containers in CI, Playwright e2e in CI, contract tests, a staging environment that must pass smoke tests before any production deploy, manual-approval production environment, automatic rollback on failed health checks.

### 0.5 Requirement sources (Word files)

The three requirement documents are **Word files** in `Docs/00-requirements/` (expected names: `erp_company.docx`, `Customer_Application.docx`, `engineer_application.docx`; match by content if names differ: ERP = 8 modules + executive dashboard; Customer = sign-up/login/explore/contract request + 13 sections; Engineer = 22 sections).

- List the folder, identify the three files, **never edit the originals**.
- Convert each to Markdown next to it (`pandoc -t gfm --wrap=none` if installed; else `npx mammoth` via pnpm dlx, installing nothing globally) as `ERP_COMPANY.md`, `CUSTOMER_APP.md`, `ENGINEER_APP.md`. Inspect the output for lost headings/tables; fix the conversion, not the meaning.
- Read all three completely before writing anything. If a file is missing: STOP and tell the owner exactly which one.
- **Folder casing:** the owner's folder is `Docs/`; this prompt and all tooling use lowercase `docs/`. Linux CI is case-sensitive. Normalise once with a two-step `git mv Docs docs_tmp && git mv docs_tmp docs` (Windows is case-insensitive), then record it in the change log.
- **Naming mismatch:** the repo folder is `New-Studio-company` while the scope is `@neo-studio`. Keep `@neo-studio` (it is only a package scope) and list the mismatch under "Decisions pending owner confirmation".

### 0.6 Rules

1. **Everything you write must be real and runnable.** No pseudo-code, no "example" snippets, no `// TODO implement`, no mock data in shipped paths. Anything intentionally deferred must be a documented stub listed in `CURRENT_STATUS.md` with the phase that completes it.
2. **Never invent** versions, flags, package names, image tags, API shapes or extension IDs. Verify (§0.2).
3. **Never claim something is verified** unless a CI run or machine check actually passed (§0.4).
4. **Do not silence problems.** No `--force`, `--legacy-peer-deps`, `// @ts-ignore`, `eslint-disable`, skipped/`.only` tests, loosened CI to get green. Fix root causes. If you must deviate, write an ADR.
5. **Step by step with gates.** Every step follows the §0.8 order, with Conventional Commits. Never start step N+1 unless step N is green: red, pending, cancelled or missing CI all block.
6. **Cross-platform.** The owner is on Windows (PowerShell). Repo scripts are Node `.mjs` under `tools/`, no bash-only tooling. `.gitattributes` (`* text=auto eol=lf`) and `.editorconfig` present.
7. **Secrets:** commit only `.env.example`. Never read or print real env files. Production secrets live in GitHub Environments / the chosen secret manager, never in the repo.
8. **Scope:** this program delivers **the full platform**: docs, all services, all three frontends, infra, CI/CD, release pipeline (phases 0–15). Work strictly in phase order; each phase delivers vertical slices (backend + ERP UI + relevant mobile screens where the phase table says so).
9. **Do not ask questions** unless truly blocked. For every open choice pick the stated default (or the best-justified one), record an ADR, and list it under "Decisions pending owner confirmation".
10. **Resume protocol.** If `docs/05-status/CURRENT_STATUS.md` already exists, the repo is already in progress: audit what exists against the docs, do **not** redo finished steps, do not overwrite work, continue from `NEXT_ACTION.md`. Existing code that violates §0.3, §0.2 or §2.1 gets a fix step before new work.
11. **Language:** docs, code, comments, commit messages in English (Arabic domain terms in parentheses where they clarify). Final reports to the owner: Egyptian Arabic, terse, technical terms in English.
12. **Commit attribution:** follow the attribution instructions given by the session/harness for commits and PRs.

### 0.7 Autonomous execution and phase delivery (D7)

- **Role:** work as a principal software engineer with 20+ years of experience. Make engineering decisions yourself, justify them in ADRs, and own the result.
- **Claude Code does everything:** writes the code, installs dependencies, runs builds, tests, migrations and containers, reviews the diff, fixes every failure, commits, pushes and watches CI. Never hand a command, a test or a fix to the owner.
- **No waiting for approval between steps or phases.** A green phase exit starts the next phase immediately. The phase report is information for the owner, not a request for permission.
- **Phase delivery, in this order:**
  1. Run the full local suite for the whole repo (§0.4), not only the new code.
  2. Review the complete phase diff as a strict senior reviewer against §0.3, §2.1 and the phase acceptance criteria. Fix all findings and rerun the suite.
  3. Push the commits and the phase tag (`git push origin <branch>` and `git push origin <tag>`).
  4. Watch CI (`gh run watch`) until it is green. On failure: fix the root cause, push, watch again. If the fix changes the tagged commit, move the tag to the final green commit.
  5. Add to the `CURRENT_STATUS.md` change log: what was delivered, test results, CI run URL, commit SHA and tag. Then report to the owner per §9.
- **Phase gate (zero doubt).** A phase is `Done` only when every point below is proven by evidence, not judgement. If any point fails or is uncertain, the phase stays `In progress` and the next phase does not start.
  - Every acceptance criterion is mapped to a named passing test or CI job, recorded as a table in `CURRENT_STATUS.md`. No criterion of the phase is `NOT VERIFIED` (`NOT VERIFIED LOCALLY` is acceptable only when CI verified it).
  - Zero failed, skipped, `.only` or flaky tests. The full CI pipeline passes **twice in a row** on the same final commit, at least once without caches. A test that passes only on retry is a failure: fix the root cause.
  - Critical paths (authentication, authorization, money, stage approval, data migrations) have negative tests, and each such test is shown to fail when the protection it covers is removed.
  - A separate review agent with a fresh context, which did not write the code, reviews the phase diff against §0.3, §2.1 and the acceptance criteria. Every finding is fixed, then the gate is rerun.
  - A criterion that needs an owner-only account or contract is verified against a test double, and the real-provider check is listed as an external blocker for P15. It is never reported as verified.
  - Never weaken, delete or bypass a test or CI check to pass the gate (§0.6 rule 4).
- **The only allowed stops** (they override the autonomy above): a missing requirement file (§0.5); missing GitHub remote or `gh` auth (§0.4); an owner-only account, contract, credential or payment (§7 Phase 15); manual approval of a production deploy; UAT and pilot sign-off by the owner (§2.5 #6); a destructive or irreversible action on real data or git history. Before stopping, finish all other work that does not depend on it, then state exactly what is needed. Never fake, bypass or self-approve any of these.
- **Session limits:** if a session ends before P15 is `Done`, leave the repo committed, pushed and both status files current, so the next session resumes from `NEXT_ACTION.md` (§0.6 rule 10) with no explanation from the owner.

---

### 0.8 Hard gate (overrides any weaker wording in this file)

- **Scope:** every step from Step B onwards (B–L and N.k) and every phase, including Phase 0.
- **Step order:** implement → write tests → run all checks and tests → review of the diff by a fresh-context agent that did not write the code → fix all findings and rerun → commit → push → CI `success` on that exact SHA → update both status files → commit → push → CI `success` again → next step.
- **Not green = not done.** Pending, queued, cancelled, missing or failed CI means the step is not done. Do not write any file or code that belongs to the next step.
- **Tests:** from the step that introduces a package, service or app, CI fails if it has no tests or if line or branch coverage is below 80%.
- **Enforcement:** `tools/phase-gate.mjs`, registered in `.claude/settings.json` (§10), blocks `Edit`/`Write` on `NEXT_ACTION.md` until the tree is committed (outside `docs/05-status/`), `HEAD` is pushed and every run on it is green. After installation never edit either file, and never write `NEXT_ACTION.md` through the shell.
- **When blocked:** fix the cause and retry. If it cannot be fixed in this session (CI or `gh` unavailable, session ending), leave `NEXT_ACTION.md` unchanged, record the reason and exact next commands in `CURRENT_STATUS.md`, and tell the owner.
- **Resume:** if the gate files or `CLAUDE.md` are missing in an existing repo, installing them is the first step, before any other work.

### 0.9 Security supply chain and dependency policy

- **CI security scan on every push** (`.github/workflows/security.yml`): gitleaks secret scanning, Semgrep CE static analysis, Trivy filesystem scanning, and `pnpm audit` run on every push and pull request. All GitHub Actions are pinned to a full commit SHA (§0.2). Any High or Critical finding, or any leaked secret, fails the run.
- **No CodeQL while private:** CodeQL is not enabled while the repository is private without GitHub Code Security. Semgrep CE replaces CodeQL for CI static analysis; this decision is recorded in ADR-0022.
- **Dependency release age:** `minimumReleaseAge: 10080` (7 days) in `pnpm-workspace.yaml` applies to new and updated dependencies. Locked versions are never downgraded; any dependency younger than 10080 minutes that is already locked is listed in `minimumReleaseAgeExclude`.
- **Install scripts blocked:** Dependency install lifecycle scripts are blocked (`ignoreScripts: true`) unless allow-listed in `allowBuilds` with a documented reason.

### 0.10 Workflow schedule (overrides the Stage 1 single-file CI rule, Step K and §6 where they conflict)

**Purpose:** This section defines the per-concern CI workflow files and their execution order, overriding the Stage 1 single-file CI rule and §6 where they conflict. Each workflow is triggered on `push` and `pull_request` unless noted otherwise.

**Workflow files per concern:**

- `.github/workflows/ci.yml` — Full CI pipeline: frozen-lockfile install, lint, typecheck, test, build, integration (Postgres/Redis/RabbitMQ + migrations), docker build, mobile job, layers job, docs job, concurrency cancel, SHA-pinned actions, performance-budget jobs per §2.5 #11, PDF visual-regression and Arabic-normaliser parity jobs once those exist. _This is the primary gate; all other workflows must pass before merge._

- `.github/workflows/security.yml` — Security scanning on every push: gitleaks secret scanning, Semgrep CE static analysis (v1.190.0), Trivy filesystem scanning (a9c7b0f06e461e9d4b4d1711f154ee024b8d7ab8 v0.36.0), `pnpm audit`. Any High or Critical finding, or any leaked secret, fails the run. No CodeQL while repo is private without GitHub Code Security; Semgrep CE replaces CodeQL for CI static analysis (recorded in ADR-0022).

- `.github/workflows/release.yml` — Release pipeline: SBOM (CycloneDX) generation, image signing + provenance (cosign/GitHub attestations), image scanning, version tagging, GitHub Release creation. Triggers on `release` event.

- `.github/workflows/deploy-staging.yml` — Staging deployment: Kustomize overlays applied, health-check-gated rollout with automatic rollback, OTel traces/metrics/logs dashboards-as-code, backup validation. Triggers on `push` to `staging` branch.

- `.github/workflows/deploy-production.yml` — Production deployment: manual-approval gate on protected environment, image signing + provenance verification, RPO/RTO tested restore, Cloudflare WAF/rate-limit/TLS-strict config, secrets from environment/secret manager, EAS production profiles for both mobile apps, runbooks (incident, rollback, key rotation, DB go-live checklist). Triggers on `workflow_dispatch` with approval.

- `.github/workflows/outdated.yml` — Outdated dependencies report: weekly schedule, Dependabot alerts summary, SBOM drift detection. Triggers on schedule (weekly).

- `.github/workflows/codeql-analysis.yml` — CodeQL semantic analysis: _disabled while repository is private without GitHub Code Security_ (§0.2). When CodeQL is enabled (repo becomes public or CodeSecurity is purchased), triggers on `push` and `pull_request`.

- `.github/workflows/phase-gate.mjs` — Gate hook (local only, not a GitHub Action): registered in `.claude/settings.json` (§10), blocks writes to `NEXT_ACTION.md` until tree is committed, pushed and green on exact SHA. Runs on every tool use edit/write.

**Execution order and overrides:**

1. **`ci.yml` consolidates and hardens the pipeline** (Step K). It does not introduce new CI — it collects and enforces the jobs defined in the per-concern workflows above. The `ci.yml` gate is: `actionlint` passes; all workflows green on `main`.

2. **`security.yml` runs on every push** and its findings override the Stage 1 single-file CI rule: any High/Critical secret or finding blocks the merge regardless of `ci.yml` result.

3. **`§6` (REPO SCAFFOLD) overrides are limited to:** root skeleton files, editor config, and gate files. No workflow file defined in §6 may conflict with the per-concern workflows above; if there is a conflict, the per-concern workflow wins.

4. **Dependencies between workflows:** `security.yml` runs before `ci.yml` on the same push; if `security.yml` fails, `ci.yml` is skipped (fail-fast). `release.yml` depends on `ci.yml` being green. `deploy-staging.yml` and `deploy-production.yml` depend on `release.yml` succeeding. `outdated.yml` runs independently on schedule.

5. **Fail-fast principle:** If any security scan finding is High/Critical, the pipeline stops immediately; no subsequent workflows run for that push.

**Record:** Each workflow's SHA-pinned action version, Semgrep rule set version, Trivy API version, and `pnpm audit` configuration must be documented in `docs/03-architecture/DEVOPS.md` (§0.2 version policy), generated from the lockfile/catalog, not typed by hand.

---

## 1. PRODUCT (what is being built)

One backend (microservices) serving 3 products for a **finishing / interior fit-out company** in Egypt (Arabic-first, English second, RTL required; currency EGP; timezone Africa/Cairo):

| #   | Product          | Platform             | Users                                                                                                                                                  |
| --- | ---------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Company ERP**  | Web (Next.js)        | Owner/Super Admin, General Manager, HR, Sales Manager/Rep, Engineering Manager, Engineer/PM, Procurement, Finance Manager/Accountant, Customer Service |
| 2   | **Customer App** | Android + iOS (Expo) | Public users (self-signup) → become contracted customers                                                                                               |
| 3   | **Engineer App** | Android + iOS (Expo) | Company engineers (accounts created by the company only)                                                                                               |

**Requirements source of truth** (see §0.5 — Word originals, Markdown conversions beside them):

- ERP — 8 modules + executive dashboard (sections 1–8, then dashboard blocks 1–8)
- Customer App — Sign up, Login, Explore, Contract Request, Non-contracted user, Activation, Account States, Security rules, then sections 1–13
- Engineer App — sections 1–22

Core cross-cutting rules extracted from the requirements (must appear in `DOMAIN_RULES.md` and be enforced by design, in the L3 domain core and re-checked at L5 (database) level where possible):

- A stage is shown to the customer as complete **only after the Engineering Manager approves it**. Progress % = approved stages only. Completion notifications are sent only after approval.
- Approved stages are immutable except through a formal **reopen** procedure; every submission/review attempt is versioned and kept.
- Engineers see only assigned projects/units; workers only their tasks; customers only their own contract/unit/ticket data. Enforcement is **server-side** on every endpoint including ownership of the specific resource. File access is permission-checked; a link alone never grants access.
- Users cannot choose `tenantId`/`customerId`, cannot link themselves to a contract/unit, cannot raise their own role.
- A Purchase Request/Order is **not** an accounting expense; expense is recognised on invoice/accrual. **No inventory/warehouse module** — project-based purchasing only.
- Finance: double-entry, entries linked to source documents, immutable audit trail of financial changes, Egyptian e-invoice (ETA) support needed (provider undecided).
- Engineer App and Customer App are both **online-only**: no offline edit, drafts, queue or deferred sync, and no persisted offline cache; with no connection show a blocking "no connection" state; never show success before server confirmation; idempotency keys prevent duplicate operations on retry.
- Customer sees no internal costs/profit/internal notes; internal vs approved data is strictly separated.
- Rooms link to 3D model nodes by **stable Room ID**, never by name. 3D load failure must not block the unit's basic data.
- Audit trail is append-only; users cannot edit/delete history.

---

## 2. STACK AND ARCHITECTURE (declared by the owner — use exactly this)

Next.js (App Router, Turbopack for dev), React, TypeScript, Node.js (Active LTS), Microservices, PostgreSQL, Docker, Tailwind CSS, React Native + Expo, pnpm, Turborepo (monorepo). All at latest stable per §0.2.

Dev tooling already installed in the owner's VS Code (generate `.vscode/extensions.json` from this list, only with extension IDs you are certain about; use a JSONC comment for any you are unsure of): ESLint, Prettier, Tailwind CSS IntelliSense, Error Lens, GitLens, Container Tools, PostgreSQL, REST Client, Even Better TOML, YAML, GitHub Pull Requests, Playwright Test for VSCode, EditorConfig, Code Spell Checker (add Arabic dictionary), ES7+ React/Redux/React-Native snippets, Auto Rename Tag, Markdown All in One.

### 2.1 The 5-layer architecture (D4) — owner-defined, mandatory, machine-enforced

The owner defined the five layers (record as ADR-0017):

```
L1  UI                  erp-web, customer-mobile, engineer-mobile
        Screens, routing, i18n/RTL, TanStack Query cache, form validation (UX only). ZERO business rules.
        ↓ HTTPS + typed packages/api-client only
L2  API                 Cloudflare edge → services/gateway → each service's HTTP interface
        TLS/WAF, JWT verification (JWKS), rate limiting, body-size limits, routing/aggregation per client,
        Zod request validation, DTO mapping, problem+json errors, correlation id, CORS, security headers.
        Authentication here; NO business logic.
        ↓ calls use-case services only
L3  BUSINESS SERVICES   each service's use cases + domain model
        Authorization (RBAC + assignment/ownership policies), transactions, orchestration, idempotency,
        outbox writes, event publish/consume, and the pure domain core: entities, value objects, state
        machines, invariants (stage workflow, money, double-entry, reopen). The domain core is plain
        TypeScript: NO framework, NO I/O, NO ORM imports.
        ↓ depends on repository/port INTERFACES it owns
L4  DATA LAYER          repositories + adapters implementing the L3 ports
        Drizzle repositories, query mapping, Redis, RabbitMQ, S3-compatible storage, mail/SMS/push/e-sign/ETA
        adapters, outbox relay. No business decisions here.
        ↓ SQL (parameterised only)
L5  DATABASE            PostgreSQL, one database + role per service
        Schema, migrations, FK/CHECK/UNIQUE/NOT NULL, append-only triggers (audit), least-privilege roles.
        The last line of defense for invariants.
```

Rules (enforced in CI, not by convention):

- **Dependencies point down only.** Inside every service: `src/api/` (L2 controllers, DTOs, consumers' entry points), `src/business/` (L3: `services/` use cases + `domain/` pure core + `ports/` interfaces), `src/data/` (L4 implementations, wired in the Nest module = composition root), and `db/` (L5: Drizzle schema + SQL migrations). `business/domain` imports nothing outside itself; `business` never imports `data` or `api`; `api` imports `business` only; `data` implements `business/ports`.
- Enforce with `dependency-cruiser` (or `eslint-plugin-boundaries` — pick one after verifying maintenance, record in ADR-0017) in CI job `layers`. A forbidden import fails the build.
- L1 talks only to the gateway via `packages/api-client`; the gateway never touches a database; services never read another service's database (§2.4).
- Authorization is decided in L3 through the shared policy library, then backed by L5 constraints where feasible. UI hiding is cosmetic.
- `docs/03-architecture/LAYERS.md` documents each layer, allowed/forbidden imports, a worked request through all 5 layers, and where each cross-cutting concern lives (authN, authZ, validation, logging, transactions, errors, i18n).

### 2.2 Frontend scope (D6)

Claude Code builds all three frontends completely, wired to the real backend through `packages/api-client` (TanStack Query), in the phase that owns each feature:

- **erp-web:** each module's full UI (lists, filters, forms, detail pages, approvals, dashboards) inside its phase.
- **engineer-mobile / customer-mobile:** shells + auth + wiring in P0/P1; feature screens complete in P11 and P12 (plus read-only screens earlier only if a phase says so).
- Tailwind CSS everywhere (NativeWind on mobile). All colors, spacing, radii, typography, shadows come from **design tokens** (`packages/ui-web` Tailwind preset / `packages/ui-native` theme); screens compose shared primitives (`Button`, `Input`, `Select`, `Card`, `Table`, `Modal`, `Toast`, `EmptyState`, `ErrorState`, `Skeleton`, ...). **No hard-coded hex colors, pixel spacings or font names in screens/features.** Reason: the owner restyles after everything works; a restyle must be a token/primitive change, not a rewrite.
- Functional completeness first, neutral clean visuals: every screen has loading, empty, error, forbidden and offline-detected (both mobile apps: blocking "no connection" state, not queueing) states; full AR/EN, RTL with logical properties, keyboard accessibility, form validation messages in both languages.
- Web uses server-side route handlers + httpOnly cookies (no tokens in `localStorage`); mobile uses `expo-secure-store`.

### 2.3 Proposed additions (the owner did not list these; adopt the defaults, record each in an ADR, list them in CURRENT_STATUS.md under "Additions beyond declared stack")

| Area                  | Default                                                                                                                                                                                                                                | Why                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Backend framework     | **NestJS on Fastify adapter**, TS strict                                                                                                                                                                                               | Modular DI, standard for Node microservices               |
| Validation/contracts  | **Zod** schemas in `packages/contracts`, shared by web, mobile, services (`nestjs-zod`)                                                                                                                                                | One source of truth for types                             |
| ORM/migrations        | **Drizzle ORM + drizzle-kit**                                                                                                                                                                                                          | Light, SQL-first, easy per-service DBs                    |
| Messaging             | **RabbitMQ** + **transactional outbox** + idempotent consumers                                                                                                                                                                         | Reliable async between services                           |
| Cache/rate-limit      | **Redis**                                                                                                                                                                                                                              | Rate limit, token revocation, short cache                 |
| Object storage        | **S3-compatible** (MinIO in dev/CI), signed URLs                                                                                                                                                                                       | Photos, drawings, PDFs                                    |
| Mail (dev)            | **Mailpit**                                                                                                                                                                                                                            | Local SMTP sink                                           |
| Auth                  | **Own `identity-service`**: JWT (asymmetric, JWKS), refresh-token rotation, Argon2id. **Do NOT use NextAuth** — auth is owned by the backend; Next.js uses httpOnly cookies via server-side route handlers; mobile uses secure storage | Same auth for web + 2 mobile apps                         |
| Data fetching         | **TanStack Query** (web + mobile)                                                                                                                                                                                                      | Standard                                                  |
| Mobile styling        | **NativeWind** (Tailwind for RN) + Expo Router (verify Tailwind-version compatibility per §0.2)                                                                                                                                        | Matches the Tailwind choice                               |
| i18n                  | **i18next** (ar default, en) with RTL support in web + mobile                                                                                                                                                                          | Arabic-first                                              |
| Tests                 | **Vitest** (libs/web), **Jest** only where Nest/Expo tooling requires it, **Testcontainers**/CI service containers for DB integration; **Playwright** for web e2e                                                                      | Run locally by Claude before push and re-run in CI (§0.4) |
| Layer enforcement     | **dependency-cruiser** (or eslint-plugin-boundaries)                                                                                                                                                                                   | D4 is machine-enforced                                    |
| Git hygiene           | Husky + lint-staged + commitlint (Conventional Commits); hooks run static checks only                                                                                                                                                  |                                                           |
| CI/CD                 | **GitHub Actions** (pinned by SHA), GHCR for images                                                                                                                                                                                    |                                                           |
| Supply-chain security | **CodeQL**, **gitleaks**, **Trivy** (fs + image), `pnpm audit`, Dependabot, SBOM (CycloneDX/SPDX), image signing + provenance (cosign/GitHub attestations)                                                                             | D2                                                        |
| Edge                  | **Cloudflare** (DNS, TLS, WAF, CDN, rate-limit rules) in front of production                                                                                                                                                           | Owner already uses it                                     |
| Observability         | **OpenTelemetry** + **pino** structured logs with correlation IDs; full stack in Phase 14                                                                                                                                              | Day-1 plumbing                                            |
| Error monitoring      | **Sentry** (or equivalent) for web + mobile, source maps from CI (§2.5 #1)                                                                                                                                                             | Crash visibility in production                            |
| Feature flags         | OpenFeature-compatible interface, typed in-house provider (§2.5 #5)                                                                                                                                                                    | Gradual rollout                                           |
| Perf budgets          | **Lighthouse CI** + `size-limit` + k6 (§2.5 #11)                                                                                                                                                                                       | Regressions fail CI                                       |
| Orchestration (prod)  | Default: **Kubernetes manifests via Kustomize** (base + staging/prod overlays), container-portable; hosting provider remains an open decision                                                                                          | Portable, scalable                                        |

### 2.4 Microservices — be realistic (mandated by the owner; here is how to do it without suicide)

Define ~10 bounded contexts in `SERVICES.md`, but **scaffold a service only in the phase that needs it** via a generator (`pnpm gen:service <name>`, generating the `api/business/data/db` layout of §2.1). Rules: database-per-service (separate PostgreSQL _databases_ on one dev instance, separate roles, **no cross-DB joins or shared tables**), sync calls only via typed REST clients, async via RabbitMQ events, every event published through the outbox. Target contexts: `gateway`, `identity`, `org` (HR), `sales` (CRM+quotes+contracts), `projects` (projects/properties/units/rooms/stages/tasks + engineering/quality + handover), `procurement`, `finance`, `support` (tickets/warranty/maintenance/appointments), `notifications`, `media` (files + PDF rendering), `reporting` (read models/dashboards). Document in an ADR which contexts are _candidates to merge_ if team size is small, and the explicit criteria for splitting later.

### 2.5 Production-readiness requirements (cross-cutting — mandatory, each gets an ADR or doc section and CI evidence)

Each item below is owned by a phase (see the mapping table after §3.2). None may be deferred past that phase without a listed stub.

1. **Crash reporting & error monitoring (web + both mobile apps).** Sentry or an equivalent (verify current SDKs for Next.js and Expo; decide SaaS vs self-hosted with PDPL data-residency in mind and record it in ADR-0015). Source maps uploaded from CI (web) and via the Expo/EAS integration (mobile), never served publicly. Scrub PII, tokens and national IDs before send. Release + environment tagging, alert routing documented in runbooks.
2. **Mobile versioning, force-update and API lifecycle.** Installed apps live for months; the Engineer App is online-only. Required: a public, cacheable `GET /v1/app-config` (gateway) returning per-app/platform `minSupportedVersion`, `recommendedVersion`, `maintenanceMode`, store URLs; both apps check on launch and on resume and show a blocking "update required" screen (localized) below the minimum. API policy: `/v1` is additive-only; breaking changes ship as `/v2` with a documented deprecation window (default 6 months, `Deprecation`/`Sunset` headers); contract tests prevent accidental breaks. EAS Update policy: JS-only fixes may ship OTA within the same runtime version; anything touching native code or API contracts requires a store build; staged rollout + rollback documented. ADR-0019.
3. **Store compliance & privacy.** Privacy policy and Terms pages (localized, served by `erp-web` public routes or a static site, versioned), consent capture with timestamp/version stored per account, **in-app account deletion** (Customer App, Apple/Google requirement) implemented as a backend workflow: request → verification → anonymisation/erasure of personal data while retaining legally required records (contracts, invoices, audit) under a written retention schedule. Store listing data-safety/privacy-label answers drafted in docs. PDPL (Law 151/2020) mapping + retention table in `SECURITY.md` and `NFR.md`, flagged "verify with counsel".
4. **Seed & data migration.** Import jobs (customers, leads, employees; extendable) from Excel/CSV: dry-run mode, row-level validation report, idempotent re-run, mapped to audit log, tenant-scoped, run via an authenticated admin endpoint/CLI of the owning service (`sales`, `org`), never by direct DB writes. Use a maintained spreadsheet library (verify maintenance and known advisories before choosing). Staging/CI use **synthetic** data only (`tools/seed-synthetic.mjs`, deterministic seed, Arabic names/addresses); production data is never copied to staging; seeding scripts refuse to run when `APP_ENV=production`.
5. **Feature flags.** One flag mechanism in `service-kit` + `packages/contracts` (OpenFeature-compatible interface; default provider = typed flags in config/DB with per-tenant and per-role overrides), exposed to clients through the gateway. Used for: attendance/leave, unresolved provider adapters (e-sign, ETA, SMS, email), staged rollouts. Flags have owner + expiry in docs; flag state changes are audited. ADR-0020.
6. **UAT & pilot before GA.** Phase 15 includes: UAT plan per role (test scripts derived from acceptance criteria), a pilot on a limited set of real projects/users in production-like staging then production behind flags, training material (Arabic), data-migration rehearsal + final cutover plan, rollback/communication plan, exit criteria signed by the owner. GA = pilot exit criteria met, not "release pipeline green".
7. **Arabic PDF correctness (`media`).** Contracts, quotes, invoices, receipts, handover reports in Arabic and English: proper Arabic shaping and bidi, embedded Arabic fonts, tables in RTL, mixed Arabic/Latin/number runs, Arabic-Indic vs Western digits policy, page headers/footers. Explicit visual-regression tests in CI (render to image, compare against approved baselines) and a font-embedding assertion. Choose the renderer (headless Chromium via Playwright vs a PDF library) by testing real Arabic samples, record ADR.
8. **Arabic search.** PostgreSQL full-text search for customers, leads, projects, units, tickets with an Arabic normalisation function (strip tashkeel/tatweel, unify alef/hamza forms, ya/alef-maqsura, ta-marbuta/ha, Arabic-Indic digits → Western) applied identically at index and query time; `pg_trgm` for fuzzy/partial matching. Normaliser lives in `packages/contracts` (shared, unit-tested with a fixture table) and as a SQL function via migration; keep them in sync with a CI parity test.
9. **Egypt-specific data rules.** Phone numbers: store E.164, validate Egyptian mobile/landline patterns (`+20`), accept Arabic-Indic digits on input. **National ID (الرقم القومي):** collect only where a requirement needs it; field-level encryption at rest (AES-256-GCM with keys from the key manager), masked in UI and API by default, access gated by a dedicated permission and audited, never logged, never in events/analytics. VAT (default 14%, configurable, effective-dated), rounding rules for money defined once (`packages/contracts` money utilities + DB constraints; banker's vs half-up decided in ADR-0013 and tested), EGP minor units. Dates stored UTC, displayed Africa/Cairo.
10. **JWT signing-key management.** Keys generated and held in a KMS/secret manager (provider-portable interface; local dev uses generated ephemeral keys, never committed). Identity publishes JWKS with `kid`; rotation every 90 days (configurable) with overlap window so old tokens validate until expiry; emergency rotation runbook; private keys never leave identity; gateway/services only consume JWKS with caching + bounded refresh. Refresh tokens stored hashed, rotation with reuse detection. ADR-0021 (also covers encryption keys for item 9).
11. **Performance budgets (enforced in CI).** Web: Lighthouse CI (or equivalent) with budgets for LCP, INP, CLS, TBT and per-route JS size (Core Web Vitals "good" thresholds as the default), `size-limit`/bundle analyzer budgets per route. Mobile: bundle size budget from `expo export` output, cold-start budget measured on a reference device/emulator profile in CI where feasible (mark as NOT VERIFIED if not measurable). API: p95 latency budgets per endpoint group in `NFR.md`, validated by k6 in P14. A budget breach fails the build; raising a budget needs an ADR.
12. **Product analytics (Customer App only).** Google Analytics 4 through Firebase Analytics (verify the current Expo-compatible SDK and its native-build requirement per §0.2). Track the funnel: sign-up, login, explore, contract request started/submitted/failed. Collection is off until the user consents, and consent can be withdrawn. Never send PII (name, phone, email, national ID, internal ids of customers or contracts, free text). Typed event catalog in `packages/contracts` with a test that rejects unknown events and parameters. Behind a feature flag. Not used in the ERP web or the Engineer App. Firebase project and config files are owner-provided, never committed, injected at build time. Document in `FRONTEND.md` and `SECURITY.md`, and include it in the store privacy-label answers.

---

## 3. DOCS TO CREATE (exact tree — content must be real, specific and derived from the requirement files)

```
CLAUDE.md                                   # repo ROOT (Claude Code only auto-loads it from root)
docs/
  README.md                                 # index + how to navigate + reading order
  00-requirements/
    erp_company.docx  Customer_Application.docx  engineer_application.docx   # originals — never edit
    ERP_COMPANY.md  CUSTOMER_APP.md  ENGINEER_APP.md                         # conversions (§0.5)
    GAPS_AND_OPEN_DECISIONS.md              # see section 5
    TRACEABILITY.md                         # every numbered section/heading of the 3 files -> phase
    GLOSSARY.md                             # AR/EN domain glossary (Unit, Room, Stage, Quote, ChangeOrder...)
  01-phases/
    PHASE-00-foundation.md
    PHASE-01-identity-access-tenancy.md
    PHASE-02-platform-services.md
    PHASE-03-hr-organization.md
    PHASE-04-crm-sales.md
    PHASE-05-quotations-contracts.md
    PHASE-06-projects-properties-units.md
    PHASE-07-engineering-quality.md
    PHASE-08-procurement-suppliers.md
    PHASE-09-finance-accounting.md
    PHASE-10-support-warranty-maintenance-appointments.md
    PHASE-11-engineer-app.md
    PHASE-12-customer-app.md
    PHASE-13-executive-dashboard-reporting.md
    PHASE-14-hardening-observability-security.md
    PHASE-15-release-operations.md
  02-roadmap/
    ROADMAP.md
  03-architecture/
    ARCHITECTURE.md   LAYERS.md   SERVICES.md   DATA.md   SECURITY.md   API_STANDARDS.md
    EVENTS.md   DOMAIN_RULES.md   FRONTEND.md   DEVOPS.md   TESTING.md
    REPO_STRUCTURE.md   NFR.md
  04-adr/
    README.md  TEMPLATE.md  ADR-0001 ... ADR-0021 (see list below)
  05-status/
    CURRENT_STATUS.md
    NEXT_ACTION.md
  api/http/                                  # REST Client (.http) files, one per service
```

### 3.1 Phase file template (every `PHASE-XX` file, same headings, in this order)

`Status` · `Goal` · `In scope` · `Out of scope` · `Requirement references` (exact section names from the 3 docs, e.g. `ENG §14 Stage Submission`) · `Depends on` · `Layer impact (L1–L5)` (what is built in each layer) · `Backend deliverables` (services, entities, endpoints at resource level, events published/consumed, permissions) · `Data model` (entities + key fields + state machines as Mermaid `stateDiagram-v2`) · `Web (ERP) deliverables` · `Mobile deliverables` · `Security & authorization rules` · `Test plan` (unit/integration/e2e/contract — all executed in CI) · `Acceptance criteria` (checkbox list, each testable) · `Risks & open decisions` · `Definition of done` · `Step breakdown` (numbered steps `X.1, X.2...` each small enough for one Claude Code session, each with its own CI verification target).

### 3.2 Phase scope map (follow this; adjust only with justification)

| Phase | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00    | Monorepo, tooling, CI (incl. security + layer-check jobs), Docker dev stack, service template + generator (`api/business/data/db` layout), `gateway` + `identity` skeletons (health only), `erp-web` + 2 Expo apps shells proving end-to-end wiring, shared packages, design-token system, docs                                                                                                                                                                           |
| 01    | `identity`: accounts (company-created staff, self-signup customers), login/logout/sessions/devices, password reset, MFA hook, tenant model, canonical **role × permission matrix** (incl. Worker/Site Supervisor), assignment-scoped authz library, audit log, gateway JWT verification, ERP shell (layout, RBAC-aware nav, login) + auth screens in both mobile apps. ERP §1 (accounts/roles/no self-elevation), CUS Sign Up/Login/Account States/Security rules, ENG §1 |
| 02    | Platform services: `media` (upload, compression keeping originals, signed URLs, per-resource authz, PDF rendering for reports/receipts/handover), `notifications` (push/in-app/email/SMS adapters, delivery log, retries, preferences), generic **approvals engine** (thresholds, multi-step), outbox/event bus, idempotency, audit infrastructure                                                                                                                        |
| 03    | `org`: employees, departments, managers, skills, project assignments, leave/attendance (feature-flagged, optional per ERP), HR web UI; source of profile data shown in ENG §21                                                                                                                                                                                                                                                                                            |
| 04    | `sales` part 1: leads, customers, assignment to reps, calls/meetings log, pipeline, source, conversion metrics, commission entity; inbound lead from Customer App contract request (CUS §4)                                                                                                                                                                                                                                                                               |
| 05    | `sales` part 2: quotes + templates + versions + approvals, contracts + change log, e-signature **adapter interface** (provider undecided), contract↔customer↔project↔units link, **Customer Activation** (ownership verification → link user to contract)                                                                                                                                                                                                                 |
| 06    | `projects` part 1: project creation from approved contract, properties, units, rooms with **stable Room ID**, configurable stage templates, schedule, budget, tasks, assignments, change orders, 3D node mapping; engineer-scoped read APIs (ENG §4–7, §9 backend side)                                                                                                                                                                                                   |
| 07    | `projects` part 2: stage state machine (Assigned, In Progress, Blocked, Submitted, Changes Requested, Approved, Rejected), checklists + mandatory-requirement gate, 7 site-report types, typed measurements, photos, versioned submissions, review/approve/reject/changes, formal reopen, issues & rework, drawings with versions, work history; progress calculation from approved stages only. ERP §7, ENG §8, 10–15, 17, 20                                            |
| 08    | `procurement`: purchase requests (engineer-created), review, supplier quote comparison, approval by financial limits, invoices/receipts, expense linking project/room/stage. ERP §5, ENG §16. **No inventory**                                                                                                                                                                                                                                                            |
| 09    | `finance`: chart of accounts, GL, double-entry journal, AR/AP, invoices, collections, payments, supplier accounts, project cost, P&L, cash flow, financial audit trail, ETA e-invoice **adapter interface**, customer-visible financial projection (CUS §4). ERP §6                                                                                                                                                                                                       |
| 10    | `support`: tickets + SLA + escalation + messages + attachments; handover (readiness approval, checklist, defects, customer acceptance, e-sign decision); warranty; maintenance requests/visits; appointments with conflict prevention. ERP §8, CUS §6, 7, 8, 10                                                                                                                                                                                                           |
| 11    | **Engineer App** — all 22 sections of ENG, fully implemented UI, online-only, idempotent writes, resumable photo upload with retry (no offline queue)                                                                                                                                                                                                                                                                                                                     |
| 12    | **Customer App** — Sign up, Login, Explore, Contract Request, all 13 sections fully implemented UI, online-only (blocking no-connection state, no persisted offline cache), 3D viewer (decide format, expected glTF/GLB), activity timeline projection, notifications, i18n AR/EN                                                                                                                                                                                         |
| 13    | `reporting`: read models fed by events; ERP dashboard blocks 1–8 (executive, financial, projects, HR, sales/customers, approvals center, alerts/risks, executive reports + export by permission)                                                                                                                                                                                                                                                                          |
| 14    | Hardening: threat model review, pen-test checklist, rate limiting, load tests (k6 in CI against staging), backup/restore drill, full observability, dependency/secret scanning enforcement, PDPL review, accessibility                                                                                                                                                                                                                                                    |
| 15    | Staging/prod infra (IaC), release pipeline (staging auto, production manual-approval, rollback), store submissions (EAS Build/Submit), runbooks, on-call, go-live checklist. **UAT + pilot + training + data-migration cutover (§2.5 #6)**. Owner-dependent items (Apple/Google developer accounts, domain, cloud account, SMS/e-sign/ETA provider contracts) are listed as external blockers, not faked                                                                  |

The ERP web UI for each module is built **inside** that module's phase (vertical slices), not in a separate UI phase.

**§2.5 ownership map (obligations added to the phase files and their acceptance criteria):**

| §2.5 item                                                  | Phase(s)                                                                                      |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1 Crash reporting                                          | P0 (wiring in all 3 apps + services, source-map upload in CI), P14 (alerts/runbooks)          |
| 2 Force-update, API lifecycle, EAS Update                  | P0 (`/v1/app-config` + client gate skeleton), P11/P12 (screens), P15 (policy runbook)         |
| 3 Store compliance, account deletion, consent, retention   | P1 (consent + deletion workflow backend), P12 (UI + store assets), P14 (PDPL review)          |
| 4 Seed & data migration                                    | P0 (synthetic seed tool), P03 (employees import), P04 (customers/leads import), P15 (cutover) |
| 5 Feature flags                                            | P0 (mechanism), P03 (attendance/leave), P05/P09 (provider adapters), P15 (rollout)            |
| 6 UAT & pilot                                              | P15                                                                                           |
| 7 Arabic PDF                                               | P02 (`media` renderer + visual regression), then every phase that emits PDFs                  |
| 8 Arabic search                                            | P01 (normaliser in contracts + SQL function), P04/P06/P10 (search endpoints/UI)               |
| 9 Egypt-specific rules (phone, national ID, VAT, rounding) | P0 (money/phone utilities), P01 (field encryption), P09 (VAT/rounding)                        |
| 10 Key management                                          | P01 (identity keys/JWKS rotation), P14 (rotation drill), P15 (runbook)                        |
| 11 Performance budgets                                     | P0 (CI jobs + baseline budgets), each UI phase keeps them green, P14 (k6 + final budgets)     |
| 12 Product analytics (GA4)                                 | P12 (consent, events, tests), P14 (PDPL review), P15 (Firebase production project)            |

### 3.3 ADR list (write all 21; status `Accepted` or `Proposed`; each has Context, Decision, Alternatives, Consequences)

0001 Monorepo (pnpm+Turborepo) · 0002 Microservice boundaries & rollout order · 0003 NestJS+Fastify+TS · 0004 DB-per-service, Drizzle, UUIDv7 ids, `tenant_id` on every business table · 0005 Tenancy model (default: single-tenant deployment, tenant-ready schema; marked **pending owner**) · 0006 AuthN (own identity-service, JWT+JWKS, refresh rotation, no NextAuth) · 0007 AuthZ (RBAC + assignment scoping enforced in backend via shared policy lib) · 0008 Messaging (RabbitMQ + outbox) · 0009 API style (REST, OpenAPI, Zod, RFC 9457 problem+json, cursor pagination, `Idempotency-Key`, ETag/`If-Match`) · 0010 File storage (S3-compatible, signed URLs) · 0011 Mobile (Expo, Expo Router, NativeWind, EAS, online-only) · 0012 Web (Next.js App Router, Tailwind, TanStack Query, RTL) · 0013 Money & accounting (integer minor units or `numeric(19,4)`, double-entry invariants) · 0014 i18n/RTL (ar default, en) · 0015 Observability (OTel, pino, correlation id) · 0016 CI/CD (GitHub Actions, turbo caching, environments, SHA-pinned actions) · **0017 Five-layer architecture and dependency enforcement (§2.1)** · **0018 Verification model: Claude runs checks locally, CI is the final gate, residual-risk mitigations (§0.4)** · **0019 Mobile versioning, force-update, API deprecation and EAS Update policy (§2.5 #2)** · **0020 Feature flags (§2.5 #5)** · **0021 Key management: JWT signing keys, field-level encryption, national-ID handling (§2.5 #9–10)**.

### 3.4 Architecture docs — minimum content

- `ARCHITECTURE.md`: principles, C4 context + container diagrams (Mermaid), request flow, sync vs async rules, failure handling, summary of ADRs.
- `LAYERS.md`: §2.1 in full — the 5 layers, import rules, worked request, cross-cutting concern placement, enforcement config.
- `SERVICES.md`: table per service — responsibility, owned data, public API groups, events published/consumed, phase introduced, merge/split notes.
- `DATA.md`: ids, timestamps (UTC, `timestamptz`), money, soft-delete vs append-only policy, audit columns, naming, indexing rules, migration policy (expand/contract), high-level ERD (Mermaid) per service.
- `SECURITY.md`: STRIDE summary per product, token lifetimes, session/device model, authorization model, file access, secrets, rate limiting, PII handling (Egypt PDPL Law 151/2020 — flag "verify with counsel"), OWASP ASVS L2 target, the §0.3 bar, audit requirements.
- `API_STANDARDS.md`: URL conventions `/v1/...`, errors catalog, pagination, filtering, idempotency, optimistic concurrency, rate-limit headers, OpenAPI → generated `packages/api-client`.
- `EVENTS.md`: exchange/queue topology, envelope (`id, type, version, occurredAt, tenantId, actor, correlationId, payload`), naming, versioning, outbox, DLQ/retry, initial event catalog.
- `DOMAIN_RULES.md`: every cross-cutting invariant from section 1 + state machines (stage, purchase request, ticket, appointment, quote/contract, account states, handover) as Mermaid diagrams.
- `FRONTEND.md`: web + mobile architecture, design tokens and the restyle contract (§2.2), RTL rules, component strategy, auth handling, error/loading states, accessibility, mobile-specific (secure storage, camera/upload, deep links, push).
- `DEVOPS.md`: environments (local/CI/staging/prod), pipelines, Docker strategy, migrations in deploy, secrets, backups/RPO/RTO, version table (§0.2), cost notes. Hosting undecided — design container-portable, list options as an open decision.
- `TESTING.md`: pyramid, tools, coverage gates, contract tests between services, e2e scope, mobile testing approach, the local-then-CI execution model and its residual risk (§0.4).
- `REPO_STRUCTURE.md`: the tree from section 6 with the purpose of every folder.
- `NFR.md`: availability, latency budgets, scale assumptions (mark every number as an assumption to validate), data retention.

### 3.5 Frontend docs/tokens — minimum content

`FRONTEND.md` must define the token set (color roles, spacing scale, radii, typography incl. Arabic font stack, elevation, motion), where tokens live, the list of shared primitives and their variants, and an explicit "how to restyle" checklist the owner will use after the build.

---

## 4. ROADMAP (`docs/02-roadmap/ROADMAP.md`)

Mermaid `gantt` (relative weeks, no calendar dates) + table: phase, depends on, estimate for a 3–5 engineer team (state assumption), milestone. Milestones: **M1** Platform ready (P0–P2) · **M2** Lead-to-contract (P3–P5) · **M3** Delivery & quality on ERP (P6–P8) · **M4** Money (P9) · **M5** Engineer App beta (P10–P11) · **M6** Customer App beta (P12) · **M7** GA (P13–P15). Include critical path, parallelisation opportunities (e.g. Engineer App vs finance), top 10 project risks with mitigation, and a **recommended MVP cut line** (default: P0–P7 + P11 Engineer App core = first usable release; P8–P10, P12, P13 as following releases), clearly marked as a recommendation for the owner to confirm. State plainly that 16 phases across 3 apps and ~10 services is a multi-month program even for 3–5 engineers.

---

## 5. `GAPS_AND_OPEN_DECISIONS.md` (seed — verify each against the 3 files, add more you find)

Found during review of the requirement files:

1. **Tenancy contradiction:** Customer/Engineer docs mention `tenantId`/"Tenant ID", the ERP doc describes one company. Decide single-tenant vs multi-tenant. Default: `tenant_id` column everywhere from day 1, one tenant deployed. Retrofitting later is very expensive.
2. **Worker / Site Supervisor have no app.** ERP §4/§7 say workers see only their tasks; only Customer and Engineer apps exist. Decide: Engineer App with a restricted role, a third app, or ERP mobile web.
3. **E-signature provider undecided** (ERP §3, CUS Handover).
4. **Egyptian e-invoice (ETA) provider/integration undecided**; needs accounting + tax review.
5. **SMS provider, email provider, push (FCM/APNs via Expo) undecided.**
6. **Online-only mobile apps** are a business risk on poor-connectivity sites. Engineer App: mandated by the requirement; Customer App: owner decision. Implement exactly, but document the risk and mitigation (resumable uploads, clear retry UX, idempotency).
7. **3D model pipeline undefined:** format (glTF/GLB expected), who authors models, Room ID ↔ node mapping process, mobile rendering approach (expo-gl/three vs WebView/model-viewer).
8. **Customer payments are view-only** — no online payment gateway in requirements. Confirm.
9. **Attendance/leave optional** (ERP §1) — confirm scope/feature flag.
10. **Role naming inconsistent** across docs (Engineer / Project Manager, Site Supervisor, Worker/Technician, Procurement / Authorized Buyer, Owner / Super Admin) — Phase 1 produces the canonical matrix.
11. **ERP doc structure defects:** dashboard blocks numbered "9" then "2–8"; empty bullet under HR Attendance data list. Do not edit the source; note the normalized numbering used in TRACEABILITY.md.
12. **"Delegated representative"** in Customer My Account is conditional ("when approved") — out of scope until confirmed.
13. **Contract Request (Customer App) → CRM Lead** integration and **Customer Activation** need an explicit ownership-verification procedure (who verifies, how).
14. **Financial transparency policy** for what customers may see (CUS §4) is referenced but not defined.
15. **Hosting/cloud provider** undecided; **data residency** (Egypt PDPL) unknown.
16. **Execution directive (D5):** the owner runs nothing; Claude runs all checks and tests itself before pushing; CI is the independent final gate, plus staging smoke tests and approval-gated production deploys (ADR-0018). Residual risk: local vs CI environment drift.
17. **Five-layer definition (D4):** confirmed by the owner as UI → API → Business Services → Data Layer → Database (§2.1, ADR-0017). Domain core lives inside Business Services.
18. **Naming/casing:** repo folder `New-Studio-company` vs scope `@neo-studio`; `Docs/` vs `docs/` (Linux CI is case-sensitive).
19. **Requirements are Word files:** conversion to Markdown can lose structure; the `.docx` stays the source of truth, conversions are regenerated on change.
20. **Production prerequisites owned by the owner:** domain, Cloudflare account, cloud/hosting account, Apple Developer + Google Play accounts, SMS/email/e-sign/ETA contracts. Without them P15 cannot complete.
21. **Error-monitoring provider and hosting region** (§2.5 #1): SaaS vs self-hosted under PDPL residency; owner decides.
22. **Legal texts** (privacy policy, Terms, retention schedule, e-contract validity, ETA obligations) need counsel; Claude drafts structure only.
23. **National ID usage:** confirm whether any flow truly requires it; default = do not collect (§2.5 #9).
24. **Pilot scope and UAT participants** (which projects, which staff/customers) are the owner's to choose (§2.5 #6).
25. **MVP cut line** (§4) needs owner confirmation.

Each item: impact, default assumed, owner to decide, blocking phase.

---

## 6. REPO SCAFFOLD (exact layout)

```
.
├─ CLAUDE.md  README.md  package.json  pnpm-workspace.yaml  turbo.json  .npmrc  .nvmrc
├─ .editorconfig  .gitignore  .gitattributes  .prettierrc.json  .prettierignore  cspell.json
├─ eslint.config.mjs  commitlint.config.mjs  .lintstagedrc.json  .dependency-cruiser.cjs  .husky/
├─ .claude/settings.json      # gate hook (§10), committed
├─ .vscode/ (extensions.json, settings.json, launch.json, tasks.json)
├─ .github/ (workflows/{ci.yml, security.yml, release.yml, deploy-staging.yml, deploy-production.yml, outdated.yml}, dependabot.yml, CODEOWNERS, pull_request_template.md, ISSUE_TEMPLATE/)
├─ apps/
│  ├─ erp-web/            # Next.js App Router + Tailwind, RTL-aware, i18n ar/en
│  ├─ customer-mobile/    # Expo + Expo Router + NativeWind, i18n + RTL
│  └─ engineer-mobile/    # same
├─ services/              # every service: src/{api,business,data} + db/ (§2.1)
│  ├─ gateway/            # NestJS+Fastify: /health, readiness; JWT verify, routing, rate limit from P1
│  └─ identity/           # NestJS+Fastify + Drizzle: /health/live, /health/ready (DB check), first migration (outbox + idempotency tables)
├─ packages/
│  ├─ config-typescript/  # tsconfig bases (strict, noUncheckedIndexedAccess, noImplicitOverride)
│  ├─ config-eslint/      # flat-config presets: base, node, nest, next, expo (+ security rules)
│  ├─ contracts/          # Zod: ids, money, pagination, problem+json, shared enums
│  ├─ service-kit/        # Nest bootstrap, zod-validated config, pino logger, request context, problem+json filter, health module, idempotency interceptor, outbox schema+publisher, authz policy lib (from P1), graceful shutdown
│  ├─ i18n/               # ar/en resources + RTL helpers (web+native)
│  ├─ ui-web/             # Tailwind preset/tokens + primitives (restyle point for web)
│  ├─ ui-native/          # NativeWind tokens + primitives (restyle point for mobile)
│  └─ api-client/         # OpenAPI-generated typed client, wired to every existing endpoint
├─ infra/
│  ├─ docker/
│  │  ├─ compose.dev.yml  # postgres, redis, rabbitmq(+management), minio, mailpit — healthchecks, named volumes, init script creating one DB + role per service
│  │  ├─ postgres/init/
│  │  └─ service.Dockerfile   # multi-stage, `turbo prune --docker`, pinned base tag+digest, non-root, HEALTHCHECK, .dockerignore
│  ├─ k8s/                # Kustomize base + overlays/{staging,production} (from P15; skeleton earlier)
│  └─ cloudflare/         # documented edge config (WAF/rate-limit rules, DNS records) as code or docs
├─ tools/                 # Node .mjs: gen-service.mjs, check-env.mjs, wait-for-stack.mjs, check-traceability.mjs, convert-requirements.mjs, phase-gate.mjs
└─ docs/ ...
```

Root scripts (all defined and correct; **run by Claude locally before push and re-run by CI** per §0.4): `dev`, `build`, `lint`, `typecheck`, `test`, `format`, `format:check`, `layers`, `stack:up`, `stack:down`, `stack:logs`, `db:migrate` (per service via turbo), `gen:service`, `doctor`.

Details that commonly break — handle them explicitly:

- pnpm + Expo/Metro in a monorepo: use `node-linker=hoisted` in `.npmrc` if required, or the officially documented Metro monorepo config; `expo-doctor` and `expo export` run in the CI mobile job.
- Pin Node via `.nvmrc` + `engines` + `packageManager` (corepack).
- `turbo.json`: correct `dependsOn`, `outputs`, `inputs`, `env`/`globalEnv`, remote-cache-ready, persistent `dev` tasks.
- ESLint flat config shared via `packages/config-eslint`; Prettier with `prettier-plugin-tailwindcss`.
- TS project references or path-free workspace imports via package `exports`; no relative cross-package imports.
- Services handle SIGTERM gracefully and expose liveness vs readiness separately.
- Every service Dockerfile builds from the repo root context using `turbo prune`.
- Env: validated by Zod at startup; fail fast with a readable message.
- `ui-web`/`erp-web`: `dir="rtl"` driven by locale; logical CSS properties (`ms-*`, `ps-*`, `start/end`), never `ml/pl` for directional spacing. Arabic font (IBM Plex Sans Arabic / Noto Sans Arabic via `next/font`).
- `.vscode/settings.json`: format on save (Prettier), ESLint flat config, workspace TypeScript SDK, Tailwind `classFunctions` for `cn/cva`, files.eol `\n`, cSpell ar+en.
- `docs/api/http/*.http` — REST Client requests for every endpoint that exists (owner can run them against staging).

Wiring proof for Phase 0 ("works" = green CI): `erp-web` home and each Expo app home screen call `gateway /health` through `packages/api-client`, render the result localized (ar default) incl. RTL, and show a clear error state when the gateway is down — covered by Playwright (web, in CI) and component tests (mobile, in CI).

---

## 7. EXECUTION ORDER (strict — every step ends with local checks and tests → commit → push → green CI → status update)

### Stage 1 — Foundation (Phase 0)

**CI rule for Stage 1:** a minimal `ci.yml` is created in Step B. Every later step adds the CI job(s) its own gate needs to that same file (docs, packages, services, apps, ...). Step K consolidates and hardens the pipeline; it does not introduce CI.

**Step A — Preflight.** Report `node -v`, `pnpm -v`, `git --version`, `gh auth status`, git remote (`origin`). Check whether Docker is available in Claude's environment (informational). Normalise `Docs/`→`docs/`, convert the three Word files (§0.5), read them fully, apply the Resume protocol (§0.6 rule 10). Create the task list. _Gate:_ requirement files present and converted; remote + `gh` available (else §0.4 blocker rule).

**Step B — Root skeleton.** `git init` (branch `main`) if needed, root configs, `.vscode`, editor/git files, pnpm workspace + catalog (versions per §0.2), turbo.json,husky/commitlint/lint-staged, `pnpm install --lockfile-only`, the gate files from §10, an initial `CLAUDE.md` (project summary, session protocol and execution policy from §8), and a minimal `.github/workflows/ci.yml` (frozen-lockfile install + `format:check`, SHA-pinned actions, least-privilege `permissions`). _Gate:_ the first CI run on the pushed `main` installs with `--frozen-lockfile` and `format:check` passes; the gate is proven active: create the untracked file `.gate-probe/dirty.txt`, try to `Write` `.gate-probe/docs/05-status/NEXT_ACTION.md`, confirm it is blocked with `GATE BLOCKED`, then delete `.gate-probe/`. If the write succeeds, delete it and stop: the owner must start a new session so the hook loads.

**Step C — Requirement analysis docs.** `GAPS_AND_OPEN_DECISIONS.md`, `GLOSSARY.md`, `TRACEABILITY.md`, plus `tools/check-traceability.mjs` which extracts every heading from the 3 converted files and fails if any is missing from TRACEABILITY.md. _Gate:_ the script passes in CI (100% of headings mapped to a phase).

**Step D — ADRs + architecture docs** (§3.3, §3.4, §3.5). _Gate:_ CI docs job: all 21 ADRs and 13 architecture files exist, no empty sections, Mermaid blocks parse (`@mermaid-js/mermaid-cli` or `mermaid.parse` in CI).

**Step E — Phases + roadmap.** All 16 phase files per the template; ROADMAP. _Gate:_ CI docs job: every phase has every template heading; ≥1 acceptance criterion per in-scope bullet; traceability still 100%.

**Step F — Status + CLAUDE.md.** See §8 (complete the `CLAUDE.md` started in Step B). _Gate:_ `CLAUDE.md` ≤ ~200 lines and every `docs/` path it mentions exists (checked by a CI script). Paths and commands for code (`apps/`, `packages/`, `services/`, root scripts) are not checked yet; that check is enabled in Step L.

**Step G — Shared packages** (config-typescript, config-eslint, contracts, service-kit, i18n, ui-web, ui-native, api-client). Unit tests written for contracts (money, pagination, problem+json) and service-kit (config validation, request context, problem filter, idempotency). _Gate:_ CI `lint typecheck test build` for `./packages/*` green.

**Step H — Services** (`gateway`, `identity`, layered folders) + `gen-service.mjs` + layer rules. _Gate:_ CI builds both, runs integration tests against Postgres service container (`/health/live`, `/health/ready`), `layers` job green, generator test creates a throwaway service in CI that typechecks and builds.

**Step I — Infra.** `compose.dev.yml`, Postgres init, Dockerfile, `stack:*` scripts, `db:migrate`, k8s skeleton. _Gate (CI only):_ docker build job for gateway + identity succeeds; compose stack comes up healthy in CI; migrations apply to a real Postgres in CI; containers answer `/health/ready` 200.

**Step J — Apps** (`erp-web`, `customer-mobile`, `engineer-mobile`) per §2.2. _Gate (CI):_ `next build` OK; `expo-doctor` clean and `expo export` OK for both; typecheck/lint green; Playwright smoke test for `erp-web` home (RTL + error state) passes headless.

**Step K — CI/CD & security.** `ci.yml` (frozen-lockfile install, turbo lint/typecheck/test/build, integration with Postgres/Redis/RabbitMQ services + migrations, docker build, mobile job, layers job, docs job, concurrency cancel, least-privilege `permissions`, SHA-pinned actions, performance-budget jobs per §2.5 #11, PDF visual-regression and Arabic-normaliser parity jobs once those exist), `security.yml` (CodeQL, gitleaks, Trivy, `pnpm audit`), Dependabot, CODEOWNERS, PR/issue templates. _Gate:_ `actionlint` in CI passes; all workflows green on `main`.

**Step L — Foundation verification.** A fresh-checkout CI run from scratch (no caches) is green. Enable the full `CLAUDE.md` check in CI: every path, root script and command it mentions must now exist. Fill CURRENT_STATUS.md verified/not-verified table with run URLs. Phase 0 must pass the full §0.7 phase gate (acceptance table, two green CI runs, review agent). Tag `v0.0.0-foundation`. Set NEXT_ACTION.md to Phase 1 step 1.1.

### Stage 2 — Phase loop (Phases 1 → 15)

For each phase N in order, until P15 is `Done`:

1. Read `PHASE-NN-*.md`, the referenced requirement sections (`.md` conversions) and the relevant architecture docs. If the phase file is wrong or stale, fix the doc first (and TRACEABILITY) in its own commit.
2. For each step `N.k`: implement all 5 layers it touches (L5 migration + L3 domain/use cases first, then L4 repositories, L2 API, then L1 UI), **including tests and migrations** (expand/contract), OpenAPI, regenerated `api-client`, `.http` files, i18n keys (ar+en), and the UI for that slice (ERP and/or mobile as the phase states).
3. Authorization tests are mandatory for every endpoint, including negative cases (other customer's resource, unassigned engineer, wrong tenant, expired/rotated token).
4. Follow the §0.8 order for every step (tests and fresh-context review included). Update both status files after each step; one commit per coherent step, plus its status commit.
5. Phase exit (all must hold, together with the full §0.7 phase gate): acceptance criteria all checked with a test or CI evidence reference; CI green on the final commit; docs/ADRs updated; no stub left unlisted; security bar §0.3 re-audited for the phase's code (the last step of every phase is a self-review against §0.3 and the layer rules); tag `phase-NN-done`; `CURRENT_STATUS.md` updated; `NEXT_ACTION.md` points to the next phase's step 1.
6. Do not start phase N+1 if phase N has any red/unlisted item. Phases that depend on owner decisions use the documented default behind an adapter/feature flag and are listed as pending, never blocked silently.

**Phase 14 additions:** threat-model review against STRIDE docs, authz matrix test sweep, k6 load tests in CI against staging, restore drill executed in staging CI job, OTel traces/metrics/logs wired and dashboards-as-code, accessibility checks (axe in Playwright).

**Phase 15 / Production readiness (must exist before GA):** multi-stage promotion (staging auto-deploy on `main`, production by manual approval on a protected GitHub Environment), image signing + provenance + SBOM, migrations run as a gated pre-deploy job with expand/contract discipline, health-check-gated rollout with automatic rollback, backup schedule + tested restore (RPO/RTO documented), Cloudflare WAF/rate-limit/TLS-strict config, secrets via the environment/secret manager, EAS production profiles for both mobile apps, runbooks (incident, rollback, key rotation, DB restore), go-live checklist. Anything requiring owner accounts/contracts is a listed external blocker with the exact steps for the owner.

---

## 8. STATUS FILES AND `CLAUDE.md` SPEC

### `docs/05-status/CURRENT_STATUS.md`

Header with last-updated (UTC) and current phase/step · phase progress table (P00–P15: Not started / In progress / Done / Blocked, with % and date) · **Verified** table (gate, workflow/command, CI run URL, commit SHA, result, date) · **Not verified** list with reason · Known issues · Decisions pending owner confirmation (link to GAPS file) · Additions beyond declared stack · Version table pointer · Change log (append-only, newest first).

### `docs/05-status/NEXT_ACTION.md`

Updated only when the §0.8 gate passes. Exactly ONE next action: phase + step id, goal, exact files/areas to touch (by layer), commands (local checks, `git`, `gh`), CI workflow expected green, acceptance criteria, what NOT to do, and "after this → next step id". Rewritten (not appended) after every completed step.

### `CLAUDE.md` (repo root, ≤ ~200 lines, imperative, no fluff)

Sections: Project in 5 lines · Stack · **The 5 layers and import rules** · Repo map (one line per top folder) · Commands (the exact root scripts, marked "CI-executed") · **Session protocol** (1. read `BOOTSTRAP_PROMPT.md` §0 and §7, then `docs/05-status/CURRENT_STATUS.md` and `NEXT_ACTION.md`; 2. work only on NEXT_ACTION; 3. checks and tests → fresh-context review → commit → push → watch CI green; 4. update both status files; 5. commit → push → CI green) · **Execution policy** (the owner runs nothing; Claude runs tests/builds itself before every push; CI is the final gate; if something cannot run locally, mark NOT VERIFIED LOCALLY and rely on CI) · Coding standards (strict TS, no `any`, Zod at boundaries, problem+json errors, money rules, UTC, logical CSS properties, design tokens only, no cross-package relative imports, no cross-service DB access) · **Non-negotiable domain rules** (§1 list) · Security rules (§0.3 condensed; national ID encrypted/masked/never logged, keys only via key manager; backend-enforced authz on every endpoint, resource ownership checks, signed URLs, no secrets in repo, audit append-only) · Testing rules (every endpoint has authz tests incl. negative cases) · Definition of done (the §0.8 hard gate and §0.7 phase gate, stated in full; CI green on lint+typecheck+test+build+layers+security, docs updated, ADR if a decision changed, status files updated) · Pointers to docs (architecture, phases, ADR, requirements) · Things that must never be done (§0.3 + §0.6).

---

## 9. REPORTS TO THE OWNER (Egyptian Arabic, terse)

At the end of every session (and at each phase exit) report:

1. شجرة `docs/` (أول مرة بس) أو الملفات اللي اتغيرت.
2. جدول: كل gate → verified (رابط CI run) / NOT VERIFIED + السبب.
3. الإضافات اللي ضفتها برا الـ stack بتاعي.
4. أهم 5 مخاطر/قرارات محتاجة رد مني (من GAPS)، ومعاها اللي محتاجه مني من حسابات خارجية (دومين، Apple/Google، SMS، إلخ).
5. الأمر الجاي بالظبط (محتوى NEXT_ACTION.md).

No recap of steps. No marketing language.

---

## 10. GATE FILES (create in Step B with exactly this content; Prettier reformatting is the only allowed change)

`tools/phase-gate.mjs`

```js
#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const block = (reason) => {
  process.stderr.write(`GATE BLOCKED: ${reason}\n`);
  process.exit(2);
};

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = String(input.tool_input?.file_path ?? "").replaceAll("\\", "/");
  if (!file.endsWith("docs/05-status/NEXT_ACTION.md")) process.exit(0);

  const cwd = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const run = (cmd, args) => execFileSync(cmd, args, { cwd, encoding: "utf8" }).trimEnd();

  const dirty = run("git", ["status", "--porcelain", "-uall"])
    .split("\n")
    .filter((line) => line && !line.slice(3).startsWith("docs/05-status/"));
  if (dirty.length > 0) block(`uncommitted changes:\n${dirty.join("\n")}`);

  const head = run("git", ["rev-parse", "HEAD"]);
  if (head !== run("git", ["rev-parse", "@{u}"])) block("HEAD is not pushed.");

  const list = (extra) =>
    JSON.parse(
      run("gh", [
        "run",
        "list",
        "--commit",
        head,
        "--limit",
        "100",
        "--json",
        "name,status,conclusion",
        ...extra,
      ]),
    );

  const bad = list([]).filter(
    (r) => r.status !== "completed" || !["success", "skipped"].includes(r.conclusion),
  );
  if (bad.length > 0) {
    block(bad.map((r) => `${r.name}: ${r.status}/${r.conclusion || "pending"}`).join(", "));
  }
  if (!list(["--workflow", "ci.yml"]).some((r) => r.conclusion === "success")) {
    block(`no successful ci.yml run for ${head}.`);
  }
} catch (error) {
  block(`gate could not verify: ${error.message}`);
}
```

`.claude/settings.json` (merge into the existing file if there is one)

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PROJECT_DIR}/tools/phase-gate.mjs"],
            "timeout": 60
          }
        ]
      }
    ]
  }
}
```
