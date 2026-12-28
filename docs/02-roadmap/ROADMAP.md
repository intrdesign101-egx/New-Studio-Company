# Roadmap

## Overview

The Neo-Studio Platform roadmap covers Phases P00–P15 across Stage 1 (Foundation). Phases run sequentially where dependencies require it, with parallelisation where safe. The plan targets MVP (P00–P07 + P11 Engineer App core) first, followed by the customer app and remaining phases.

### Team assumption

3–5 engineers, multi-month program.

## Mermaid Gantt (fixed render date)

```mermaid
gantt
    title Neo-Studio Platform — Stage 1 Foundation (fixed render date 2024-01-07)
    dateFormat  YYYY-MM-DD
    axisFormat %w/%W
    tickInterval 1week

    section Foundation
    P00 Foundation                        :a1, 2024-01-07, 2w
    P01 Identity, Access & Tenancy        :a2, after a1, 3w

    section Platform services
    P02 Platform Services                 :a3, after a1 a2, 2w

    section Core business
    P03 HR & Organization                 :a4, after a1 a2, 2w
    P04 CRM & Sales                       :a5, after a1 a2 a4, 3w
    P05 Quotations & Contracts            :a6, after a1 a2 a4 a5, 3w
    P06 Projects, Properties & Units      :a7, after a1 a2 a4 a5 a6, 3w
    P07 Engineering & Quality             :a8, after a1 a4 a7, 3w
    P08 Procurement                       :a9, after a1 a2 a4 a7, 2w
    P09 Finance & Accounting              :a10, after a1 a2 a7 a9, 3w
    P10 Support, Warranty & Appointments  :a11, after a1 a2 a4 a7, 2w

    section Mobile apps
    P11 Engineer App                      :a12, after a1 a2 a7 a8, 4w
    P12 Customer App                      :a13, after a1 a2 a6 a7, 4w

    section Platform hardening
    P13 Executive Dashboard & Reporting   :a14, after a1 a2 a7 a9 a10 a11, 2w
    P14 Hardening, Observability & Security :a15, after a1 a2 a3 a4 a5 a6 a7 a8 a9 a10 a11 a12 a13 a14, 2w
    P15 Release Operations                :a16, after a1 a2 a14 a15, 2w

    section Milestones
    M1 Platform ready                     :m1, after a3, 0d
    M2 Lead-to-contract                   :m2, after a6, 0d
    M3 Delivery & quality                 :m3, after a9, 0d
    M4 Money                              :m4, after a10, 0d
    M5 Engineer App beta                  :m5, after a12, 0d
    M6 Customer App beta                  :m6, after a13, 0d
    M7 GA                                 :m7, after a16, 0d
```

> **Note on the start date:** `2024-01-07` is a fixed, hypothetical date used only for rendering this gantt chart — it is not a real project start date. The axis starts from week 1 (`%w/%W`) and all estimates are week durations; the total critical path is 27 weeks regardless of the rendering date.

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

| Milestone             | Trigger      | Meaning                                                                                                |
| --------------------- | ------------ | ------------------------------------------------------------------------------------------------------ |
| M1 Platform ready     | P03 complete | Platform services foundation complete (P02, P03, P04 core infrastructure operational)                  |
| M2 Lead-to-contract   | P06 complete | Quotations, contracts, and projects operational — lead cycle from prospect to signed contract complete |
| M3 Delivery & quality | P08 complete | Procurement operational; stage quality processes and site reporting active                             |
| M4 Money              | P09 complete | Finance & accounting double-entry operational; billing, GL, AP/AR functional                           |
| M5 Engineer App beta  | P11 complete | Engineer app core features released to pilot                                                           |
| M6 Customer App beta  | P12 complete | Customer app core features released to pilot                                                           |
| M7 Release ready      | P15 complete | Production IaC, release pipeline, store submissions, go-live checklist complete                        |

## Critical path

The critical path (longest dependency chain, 27 weeks) is:

P00 → P01 → P03 → P04 → P05 → P06 → P07 → P11 → P14 → P15

Two equal-length chains tie at 27 weeks:

- P00 → P01 → P03 → P04 → P05 → P06 → P08 → P09 → P13 → P14 → P15
- P00 → P01 → P03 → P04 → P05 → P06 → P07 → P12 → P14 → P15

All chains converge on P14 → P15. Delays on any link in any of these chains delay M7 (release ready).

## Parallelisation

- P03 (HR), P04 (CRM), P08 (procurement) can start after P01 in parallel.
- P11 (Engineer App) can start after P06, P07 in parallel with core ERP phases.
- P12 (Customer App) starts after P05 (contracts needed for contract request flow).
- P13 (reporting) starts after P09 (finance data needed for dashboard).
- P14 starts after P12 (customer app surface needs hardening coverage).
- P15 starts after P14.

## Top-10 risks
