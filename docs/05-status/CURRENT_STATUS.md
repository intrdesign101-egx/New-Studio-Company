# Current Status

_Last updated: 2027-01-02_
_Current phase: P00 Foundation. Step G complete and merged; Step H (Services & Gateway) starting._

## Phase Progress Table

| Phase                                    | Status      | %   | Date (UTC) | Notes                                                                            |
| ---------------------------------------- | ----------- | --- | ---------- | -------------------------------------------------------------------------------- |
| P00: Foundation                          | In progress | 88  | 2027-01-02 | Steps A-G complete. Step H (Services & Gateway) starting. Steps I-L not started. |
| P01: Identity, Access & Tenancy          | Not started | 0   | —          | Depends on P00 Step H                                                            |
| P02: Platform Services                   | Not started | 0   | —          | Depends on P01                                                                   |
| P03: HR & Organization                   | Not started | 0   | —          | Depends on P02                                                                   |
| P04: CRM & Sales                         | Not started | 0   | —          | Depends on P02                                                                   |
| P05: Quotations & Contracts              | Not started | 0   | —          | Depends on P02                                                                   |
| P06: Projects, Properties & Units        | Not started | 0   | —          | Depends on P02                                                                   |
| P07: Engineering & Quality               | Not started | 0   | —          | Depends on P02                                                                   |
| P08: Procurement & Suppliers             | Not started | 0   | —          | Depends on P02                                                                   |
| P09: Finance & Accounting                | Not started | 0   | —          | Depends on P02                                                                   |
| P10: Support, Warranty & Maintenance     | Not started | 0   | —          | Depends on P02                                                                   |
| P11: Engineer App                        | Not started | 0   | —          | Depends on P01, P07                                                              |
| P12: Customer App                        | Not started | 0   | —          | Depends on P01, P04, P05, P06, P10                                               |
| P13: Executive Dashboard & Reporting     | Not started | 0   | —          | Depends on P03, P04, P06, P09                                                    |
| P14: Hardening, Observability & Security | Not started | 0   | —          | Depends on P01–P13                                                               |
| P15: Release Operations                  | Not started | 0   | —          | Depends on P00, P14                                                              |

## Verified

| Gate                             | Evidence                                                                                                                                                                                                                                                                     | Commit    | Date       |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------- |
| Steps F-G fixes merged in PR #17 | All 10 workflows success on `c3ca9b6` — CI, code-quality, tests, monorepo-validation, docs-validation, security, sast, secret-scanning, license-compliance (CI run 53280837691). [Actions](https://github.com/intrdesign101-egx/New-Studio-Company/actions/runs/53280837691) | `c3ca9b6` | 2027-01-02 |

## Not Verified

| Item                                        | Reason                                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| Steps F-G fixes                             | Merged in PR #17 (`c3ca9b6`); CI green on `c3ca9b6` — all 10 workflows success.   |
| Fresh-context review of the F-G diff (§0.8) | Done on PR #17 (commit `c3ca9b6`).                                                |
| Identity/Gateway runtime behaviour (Step H) | Step H not started.                                                               |
| gitleaks, Semgrep, Trivy on the H diff      | Not run yet.                                                                      |
| Native primitives on a device or simulator  | Tested with React Native host components mocked; no Expo app exists until Step J. |
| `ui-web` primitives in a browser            | Tested in jsdom only; no web app exists until Step J.                             |

## Deferred Stubs (§0.6 rule 1)

| Item                                                                          | Completed in             |
| ----------------------------------------------------------------------------- | ------------------------ |
| Persistent idempotency store (`IdempotencyStore` port exists, in-memory only) | Step H                   |
| Database outbox repository and RabbitMQ publisher                             | Step H / P02             |
| OpenAPI-generated `api-client` (health endpoints are hand-written)            | P01 (`api-contract.yml`) |
| Security headers, CORS, rate limiting                                         | Step H (gateway)         |
| Framework-specific ESLint rules for Nest, Next and Expo presets               | Step H / Step J          |

