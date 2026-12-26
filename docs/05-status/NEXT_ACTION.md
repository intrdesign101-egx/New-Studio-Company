# Next Action

## Step C — Foundations: GAPS, Glossary, Traceability ✅ COMPLETE

**Goal**: Extract and map every requirement heading from the three converted Word files (`docs/00-requirements/ERP_COMPANY.md`, `CUSTOMER_APP.md`, `ENGINEER_APP.md`) into `TRACEABILITY.md`, and create `GLOSSARY.md` and update `GAPS_AND_OPEN_DECISIONS.md`.

**What was done**:

1. ✅ Ran `tools/check-traceability.mjs` to extract every heading from the three `docs/00-requirements/` Markdown conversions and map each to a phase in `TRACEABILITY.md`. 100% pass — all 154 requirement headings mapped.
2. ✅ Created/updated `GLOSSARY.md` with all domain-specific terms (E.164 phones, Arabic-Indic digits, Africa/Cairo UTC, EGP minor units, Argon2id, EdDSA/RS256, JWKS, UUIDv7, problem+json, correlation id, outbox, idempotency, AES-256-GCM, banker's rounding, etc.).
3. ✅ Updated `GAPS_AND_OPEN_DECISIONS.md` with any new open decisions surfaced during traceability extraction.

**Gate**: `pnpm traceability` passes in CI (100% — every requirement heading mapped to a phase). Verified green on SHA `f893c59`.

**Completed**: Steps A/B/C are now complete with tests and CI. All checks pass:

- `pnpm format:check` ✅
- `pnpm lint` ✅ (oxlint)
- `pnpm typecheck` ✅ (TS 7.1.2)
- `pnpm build` ✅ (all workspaces)
- `pnpm test` ✅ (identity service vitest: 2/2 pass)
- `pnpm layers` ✅ (0 violations, dependency-cruiser config enforced)
- `pnpm doctor` ✅ (all critical files present and valid)
- `pnpm traceability` ✅ (154/154 requirements mapped)

Proceed to Step D (21 ADRs + architecture docs). The gate hook on `NEXT_ACTION.md` will now allow updates.
