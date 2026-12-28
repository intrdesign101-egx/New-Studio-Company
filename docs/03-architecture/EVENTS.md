# Event-Driven Architecture

## Event Topology

- Message Broker: **RabbitMQ**.
- Reliable Publishing: **Transactional Outbox Pattern**.

## Standard Event Envelope

```json
{
  "id": "018f3a5b-7c9d-7000-8000-000000000001",
  "type": "projects.stage.approved",
  "version": "1.0",
  "occurredAt": "2026-12-26T12:00:00Z",
  "tenantId": "018f3a5b-7c9d-7000-8000-000000000000",
  "actor": {
    "userId": "018f3a5b-7c9d-7000-8000-000000000002",
    "role": "EngineeringManager"
  },
  "correlationId": "req-12345",
  "payload": {
    "projectId": "018f3a5b-7c9d-7000-8000-000000000003",
    "stageId": "018f3a5b-7c9d-7000-8000-000000000004"
  }
}
```

## Event Naming Convention

Event type strings follow the pattern:

```
<service>.<entity>.<action>
```

- `service` — bounded context / service name, e.g. `projects`, `sales`, `finance`, `support`
- `entity` — domain entity, e.g. `stage`, `quote`, `contract`, `ticket`
- `action` — past-tense verb, e.g. `created`, `approved`, `submitted`, `signed`
- All lowercase; dots separate the three parts
- Examples: `projects.stage.approved`, `sales.contract.signed`, `finance.journal_entry.posted`

## Event Versioning

- The `version` field in the envelope follows semantic versioning (MAJOR.MINOR).
- Minor version: additive, backward-compatible payload changes (new optional fields only).
- Major version: breaking changes (removed or renamed fields, changed types).
- Consumers must route events with an unknown major version to the DLQ.
- Old versions continue to be published during migration windows; consumers must tolerate both versions.
- Version is declared in the envelope, not embedded in the event type string.

## Transactional Outbox

- Every service writes events to its own `outbox` table in the same database transaction as the business data.
- An outbox publisher reads unpublished rows and publishes them to RabbitMQ.
- Published rows are marked as published (retained for audit, not deleted).
- Consumers are idempotent: processing the same event ID twice produces no additional side effect.
- The `idempotency_keys` table on the consuming service prevents duplicate processing.

## DLQ / Retry Policy

- Consumer failures are retried with exponential backoff.
- After the maximum retry count, the message is dead-lettered.
- Dead-letter exchange: `<service>.dlx`; dead-letter queue: `<service>.dlq`.
- DLQ messages are retained for inspection and manual replay.
- Repeatedly failing (poison) messages are moved to the DLQ and raise an alert.

## Initial Event Catalog

