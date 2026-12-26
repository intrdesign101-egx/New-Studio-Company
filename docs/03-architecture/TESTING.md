# Testing Strategy

## Testing Pyramid

1. **Unit Tests**: Pure business logic (L3) and contracts. High coverage (>80%).
2. **Integration Tests**: Repositories (L4) against real DB containers (Testcontainers).
3. **E2E Tests**: Playwright for Web core flows; Component tests for Mobile.
4. **Contract Tests**: Verify API drift between services and clients.

## Enforcement

- **80% Coverage Gate**: Mandatory for new packages/services.
- **AuthZ Negative Tests**: Required for every endpoint (check forbidden access).
- **Claude Verification**: All tests must pass locally before push.
