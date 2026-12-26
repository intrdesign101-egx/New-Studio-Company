# High-Level Architecture

## Principles

1. **5-Layer Architecture**: UI -> API -> Business -> Data -> Database.
2. **Database per Service**: Independent storage for each microservice bounded context.
3. **Async-First Integration**: Event-driven architecture via RabbitMQ and Outbox.
4. **Security by Design**: Least privilege, field encryption, strict token lifecycle.

## System Architecture (C4 Context Diagram)

```mermaid
graph TD
    UserClient[Customer App / Mobile] --> Gateway[API Gateway]
    EngineerClient[Engineer App / Mobile] --> Gateway
    ERPClient[Company ERP / Web] --> Gateway

    Gateway --> IdentityService[Identity Service]
    Gateway --> OrgService[Org Service]
    Gateway --> SalesService[Sales Service]
    Gateway --> ProjectsService[Projects Service]
    Gateway --> ProcurementService[Procurement Service]
    Gateway --> FinanceService[Finance Service]
    Gateway --> SupportService[Support Service]
    Gateway --> ReportingService[Reporting Service]

    ProjectsService --> RabbitMQ((RabbitMQ))
    SalesService --> RabbitMQ
    FinanceService --> RabbitMQ

    RabbitMQ --> NotificationsService[Notifications Service]
```

## Request Flow

1. Client sends request to API Gateway with JWT.
2. Gateway validates JWT via JWKS and rate-limits request.
3. Gateway forwards request to target microservice.
4. Microservice executes use case in L3 Business layer.
5. L4 Data layer interacts with L5 Database or outbox.
6. Response returned in RFC 9457 problem+json format on error.