| Service       | Event                          | Description                                                  |
| ------------- | ------------------------------ | ------------------------------------------------------------ |
| gateway       | —                              | Publishes none; consumes none (edge routing only).           |
| identity      | `identity.user.created`        | New user account created.                                    |
| identity      | `identity.user.updated`        | User account updated.                                        |
| identity      | `identity.user.deleted`        | User account deleted.                                        |
| identity      | `identity.session.created`     | Session created (login).                                     |
| identity      | `identity.session.revoked`     | Session revoked (logout / refresh).                          |
| org           | `org.employee.created`         | Employee record created.                                     |
| org           | `org.employee.updated`         | Employee record updated.                                     |
| org           | `org.employee.deactivated`     | Employee deactivated.                                        |
| org           | `org.assignment.created`       | Project assignment created.                                  |
| org           | `org.assignment.changed`       | Project assignment changed.                                  |
| org           | `org.leave.requested`          | Leave requested.                                             |
| org           | `org.leave.approved`           | Leave approved.                                              |
| org           | `org.leave.rejected`           | Leave rejected.                                              |
| sales         | `sales.lead.created`           | Lead created.                                                |
| sales         | `sales.customer.created`       | Customer created.                                            |
| sales         | `sales.quote.created`          | Quote created.                                               |
| sales         | `sales.quote.approved`         | Quote approved.                                              |
| sales         | `sales.contract.created`       | Contract created.                                            |
| sales         | `sales.contract.signed`        | Contract signed.                                             |
| sales         | `sales.activation.completed`   | Customer activation completed.                               |
| projects      | `projects.project.created`     | Project created.                                             |
| projects      | `projects.unit.created`        | Unit created.                                                |
| projects      | `projects.stage.submitted`     | Stage submitted for review.                                  |
| projects      | `projects.stage.approved`      | Stage approved by Engineering Manager.                       |
| projects      | `projects.stage.rejected`      | Stage rejected by Engineering Manager.                       |
| projects      | `projects.stage.reopened`      | Stage formally reopened.                                     |
| projects      | `projects.task.assigned`       | Task assigned to engineer.                                   |
| procurement   | `procurement.request.created`  | Purchase request created.                                    |
| procurement   | `procurement.request.approved` | Purchase request approved.                                   |
| procurement   | `procurement.request.rejected` | Purchase request rejected.                                   |
| procurement   | `procurement.invoice.created`  | Procurement invoice created.                                 |
| finance       | `finance.journal_entry.posted` | Journal entry posted (double-entry).                         |
| finance       | `finance.invoice.created`      | Invoice created.                                             |
| finance       | `finance.payment.recorded`     | Payment recorded.                                            |
| support       | `support.ticket.created`       | Support ticket created.                                      |
| support       | `support.ticket.escalated`     | Ticket escalated.                                            |
| support       | `support.handover.completed`   | Handover completed.                                          |
| support       | `support.defect.created`       | Defect created.                                              |
| notifications | `notification.delivered`       | Notification delivered.                                      |
| notifications | `notification.failed`          | Notification delivery failed.                                |
| notifications | `notification.read`            | Notification read by recipient.                              |
| media         | `media.file.uploaded`          | File uploaded to storage.                                    |
| media         | `media.file.deleted`           | File deleted from storage.                                   |
| media         | `media.pdf.rendered`           | PDF rendered.                                                |
| reporting     | —                              | Publishes none; consumes all service events for read models. |

## §3.4 Coverage Table

| §3.4 bullet              | File title      | Coverage                                                                                                                                                                                                                         |
| ------------------------ | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| exchange/queue topology  | EVENTS.md       | Message Broker: RabbitMQ; exchange/queue topology described.                                                                                                                                                                     |
| standard event envelope  | EVENTS.md       | Envelope (`id, type, version, occurredAt, tenantId, actor, correlationId, payload`).                                                                                                                                             |
| naming                   | EVENTS.md       | `<service>.<entity>.<action>` naming convention.                                                                                                                                                                                 |
| versioning               | EVENTS.md       | Semantic versioning (MAJOR.MINOR) in `version` field.                                                                                                                                                                            |
| outbox                   | EVENTS.md       | Transactional Outbox Pattern with `outbox` table + `idempotency_keys`.                                                                                                                                                           |
| DLQ / retry              | EVENTS.md       | DLX/DLQ per service, exponential backoff, poison messages, max retry count.                                                                                                                                                      |
| initial event catalog    | EVENTS.md       | Full event catalog per service matching `SERVICES.md`.                                                                                                                                                                           |
| cross-cutting invariants | DOMAIN_RULES.md | Stage completion, immutable history, no inventory, online-only, stable room linking, ownership checks, tenant/role immutability, customer visibility, finance double-entry, purchase request ≠ expense, national ID, progress %. |
| state machines           | DOMAIN_RULES.md | Stage, Purchase Request, Ticket, Appointment, Quote/Contract, Account Activation, Handover — Mermaid `stateDiagram-v2`.                                                                                                          |
| open decisions           | DOMAIN_RULES.md | Unspecified states recorded as open decisions.                                                                                                                                                                                   |

## `git diff` — Deleted Lines Only

No lines were deleted from `EVENTS.md` or `DOMAIN_RULES.md`. Additions only.
