# Core Domain Rules

## Invariants

1. **Stage Completion**: Shown to customer **only after Engineering Manager approval**. Progress % includes approved stages only.
2. **Immutable History**: Approved stages cannot be modified, only formally **reopened** with a complete version trail.
3. **No Inventory Module**: Procurement is strictly project-based. PR/PO is not an accounting expense.
4. **Online-Only Apps**: Customer and Engineer mobile apps display blocking UI on network loss; success is shown only after server confirmation.
5. **Stable Room Linking**: 3D model nodes link to rooms via stable `room_id`, never string names.
6. **Ownership Checks**: Server-side ownership checks on every endpoint, including specific-resource ownership; engineers see only assigned projects/units, workers only their tasks, customers only their own contract/unit/ticket data.
7. **Tenant / Role Immutability**: Users cannot choose `tenantId`/`customerId`, link themselves to a contract/unit, or raise their own role. Hiding a section in the UI is not enough — permissions are enforced in the backend.
8. **No Self-Assignment**: Users cannot link themselves to a contract or unit.
9. **Customer Visibility**: Customers see no internal costs, profit, or internal notes.
10. **Finance Double-Entry**: Finance uses double-entry bookkeeping; journal entries link to source documents; append-only audit trail; users cannot edit or delete history.
11. **Purchase Request ≠ Expense**: Purchase Request/Order is not an accounting expense; expense is recognised on invoice/accrual.
12. **Online-Only Apps**: Customer and Engineer apps are online-only; never show success before server confirmation; idempotency keys prevent duplicates on retry.
13. **Stage Completion Approval**: A stage is shown to a customer complete only after Engineering Manager approval. Progress % = approved stages only. Completion notifications only after approval. Approved stages immutable except formal reopen.
14. **National ID**: Collected only where a requirement needs it; field-level encrypted (AES-256-GCM), masked by default, dedicated permission, audited, never logged, never in events/analytics. Default: do not collect.
15. **Rooms link to 3D nodes by stable Room ID, never by name.**
16. **Progress % = approved stages only.**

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

## Purchase Request State Machine

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted: Submit
    Submitted --> UnderReview: Review
    UnderReview --> Approved: Approve
    UnderReview --> Rejected: Reject
    Approved --> Purchased: Purchase Order Placed
    Purchased --> Delivered: Delivered
    Purchased --> Closed: Closed
    Rejected --> [*]
```

## Ticket State Machine

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> Assigned: Assign
    Assigned --> InProgress: Start Work
    InProgress --> WaitingForCustomer: Customer Reply Needed
    WaitingForCustomer --> InProgress: Customer Replied
    InProgress --> Resolved: Resolve
    Resolved --> Closed: Close
    Assigned --> Escalated: Escalate
    Escalated --> InProgress: Reassigned
```

## Appointment State Machine

```mermaid
stateDiagram-v2
    [*] --> Requested
    Requested --> Confirmed: Confirm
    Confirmed --> Rescheduled: Reschedule
    Confirmed --> Completed: Complete
    Confirmed --> Cancelled: Cancel
    Rescheduled --> Confirmed: Confirm New Time
    Rescheduled --> Cancelled: Cancel
    Confirmed --> NoShow: No Show
    Completed --> [*]
    Cancelled --> [*]
```

## Quote / Contract State Machine

```mermaid
stateDiagram-v2
    [*] --> QuoteCreated
    QuoteCreated --> QuoteReview: Submit for Review
    QuoteReview --> Approved: Approve
    QuoteReview --> QuoteCreated: Return for Revision
    Approved --> ContractCreated: Create Contract
    ContractCreated --> ContractSigning: Send for Signing
    ContractSigning --> ContractSigned: Sign
    ContractSigned --> ProjectCreated: Create Project
```

## Account Activation State Machine

```mermaid
stateDiagram-v2
    [*] --> Registered
    Registered --> ContractPending: Contract Review
    ContractPending --> Contracted: Contract Signed
    Contracted --> Suspended: Suspend
    Suspended --> Contracted: Reactivate
    Contracted --> Deactivated: Deactivate
    Suspended --> Deactivated: Deactivate
```

## Handover State Machine

```mermaid
stateDiagram-v2
    [*] --> UnitReady: Readiness Confirmed
    UnitReady --> InspectionScheduled: Schedule Inspection
    InspectionScheduled --> DefectsNoted: Inspect
    DefectsNoted --> DefectsFixed: Fix Defects
    DefectsFixed --> InspectionScheduled: Re-inspect
    DefectsNoted --> Accepted: Customer Accepts
    Accepted --> RecordIssued: Issue Handover Record
```

## Open Decisions

- Handover initial state (pre-readiness) not specified in requirement files — record as open decision.
- Whether "Delivered" and "Closed" are parallel terminal states or sequential for Purchase Request — record as open decision.

## §3.4 Coverage Table

| §3.4 bullet              | File title      | Coverage                                                                                                                                                                                                                                     |
| ------------------------ | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| cross-cutting invariants | DOMAIN_RULES.md | Stage completion, immutable history, no inventory module, online-only apps, stable room linking, ownership checks, tenant/role immutability, customer visibility, finance double-entry, purchase request ≠ expense, national ID, progress %. |
| state machines           | DOMAIN_RULES.md | Stage, Purchase Request, Ticket, Appointment, Quote/Contract, Account Activation, Handover — Mermaid `stateDiagram-v2`.                                                                                                                      |
| open decisions           | DOMAIN_RULES.md | Handover initial state; Purchase Request terminal states — recorded as open decisions.                                                                                                                                                       |
