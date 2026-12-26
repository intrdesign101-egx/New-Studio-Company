# Data Architecture & Rules

## Core Data Standards

- **Identifiers**: UUIDv7 for all primary keys.
- **Timestamps**: Stored as UTC (`timestamptz`), displayed in `Africa/Cairo`.
- **Soft Delete**: Used for core business entities (`deleted_at`), append-only for finance/audit logs.
- **Multi-Tenancy**: `tenant_id` column on all domain tables.

## High-Level ERD (Projects Domain)

```mermaid
erDiagram
    PROJECT ||--|{ UNIT : contains
    UNIT ||--|{ ROOM : contains
    ROOM ||--|{ STAGE : has
    STAGE ||--|{ STAGE_SUBMISSION : history

    PROJECT {
        uuid id PK
        uuid tenant_id
        string name
        string status
    }
    UNIT {
        uuid id PK
        uuid project_id FK
        string unit_number
    }
    ROOM {
        uuid id PK
        uuid unit_id FK
        string room_id_stable
        string name
    }
    STAGE {
        uuid id PK
        uuid room_id FK
        string status
        int progress_percentage
    }
```
