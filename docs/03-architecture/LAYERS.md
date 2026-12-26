# 5-Layer Architecture Specification (ADR-0017)

## Layer Map

```
L1  UI                  apps/*, packages/ui-*
L2  API                 services/*/src/api
L3  BUSINESS SERVICES   services/*/src/business
L4  DATA LAYER          services/*/src/data
L5  DATABASE            services/*/db
```

## Dependency Rules

- Dependencies point **downward only**.
- `business` (L3) imports nothing outside itself (pure TS).
- `business` relies on interfaces/ports defined in `business/ports`.
- `data` (L4) implements `business/ports`.
- `api` (L2) handles HTTP, DTO mapping, and Zod validation.
- `db` (L5) contains migrations and Drizzle schemas.

Enforced via `dependency-cruiser` in CI (`pnpm layers`).

## Worked Request Example

1. **L1 UI**: User submits a stage completion form.
2. **L2 API**: `Post /v1/projects/:id/stages/:stageId/submit` -> validated by Zod -> mapped to DTO.
3. **L3 Business**: `SubmitStageUseCase` executes. Checks ownership, evaluates domain invariants (e.g., all checklist items complete).
4. **L4 Data**: `StageRepository.update()` persists state and inserts an event into the `outbox` table.
5. **L5 Database**: Postgres executes SQL transaction with parameterised values.
