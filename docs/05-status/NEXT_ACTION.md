# Next Action

## Step D — ADRs + Architecture Docs ✅ COMPLETE

**Goal**: Create all 21 ADRs (ADR-0001…ADR-0021), 13 architecture specification docs in `docs/03-architecture/`, update `docs/README.md` index, create `tools/check-docs.mjs` validator, add `.github/workflows/docs-validation.yml` CI job, add `docs` script to `package.json`, then run full verification suite and commit/push.

**What was done**:

1. ✅ All 21 ADRs created (`docs/04-adr/ADR-0001.md`…`ADR-0021.md`) with Context, Decision, Alternatives, Consequences sections.
2. ✅ 13 architecture docs created: `ARCHITECTURE.md`, `LAYERS.md`, `SERVICES.md`, `DATA.md`, `SECURITY.md`, `API_STANDARDS.md`, `EVENTS.md`, `DOMAIN_RULES.md`, `FRONTEND.md`, `DEVOPS.md`, `TESTING.md`, `REPO_STRUCTURE.md`, `NFR.md`.
3. ✅ `docs/README.md` central documentation index updated.
4. ✅ `tools/check-docs.mjs` validator — checks all 13 architecture docs + 22 ADRs exist and are non-empty; checks Mermaid blocks parse.
5. ✅ `.github/workflows/docs-validation.yml` CI job — runs `node tools/check-docs.mjs` on push/PR to main, SHA-pinned actions.
6. ✅ `package.json` `"docs": "node tools/check-docs.mjs"` script added.
7. ✅ All files formatted with Prettier; `pnpm docs`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm layers`, `pnpm traceability`, `pnpm doctor` all pass.
8. ✅ Committed as `a1c6aa9` (docs: add all Step D architecture docs and ADRs), pushed to `origin/main`.
9. ✅ CI green on `a1c6aa9`: all 9 workflows pass (docs-validation run #52009615535 success).

**Gate**: CI docs job green on `a1c6aa9`. Tree committed pushed green on SHA `90fdf06` (Step E coverage-tables F4 fix + Step F preparations). Verified table row added to CURRENT_STATUS.md for `pnpm docs` (run #52009615535).

## Step E — Phases + Roadmap ✅ COMPLETE

**Goal**: Create all 16 phase files (`docs/01-phases/PHASE-00.md`…`PHASE-15.md`) per the §3.1 template, plus `docs/02-roadmap/ROADMAP.md` with Mermaid gantt + milestone table.

**What was done**:

1. ✅ PHASE-00-foundation.md — Monorepo, tooling, CI, Docker dev stack, service template, gateway + identity skeletons, erp-web + 2 Expo apps shells, shared packages, design-token system, docs.
2. ✅ PHASE-01-identity-access-tenancy.md — Identity service: accounts, sessions, MFA hook, tenant model, role × permission matrix, assignment-scoped authz, audit log, gateway JWT verify.
3. ✅ PHASE-02-platform-services.md — Media, notifications, approvals engine, outbox/event bus, idempotency, audit infrastructure.
4. ✅ PHASE-03-hr-organization.md — Org service: employees, departments, managers, skills, assignments, leave/attendance (feature-flagged).
5. ✅ PHASE-04-crm-sales.md — Sales part 1: leads, customers, pipeline, commission, inbound lead from Customer App contract request.
6. ✅ PHASE-05-quotations-contracts.md — Sales part 2: quotes, contracts, e-signature adapter interface, contract↔project↔units link, Customer Activation.
7. ✅ PHASE-06-projects-properties-units.md — Projects part 1: projects from approved contract, properties, units, rooms (stable Room ID), stage templates, schedule, budget, tasks, change orders, 3D node mapping.
8. ✅ PHASE-07-engineering-quality.md — Projects part 2: stage state machine, checklists, 7 site-report types, measurements, photos, versioned submissions, review/approve/reject/reopen, issues & rework, drawings, progress from approved stages only.
9. ✅ PHASE-08-procurement.md — Procurement: purchase requests, supplier quotes, approval by financial limits, invoices/receipts, expense linking. No inventory.
10. ✅ PHASE-09-finance-accounting.md — Finance: chart of accounts, GL, double-entry journal, AR/AP, invoices, payments, project cost, P&L, cash flow, ETA e-invoice adapter interface.
11. ✅ PHASE-10-support-warranty-maintenance-appointments.md — Support: tickets, SLA, escalation, handover, warranty, maintenance, appointments.
12. ✅ PHASE-11-engineer-app.md — Engineer App: all 22 ENG sections, online-only, idempotent writes, resumable photo upload.
13. ✅ PHASE-12-customer-app.md — Customer App: Sign up, Login, Explore, Contract Request, all 13 sections, online-only, 3D viewer, activity timeline, notifications, i18n AR/EN.
14. ✅ PHASE-13-executive-dashboard-reporting.md — Reporting: read models, ERP dashboard blocks 1–8, export by permission.
15. ✅ PHASE-14-hardening-observability-security.md — Threat model, pen-test checklist, rate limiting, k6 load tests, backup/restore, observability, dependency/secret scanning, PDPL review, accessibility.
16. ✅ PHASE-15-release-operations.md — Staging/prod IaC, release pipeline, store submissions, runbooks, go-live checklist, UAT + pilot + cutover.
17. ✅ ROADMAP.md — Mermaid gantt (relative weeks), phase/depends-on/estimate table, milestones M1–M7, critical path, parallelisation, top-10 risks, MVP cut line recommendation.

**Each phase file headings** (§3.1, same order): Status · Goal · In scope · Out of scope · Requirement references · Depends on · Layer impact (L1–L5) · Backend deliverables · Data model (Mermaid stateDiagram-v2) · Web deliverables · Mobile deliverables · Security & authorization rules · Test plan · Acceptance criteria · Risks & open decisions · Definition of done · Step breakdown.

**Gate** (CI docs job): every phase has every template heading; ≥1 acceptance criterion per in-scope bullet; traceability still 100%.

**Commands**: `node tools/check-docs.mjs` (preflight), `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm traceability`, `pnpm doctor`, then `git add`, `git commit` (Conventional Commits), `git push origin main`, watch CI green.

**After this → Step F**: Status + CLAUDE.md (§8), gate check that every `docs/` path CLAUDE.md mentions exists.

## Step F — Status + CLAUDE.md (§8)

**Goal**: Update `docs/05-status/CURRENT_STATUS.md` changelog and `CLAUDE.md` (§8 pointers) with verified state after Step E; run final gate checks; commit and push.

**What needs doing**:

- Verify `CURRENT_STATUS.md` changelog and verified table reflect Step E completion (done above).
- Verify `CLAUDE.md` pointers (requirements, phases, ADRs, tools, commands) remain accurate after Step E additions.
- Run gate checks: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm traceability`, `pnpm doctor`, `pnpm docs`, `pnpm layers`.
- Confirm `docs/05-status/NEXT_ACTION.md` points to Step F.
- Commit and push Step F state; watch CI green.

**Gate**: CI docs green; all checks pass on exact SHA.
