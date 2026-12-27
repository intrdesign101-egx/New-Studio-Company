# Roadmap

## Overview

The Neo-Studio Platform roadmap covers Phases P00–P15 across Stage 1 (Foundation). Phases run sequentially where dependencies require it, with parallelisation where safe. The plan targets MVP (P00–P07 + P11 Engineer App core) first, followed by the customer app and remaining phases.

## Mermaid Gantt (relative weeks)

```mermaid
gantt
    title Neo-Studio Platform — Stage 1 Foundation (relative weeks)
    dateFormat  W-W
    axisFormat %w/%W
    tickInterval 1week

    section Foundation
    P00 Foundation                        :a1, w1, 2w
    P01 Identity, Access & Tenancy        :a2, after a1, 3w

    section Platform services
    P02 Platform Services                 :a3, after a1, after a2, 2w

    section Core business
    P03 HR & Organization                 :a4, after a1, after a2, 2w
    P04 CRM & Sales                       :a5, after a1, after a2, after a4, 3w
    P05 Quotations & Contracts            :a6, after a1, after a2, after a4, after a5, 3w
    P06 Projects, Properties & Units      :a7, after a1, after a2, after a4, after a5, after a6, 3w
    P07 Engineering & Quality             :a8, after a1, after a4, after a7, 3w
    P08 Procurement                       :a9, after a1, after a2, after a4, after a7, 2w
    P09 Finance & Accounting              :a10, after a1, after a2, after a7, after a9, 3w
    P10 Support, Warranty & Appointments  :a11, after a1, after a2, after a4, after a7, 2w

    section Mobile apps
    P11 Engineer App                      :a12, after a1, after a2, after a7, after a8, 4w
    P12 Customer App                      :a13, after a1, after a2, after a6, after a7, 4w

    section Platform hardening
    P13 Executive Dashboard & Reporting   :a14, after a1, after a2, after a7, after a9, after a10, after a11, 2w
    P14 Hardening, Observability & Security :a15, after a1, after a2, after a3, after a4, after a5, after a6, after a7, after a8, after a9, after a10, after a11, after a12, after a13, after a14, 2w
    P15 Release Operations                :a16, after a1, after a2, after a14, after a15, 2w

    section Milestones
    M1 Identity ready                     :milestone, m1, after a2, 0d
    M2 Core ERP ready                     :milestone, m2, after a10, 0d
    M3 Engineer App MVP                   :milestone, m3, after a12, 0d
    M4 Customer App MVP                   :milestone, m4, after a13, 0d
    M5 Platform complete                  :milestone, m5, after a11, 0d
    M6 Hardening complete                 :milestone, m6, after a15, 0d
    M7 Release ready                      :milestone, m7, after a16, 0d
```

## Phase / depends-on / estimate table

| Phase                                   | Depends on                                                           | Estimate | Focus                                                          |
| --------------------------------------- | -------------------------------------------------------------------- | -------- | -------------------------------------------------------------- |
| P00 Foundation                          | —                                                                    | 2w       | Monorepo, CI/CD, Docker dev stack, security foundations        |
| P01 Identity, Access & Tenancy          | P00                                                                  | 3w       | Identity service, JWT, Argon2id, tenancy, RBAC                 |
| P02 Platform Services                   | P00, P01                                                             | 2w       | Gateway, notifications, media, RabbitMQ, Redis                 |
| P03 HR & Organization                   | P00, P01                                                             | 2w       | Org service, employees, departments                            |
| P04 CRM & Sales                         | P00, P01, P03                                                        | 3w       | Leads, customers, pipeline, commission                         |
| P05 Quotations & Contracts              | P00, P01, P03, P04                                                   | 3w       | Quotes, contracts, e-signature adapter interface               |
| P06 Projects, Properties & Units        | P00, P01, P03, P04, P05                                              | 3w       | Projects from approved contract, properties, units, rooms      |
| P07 Engineering & Quality               | P00, P03, P06                                                        | 3w       | Stage state machine, site reports, measurements, submissions   |
| P08 Procurement                         | P00, P01, P03, P06                                                   | 2w       | Purchase requests, suppliers, purchase orders                  |
| P09 Finance & Accounting                | P00, P01, P06, P08                                                   | 3w       | Double-entry bookkeeping, journal entries, GL, AP/AR           |
| P10 Support, Warranty & Appointments    | P00, P01, P03, P06                                                   | 2w       | Support tickets, SLA, warranty, maintenance, appointments      |
| P11 Engineer App                        | P00, P01, P06, P07                                                   | 4w       | Engineer mobile app (online-only)                              |
| P12 Customer App                        | P00, P01, P05, P06                                                   | 4w       | Customer mobile app (online-only)                              |
| P13 Executive Dashboard & Reporting     | P00, P01, P06, P08, P09, P10                                         | 2w       | Reporting service, ERP dashboard, exports                      |
| P14 Hardening, Observability & Security | P00, P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12, P13 | 2w       | Threat model, rate limiting, k6, backup/restore, observability |
| P15 Release Operations                  | P00, P01, P13, P14                                                   | 2w       | IaC, release pipeline, store submissions, runbooks, go-live    |

