# Repository Structure

```
├─ apps/
│  ├─ erp-web/            # Next.js ERP Application
│  ├─ customer-mobile/    # Expo Customer Application
│  └─ engineer-mobile/    # Expo Engineer Application
├─ services/              # Microservices
│  ├─ gateway/            # API Gateway
│  ├─ identity/           # Identity & Auth Service
│  └─ ...
├─ packages/
│  ├─ contracts/          # Shared Zod schemas
│  ├─ service-kit/        # NestJS core utilities
│  ├─ ui-web/             # Web Design System
│  ├─ ui-native/          # Mobile Design System
│  └─ ...
├─ docs/                  # Documentation
├─ infra/                 # Docker, K8s, Cloudflare configs
└─ tools/                 # CLI tools & generators
```
