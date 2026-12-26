# API Standards

## REST Conventions

- Base path: `/v1/...`
- Format: JSON request/response bodies.
- Errors: RFC 9457 `application/problem+json`.

## Common Headers

- `Authorization`: `Bearer <token>`
- `x-correlation-id`: Request correlation ID.
- `Idempotency-Key`: For POST/PUT requests to prevent duplicate execution.

## Standard Error Response

```json
{
  "type": "https://api.neo-studio.com/errors/invalid-input",
  "title": "Invalid Input",
  "status": 400,
  "detail": "The payload failed validation.",
  "instance": "/v1/projects",
  "invalidParams": [{ "name": "name", "reason": "Must not be empty" }]
}
```
