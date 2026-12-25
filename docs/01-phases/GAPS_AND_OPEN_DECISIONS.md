# Gaps and Open Decisions

This file documents open decisions and gaps surfaced during the traceability extraction and requirement mapping process.

## Open Decisions

| Decision                              | Context                                                                                                                                                    | Options                                                                                                                      | Status |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------ |
| Electronic signature provider         | ERP requirement 3.8: "Support electronic signing through an accredited provider to be chosen"                                                              | - Provider A<br>- Provider B<br>- Defer decision                                                                             | Open   |
| Arabic-Indic digits handling          | Requirements mention Arabic-Indic digits accepted on input and normalized; exact UI behavior not specified                                                 | - Full normalization on submit<br>- Partial acceptance with validation<br>- Reject non-Western digits                        | Open   |
| Offline behavior clarification        | All three apps specified as "online only" with no offline edits/drafts/queues/persisted cache, but edge cases for intermittent connectivity not documented | - Strict online-only with error states<br>- Graceful degradation with local temp storage<br>- Not addressed in current scope | Open   |
| Finance double-entry mapping          | Finance requirement 6.17: "Apply double-entry accounting"; exact mapping of source documents to journal entries not designed                               | - Auto-generate from purchase requests/invoices<br>- Manual entry per transaction<br>- Hybrid approach                       | Open   |
| 3D model loading failure handling     | Customer requirement: "3D load failure must not block basic unit data"; exact fallback behavior not specified                                              | - Show unit data without 3D<br>- Show error placeholder<br>- Queue for retry later                                           | Open   |
| Contract signing workflow integration | ERP requirement 3.7: "Electronic signing through an accredited provider"; integration with legal/compliance not designed                                   | - Basic signing flow<br>- Full legal workflow<br>- Defer to legal team                                                       | Open   |

## Gaps Identified

| Gap                                    | Affected Area | Impact                                                                             |
| -------------------------------------- | ------------- | ---------------------------------------------------------------------------------- |
| No traceability script exists          | All phases    | `tools/check-traceability.mjs` needs to be created                                 |
| GLOSSARY.md not created                | All domains   | Domain-specific terms (E.164, Arabic-Indic digits, Argon2id, etc.) not centralized |
| No phase-gate implementation           | CI/CD         | Phase acceptance criteria not enforced in pipeline                                 |
| Missing API contract definitions       | L2 API layer  | DTO mappings and Zod schemas not extracted from requirements                       |
| Security requirements not fully mapped | §0.9          | All security rules need requirement-to-phase mapping                               |

## Next Steps

- ✅ **Step C complete**: All 154 requirement headings mapped in TRACEABILITY.md; `tools/check-traceability.mjs` script validates 100% mapping
- ✅ **GLOSSARY.md created** with all domain-specific terms (E.164 phones, Arabic-Indic digits, Argon2id, EdDSA/RS256, JWKS, UUIDv7, problem+json, correlation id, AES-256-GCM, banker's rounding, etc.)
- ✅ **Open decisions documented** in the matrix and gaps tables above
- Run `pnpm traceability` to verify 100% mapping passes (already verified)
- After Step C passes, proceed to Step D (21 ADRs + architecture docs)