## Known Issues

- `.npmrc` still carries settings that pnpm 12 reads from `pnpm-workspace.yaml`.
- `NEXT_ACTION.md` was still stale (still described Step G as COMPLETE and Step H as blocked). Rewritten now, before any Step H work, to the single next step.

## Decisions Pending Owner Confirmation

See `docs/01-phases/GAPS_AND_OPEN_DECISIONS.md`. Also: TRACEABILITY maps the two home dashboards to P13 and the non-contracted user rules to P05, which those phase files do not reference.

## Additions Beyond Declared Stack

- oxlint 1.99.0 (TypeScript linter), gate hook (`tools/phase-gate.mjs`), `packages/integration-tests`.

## Version Table Pointer

See the `pnpm-workspace.yaml` catalog.

## Changelog

- **2027-01-02**: (Steps F-G fixes, branch `fix/steps-f-g`) service-kit: env-string port, readiness probes with 503, shutdown timer, hyphenated idempotency keys, record expiry sweep, `x-correlation-id`, catalogue problem types, Zod body pipe replacing `class-validator`. Added web and native primitives and typed health calls. Aligned React and React Native with Expo SDK 58. Replaced stale status tables; earlier entries below are kept as written, including claims this file no longer repeats.

- **2027-01-01**: (Step G — Fixes) `packages/api-client/src/index.ts` — removed the module-level `BASE_URL = resolveBaseUrl()` so the base URL is resolved per `getApi()` call instead of once at import time; the "falls back to localhost:3000 when no env var is set" test was failing whenever vitest pool leaked a previously-set `NEXT_PUBLIC_BASE_URL` into a fresh module graph (a flake that also reproduced in isolation after a warm run). Fix: resolve inside `getApi()` so each call reflects current env. `packages/api-client/src/index.test.ts` — replaced the `vi.mocked(axios.create)` pattern (which produced an `unbound-method` lint warning) with a `vi.hoisted` `createMock` referenced by the axios factory. All checks green: format:check, lint (15 tasks, 0 warnings/errors), typecheck (13 tasks), build (10 tasks), test (15 tasks, full suite exit 0), layers (0 violations), traceability (83/83), doctor (exit 0). **Committing now; will push and watch CI green on exact SHA.**
- **2027-01-01**: (Step G — Complete) Marked Step G (shared packages) complete on branch `feat/step-g-fixes`, citing PR #13. CI green on exact SHA `6d61fae` — all 9 workflows success (run IDs 53268382522–53268382586): CI, code-quality, tests, monorepo-validation, docs-validation, security, sast, secret-scanning, license-compliance. PR #13 remains open (not merged). Added to `docs/01-phases/GAPS_AND_OPEN_DECISIONS.md` (owner: Step H): 409 idempotency responses must not expose the internal scoped key (`tenantId:userId:method:route:clientKey`); fix in `packages/service-kit/src/idempotency.ts` (`idempotencyConflictProblem` / `idempotencyInProgressProblem`). README.md and `NEXT_ACTION.md` updated to reflect Step G complete and Step H as the next action.

