# Next Action

## Step C — Foundations: GAPS, Glossary, Traceability

**Goal**: Extract and map every requirement heading from the three converted Word files (`docs/00-requirements/ERP_COMPANY.md`, `CUSTOMER_APP.md`, `ENGINEER_APP.md`) into `TRACEABILITY.md`, and create `GLOSSARY.md` and update `GAPS_AND_OPEN_DECISIONS.md`.

**What to do**:

1. Run `tools/check-traceability.mjs` to extract every heading from the three `docs/00-requirements/` Markdown conversions and map each to a phase in `TRACEABILITY.md`. Failing if any requirement heading is missing from the traceability table.
2. Create/update `GLOSSARY.md` with all domain-specific terms (E.164 phones, Arabic-Indic digits, Africa/Cairo UTC, EGP minor units, Argon2id, EdDSA/RS256, JWKS, UUIDv7, problem+json, correlation id, outbox, idempotency, AES-256-GCM, banker's rounding, etc.).
3. Update `GAPS_AND_OPEN_DECISIONS.md` with any new open decisions surfaced during traceability extraction.

**Gate**: `pnpm traceability` must pass in CI (100% — every requirement heading mapped to a phase). If the script encounters a missing heading, it exits non-zero and the step is blocked.

**Exact next command**:

```
pnpm traceability
```

If any requirement headings are missing, the script will report them; add the missing mappings and rerun until 100% passes.

After Step C passes, proceed to Step D (21 ADRs + architecture docs).
