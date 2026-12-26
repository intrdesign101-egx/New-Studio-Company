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