- **2027-01-01**: (Step G — PR #10 fixes) On branch `fix/foundation-gates`: (1) `.dependency-cruiser.json` added `tsPreCompilationDeps: true` — proven by deliberate `import type` violation failing `pnpm layers`; (2) `services/identity/vitest.config.ts` added `coverage.include: ["src/**/*.{ts,tsx}"]`; (3) `packages/contracts` — removed offset `paginate`/`PaginationInput`/`PaginationOutput`; rewrote `paginateCursor` with `atob`/`btoa` + Zod `refine` rejecting malformed/negative/extra-data cursors (tests added); (4) `packages/ui-web/tailwind.config.js` and `packages/ui-native/tailwind.config.js` — neon tokens now include 50 (#ecfeff), 300 cyan (#67e8f9), 400–700; `packages/ui-native/src/index.ts` `neoColors.neon` mirrors all shades; (5) Moved package-import test out of `ui-web` into new `packages/integration-tests/` (5 tests, no build output, build script no-op) so UI package does not depend on service-kit; (6) `docs/04-adr/ADR-0013.md` rewritten — minor units vs numeric(19,4) usage clarified, conversion rules stated, "half-up is domain standard" claim removed, owner sign-off note retained; (7) Resolved 154 vs 83: TRACEABILITY.md extracts 83 headings (16+30+37), not 154; updated CURRENT_STATUS.md verified table and changelog; (8) README.md rewritten to describe only what exists (packages, services/identity), mark apps/services as planned with step; `.env.example` JWT vars aligned with `turbo.json` globalEnv (`JWT_PRIVATE_KEY_PATH`, `JWT_PUBLIC_KEY_PATH`). All local checks green: format:check, lint (15 tasks), typecheck (13 tasks), build (10 tasks), test (15 tasks), layers (0 violations), traceability (83/83), doctor (exit 0). **Committing now, will push and watch CI green on exact SHA.**

- **2026-12-31**: (bd11 #3 — Phase file names) Renamed `docs/01-phases/PHASE-08-procurement.md` → `PHASE-08-procurement-suppliers.md` (`git mv`, content unchanged, only the filename carries the §3 canonical name). Hardened `tools/check-docs.mjs` `checkPhaseFiles()` from loose `/^PHASE-\d{2}-/` + count-only to an exact-name check against the 16-entry `EXPECTED_PHASE_FILES` list, mirroring `checkAdrs()`: missing → error, unexpected/extra/misnamed → error. Added `fail: customFail = fail` injection to keep the checker testable. Added 5 tests in `tools/check-docs.test.mjs` (list=16, canonical name included, missing file reported, unexpected file reported, valid-16 passes). Prettier-clean; `node tools/check-docs.mjs` → "Doc validation passed!"; 92/92 tests pass. **Not committed / not pushed** — awaiting owner approval (bd11 #3 forbids commit/push).

- **2026-12-31**: (Step E fix) Fixed all 16 phase files to match BOOTSTRAP_PROMPT.md §0.3 security rules and ADR-0013 money formatting. Added complete National ID policy (collected only where required; AES-256-GCM encryption; masked by default; dedicated permission; audited; never logged; never in events/analytics; default: do not collect) to PHASE-00, PHASE-02, PHASE-03, PHASE-04, PHASE-05, PHASE-06, PHASE-07, PHASE-08, PHASE-09, PHASE-10, PHASE-11, PHASE-12, PHASE-13, PHASE-14. Added money format references `(integer minor units or numeric(19,4) per ADR-0013; rounding rules in packages/contracts)` to PHASE-04 (commission), PHASE-05 (contract value), PHASE-06 (budget), PHASE-08 (supplier quotes), PHASE-09 (VAT, all decimal fields), PHASE-13 (financial monitoring). PHASE-01 was already fully compliant. All gate checks pass locally (format:check, lint, typecheck, build, traceability, layers, doctor, docs, tests). Ready for CI verification.

- **2026-12-25**: (Fix B) Restored `✅ VERIFIED` status in the table only for criteria proven by CI run URLs. Downgraded others to `—` until integrated into CI.

- **2026-12-25**: (Fix A) Formatted `docs/05-status/` with prettier to resolve CI `format:check` failure. CI run 51751096424 **green** (success).

- **2026-12-25**: Resolved pnpm PATH issue in CI by replacing broken corepack step with `pnpm/action-setup@a7487c7e89a18df4991f7f222e4898a00d66ddda` (v4.1.0) before `setup-node`'s `cache: pnpm`. Push `8bcd1c5` triggered CI run 51744245998 **green** (success).

- **2026-12-25**: Verified `pnpm install --frozen-lockfile` passes locally (lockfile passes supply-chain policies). Node engine warning: wanted `>=24.24.0 <25`, current `26.14.0` — recorded under Known Issues.

- **2026-12-25**: Removed `typescript-eslint` root devDependency; removed `eslint` devDeps from `packages/contracts`, `packages/service-kit`, `services/identity`; changed per-package lint to `oxlint`; narrowed root `eslint.config.mjs` to JS tier only with documented comment referencing ADR-0017. All `pnpm -r lint`/`pnpm build` green.

- **2026-12-25**: Wrote real content to `packages/service-kit/src/index.ts` (`ServiceConfig`, `HealthStatus`, `ProblemDetails`, `problemJson` — fixed TS2540 by restructuring return). Root `eslint.config.mjs` final JS-tier-only config.

- **2026-12-25**: Commit `255fd5b` (chore(phase-00): bootstrap monorepo root, CI gate and toolchain) pushed; CI run 51743018019 FAILED (pnpm not on PATH). Fix commit `1393373` added corepack step; run 51743337161 still FAILED. New fix commit `8bcd1c5` resolved.

- **2026-12-25**: Step B fixes implemented: oxlint pinned, oxlint-tsgolint added, lint configured per-package, eslint restricted to JS tier, vitest installed for service-kit, contracts test script removed, CI.yml updated with lint/typecheck/test/build/commitlint jobs, .nvmrc aligned, Node 26.14.0 documented as known issue.

- **2026-12-25**: (Step C) Completed traceability mapping: created TRACEABILITY.md mapping 83 requirement headings to 9 phases, created GLOSSARY.md with domain-specific terms, created GAPS_AND_OPEN_DECISIONS.md with open decisions matrix, created tools/check-traceability.mjs for CI validation, ran `pnpm traceability` — all 83 requirements mapped successfully.

- **2026-12-25**: (Step C gate) Security workflow `.github/workflows/security.yml` fully green on commit 4bf55d1: all 4 jobs pass (gitleaks, Trivy fs, Semgrep CE, pnpm audit).

- **2026-12-25**: Docs-only task: inserted new `BOOTSTRAP_PROMPT.md` §0.10 "Workflow schedule" after §0.9 — per-concern workflow files (ci.yml, security.yml, release.yml, deploy-staging.yml, deploy-production.yml, outdated.yml, codeql-analysis.yml) with execution order and fail-fast overrides, plus override rules for Stage 1 single-file rule, Step K and §6. No other line in BOOTSTRAP_PROMPT.md edited; no workflow files, code or NEXT_ACTION.md changed.

- **2026-12-26**: (Workflow split, Commit 2) Removed the duplicated `lint`/`typecheck`/`test` jobs from `ci.yml` and the `gitleaks`/`semgrep` jobs from `security.yml`, leaving `ci.yml` = install-and-format, build, commitlint and `security.yml` = trivy-fs, pnpm audit. No job command, timeout, pinned SHA, trigger, permission or concurrency setting changed; the five job bodies were proven byte-identical to their originals before deletion. Restored two checkout SHA comments dropped by the first split commit from `secret-scanning.yml` and `sast.yml`, and corrected the `ci.yml`/`security.yml` header comments. Commit `7495d24` pushed; all 6 workflows green, 10/10 jobs green, on that exact SHA.

- **2026-12-26**: Fixed `tools/check-licenses.mjs` to use `Array.isArray` (was always false, skipping all packages). Added BlueOak-1.0.0 and Python-2.0 to allowlist. Script now collects all violations before failing and prints count of checked packages. Added concurrency group to `license-compliance.yml`. All 8 workflows green on SHA `4c4e270` (run https://github.com/intrdesign101-egx/New-Studio-Company/actions/runs/51913786962).

- **2026-12-26**: (Step D complete) All 21 ADRs (ADR-0001…ADR-0021), 13 architecture docs in `docs/03-architecture/`, `docs/README.md` index, `tools/check-docs.mjs` validator, `.github/workflows/docs-validation.yml` CI job, and `package.json` docs script created, formatted, verified locally, committed as `a1c6aa9` and pushed to `origin/main`. CI green on `a1c6aa9`: all 9 workflows pass (docs-validation run #52009615535 success). Verified table row added for `pnpm docs`.

- **2026-12-27**: (Step E complete) Created all 16 phase files (PHASE-00 through PHASE-15) per §3.1 template, plus ROADMAP.md with Mermaid gantt, milestones M1–M7, phase/depends-on/estimate table, critical path, top-10 risks, and MVP cut line recommendation. All docs formatted with prettier, verified format:check, lint, typecheck, test, build, traceability, layers, doctor, and docs-validation. Committed as `7778263`; all 6 CI workflows green (docs-validation #52023056439; docs-check, license-compliance, security, tests — all green on SHA `7778263`).

- **2026-12-27**: Created `docs/05-status/coverage-tables.md` — per-phase coverage tables mapping §3.2 phase scope (16 entries across Phases 00–15), §2.5 production-readiness (12 items), and 83 requirement headings (grouped into 51 headings in TRACEABILITY.md) to their corresponding phase file locations. Includes overview tables (§3.2 Phase Scope vs Phase Files, §2.5 Production-Readiness vs Phase Files, TRACEABILITY vs Phase Files) and per-phase detailed coverage for PHASE-00 through PHASE-13. Verified: format:check, lint, typecheck, test, build, traceability, layers, doctor, and docs-validation all pass.

- **2026-12-29**: Fixed defect F4 in `docs/05-status/coverage-tables.md` — populated acceptance criteria counts for all phases 02–11 and 14–15 in the §3.2 Phase Scope overview table, matching §3.2 in-scope bullets (PHASE-02: 7, PHASE-03: 8, PHASE-04: 7, PHASE-05: 8, PHASE-06: 8, PHASE-07: 5, PHASE-08: 7, PHASE-09: 10, PHASE-10: 7, PHASE-11: 7, PHASE-14: 12, PHASE-15: 11). Updated Coverage Summary: 16/16 phase files now have acceptance criteria counts matching in-scope bullets, 0 partially covered. Updated Next Steps section accordingly. F1–F4 all resolved.

- **2026-12-31**: (Step E verification) Applied 9 fixes from fresh-context review of all 16 phase files against BOOTSTRAP_PROMPT §0.3 and ADR-0013: removed gateway Drizzle contradiction (PHASE-02), corrected `@neo-studio/*` → `@neo-studio/auth`/`identity` filter names (PHASE-01, PHASE-00), removed duplicate `--filter=media` from PHASE-02 test command, changed `decimal` → `numeric(19,4)` for COMMISSION.amount (PHASE-04) and KPI_SNAPSHOT.value (PHASE-13) per ADR-0013, clarified "visible costs" → "customer-visible costs per contract (never internal expenses or company profit)" (PHASE-09), adjusted health-check dependencies (PHASE-01 PostgreSQL/db migrations, PHASE-02 RabbitMQ), and reformatted PHASE-00 for Prettier. Committed as `16fa081`; CI green on exact SHA `16fa081` (all 10 jobs success: runs 52883458071–52883458171). Gate fully satisfied: Step E complete, no remaining errors.

- **2026-12-29**: (Step F) Removed duplicated verified-table rows from `docs/05-status/CURRENT_STATUS.md` (rows 23–39 repeated rows 7–22 verbatim). Removed misleading "Step F/G/H complete" notes from lint/typecheck/build/test rows — Step F is the current step and not yet green on CI. All gate checks pass locally (format:check, lint, typecheck, build, traceability, doctor, docs, layers) and CI green on SHA `f390da9` (all 9 workflows success). Committed as `f390da9` and pushed to `origin/main`.
