# Core Domain Rules

## Invariants

1. **Stage Completion**: Shown to customer **only after Engineering Manager approval**. Progress % includes approved stages only.
2. **Immutable History**: Approved stages cannot be modified, only formally **reopened** with a complete version trail.
3. **No Inventory Module**: Procurement is strictly project-based. PR/PO is not an accounting expense.
4. **Online-Only Apps**: Customer and Engineer mobile apps display blocking UI on network loss; success is shown only after server confirmation.
5. **Stable Room Linking**: 3D model nodes link to rooms via stable `room_id`, never string names.

## Stage State Machine

```mermaid
stateDiagram-v2
    [*] --> Assigned
    Assigned --> InProgress
    InProgress --> Blocked
    Blocked --> InProgress
    InProgress --> Submitted
    Submitted --> ChangesRequested: EM Review
    ChangesRequested --> InProgress
    Submitted --> Approved: EM Review
    Submitted --> Rejected: EM Review
    Approved --> Reopened: Formal Reopen
    Reopened --> InProgress
```
