# DevOps & Infrastructure

## Environments

| Environment  | Purpose      | Deploy Trigger      |
| ------------ | ------------ | ------------------- |
| `local`      | Development  | Manual              |
| `ci`         | Quality Gate | Every Push / PR     |
| `staging`    | UAT / Pilot  | Auto on `main` push |
| `production` | Production   | Manual Approval     |

## CI/CD Pipeline

- Primary tool: **GitHub Actions**.
- Caching: **Turbo Remote Cache**.
- Containers: **Docker multi-stage builds**.
- Registry: **GHCR** (GitHub Container Registry).

## Deployment

- Strategy: **Blue/Green** or **Rolling Update** with health check gates.
- Migrations: Run as pre-deploy jobs in expansion/contraction mode (no downtime).
