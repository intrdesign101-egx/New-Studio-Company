# Non-Functional Requirements (NFR)

## Performance

- **Web LCP**: < 2.5s (Target "Good" per Core Web Vitals).
- **API p95 Latency**: < 200ms for read operations.
- **Mobile Cold Start**: < 3s on reference devices.

## Reliability

- **Uptime**: 99.9% (excluding maintenance).
- **RPO (Recovery Point Objective)**: 15 minutes.
- **RTO (Recovery Time Objective)**: 1 hour.

## Scale Assumptions (Validate with owner)

- ~100 staff users (ERP).
- ~5,000 customers (Mobile).
- ~500 concurrent sessions peak.
- ~1,000 active projects/units.