## Milestones M1–M7

| Milestone             | Trigger      | Meaning                                                                                                       |
| --------------------- | ------------ | ------------------------------------------------------------------------------------------------------------- |
| M1 Identity ready     | P01 complete | Authentication, authorisation, tenancy, RBAC operational                                                      |
| M2 Core ERP ready     | P09 complete | ERP core business processes (HR, CRM, sales, contracts, projects, engineering, procurement, finance) complete |
| M3 Engineer App MVP   | P11 complete | Engineer app core features released to pilot                                                                  |
| M4 Customer App MVP   | P12 complete | Customer app core features released to pilot                                                                  |
| M5 Platform complete  | P10 complete | All business phases complete                                                                                  |
| M6 Hardening complete | P14 complete | Security hardening, observability, load testing, backup/restore complete                                      |
| M7 Release ready      | P15 complete | Production IaC, release pipeline, store submissions, go-live checklist complete                               |

## Critical path

The critical path (longest dependency chain, 27 weeks) is:

P00 → P01 → P03 → P04 → P05 → P06 → P07 → P11 → P14 → P15

Two equal-length chains tie at 27 weeks:

- P00 → P01 → P03 → P04 → P05 → P06 → P08 → P09 → P13 → P14 → P15
- P00 → P01 → P03 → P04 → P05 → P06 → P07 → P12 → P14 → P15

All chains converge on P14 → P15. Delays on any link in any of these chains delay M7 (release ready).

## Parallelisation

- P03 (HR), P04 (CRM), P08 (procurement) can start after P01 in parallel.
- P11 (Engineer App) can start after P01 in parallel with core ERP phases.
- P12 (Customer App) starts after P05 (contracts needed for contract request flow).
- P13 (reporting) starts after P09 (finance data needed for dashboard).
- P14 starts after P12 (customer app surface needs hardening coverage).
- P15 starts after P14.

## Top-10 risks

| #   | Risk                                                | Mitigation                                                                    |
| --- | --------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | Identity service delays block all downstream phases | Start P01 immediately after P00; time-boxed spike on JWT/JWKS                 |
| 2   | Mobile store rejection delays P11/P12               | Early store guideline review; privacy policy and account deletion ready early |
| 3   | Finance double-entry complexity delays P09          | Dedicated finance domain review; negative tests for each rule                 |
| 4   | Load/performance issues surface late                | k6 load tests in P14; performance budgets defined up front                    |
| 5   | Backup/restore untested until prod                  | Restore procedures tested in staging before M7                                |
| 6   | PDPL compliance gaps found late                     | PDPL review in P14; data processing records maintained from P01               |
| 7   | Container security findings block release           | Non-root, pinned digests, no latest tags enforced from P00                    |
| 8   | Cutover/data migration issues                       | Cutover plan in P15; pilot before full cutover                                |
| 9   | Accessibility regressions                           | WCAG 2.1 AA checks in P14; RTL reviewed from P01                              |
| 10  | Dependency/secret leaks in CI                       | gitleaks + pnpm audit in CI from P00; no secrets in code                      |

## MVP cut line

**Default MVP: P00–P07 + P11 Engineer App core**

This includes:

- Foundation, identity/tenancy, platform services
- HR & organization, CRM & sales, quotations & contracts
- Projects/properties/units, engineering & quality
- Engineer mobile app core (online-only, assigned tasks, site reports)

Deferred to post-MVP:

- P08 Procurement, P09 Finance & Accounting
- P10 Support, Warranty & Appointments
- P12 Customer App
- P13–P15 Platform hardening and release operations

The MVP cut line is a recommendation; the product owner may adjust based on pilot feedback and business priority.

## Cutover

Cutover occurs after M7 (release ready). The cutover plan (P15.7) covers: data migration (if any), DNS cutover, post-cutover monitoring, and rollback trigger conditions. A pilot with a limited customer/engineer cohort precedes full cutover.
