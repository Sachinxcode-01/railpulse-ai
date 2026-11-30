# RailPulse AI — System Architecture

## 1. Monorepo Topology

```
RailPulse-AI/
├── apps/web              # Next.js 15 App Router PWA (React 19, Tailwind CSS v4, Motion, Zustand, TanStack Query)
├── services/api          # Node.js 22 + TypeScript API & Crowd Intelligence handlers (AWS Lambda target)
├── packages/
│   ├── constants         # Mumbai suburban lines, stations, crowd thresholds, design tokens
│   ├── contracts         # Shared Zod schemas & TypeScript API response/domain contracts
│   └── validation        # Centralized environment & request validation schemas
├── infrastructure        # AWS CDK v2 stacks (ap-south-1)
└── tests/
    ├── unit              # Vitest unit tests
    └── e2e               # Playwright end-to-end smoke tests
```

## 2. Cloud-Native AWS Target Architecture
- **Hosting**: AWS Amplify (`apps/web`)
- **API & Auth**: Amazon API Gateway + Amazon Cognito
- **Compute**: AWS Lambda (`services/api` modular handlers)
- **Persistence & Media**: Amazon DynamoDB + private Amazon S3 (ephemeral scanner uploads)
- **Computer Vision**: Amazon Rekognition person detection (visible doorway/platform density estimation only; no facial recognition)
- **Observability**: Amazon CloudWatch + AWS Budgets

## 3. Data Source Isolation & Contracts
All coach observations carry an explicit `DataSource` discriminator (`demo_simulation`, `commuter_report`, `ai_visible_estimate`) and `TrainRadarSnapshot.isDemoData` flag. API responses use a uniform `ApiResponse<T>` envelope (`ApiSuccessResponse<T>` | `ApiErrorResponse`) with structured error codes and request metadata.
