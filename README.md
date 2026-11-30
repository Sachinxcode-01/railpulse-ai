# RailPulse AI

**See the Crowd Before You Board.**  
AI-powered, privacy-first crowd intelligence and commuter safety platform for Mumbai suburban rail (`WR`, `CR`, `HR`, `TH`), built for the **IIT Bombay Techfest × AWS Campus to Cloud Hackathon**.

![RailPulse AI Hero](apps/web/public/images/hero-railpulse.jpg)

---

## Problem Statement

Mumbai suburban trains carry millions of daily commuters across four major corridors (**Western**, **Central**, **Harbour**, and **Trans-Harbour**). In everyday boarding:

- Passengers naturally cluster near foot-over-bridges (FOBs) and staircases, creating severe doorway bottlenecks even when adjacent coaches are comparatively lighter.
- Commuters have only seconds on the platform before a rake halts, with no coach-by-coach pre-arrival visibility.
- General, Ladies, First Class, and Divyangjan passengers need category-aware boarding guidance rather than a single train-wide crowd guess.

## Key Features

- **12-Coach Comparative Crowd Radar (`/dashboard`, `/demo`)**: Coach-by-coach density visualization (`9`, `12`, `15` coach configurations) with category filtering (`GEN`, `LAD`, `FC`, `DIV`, `LUG`), confidence bars, and observation freshness badges.
- **AI Doorway Crowd Scanner (`/scanner`)**: Presigned private S3 upload + Amazon Rekognition `DetectLabels` bounding-box estimation scoped strictly to visible doorway/platform passengers, with immediate S3 frame deletion.
- **Interactive Platform Heatmaps (`/heatmaps`) & Network Map (`/network`)**: Schematic 12-zone platform alignment with FOB markers, Leaflet geographic station map, and GeoJSON corridor explorer.
- **Crowd-Aware Journey Planner (`/planner`)**: Computes direct and interchange routes strictly from the verified Mumbai corridor dataset across **Fastest**, **Less Crowded**, and **Balanced** comparison modes—without fabricating schedules or durations.
- **Fast Commuter Reporting (`/report`) & Time-Decayed Aggregation**: Idempotent (`Idempotency-Key`) manual and AI-assisted reports with 12-minute half-life decay and automatic 30-minute stale expiry.
- **Amazon Cognito Auth & RBAC (`/auth`)**: Email-only sign-up/verification, password recovery, RS256 JWT verification, `Guest` / `Commuter` / `Administrator` boundaries, privacy controls, and self-service account deletion.
- **Restricted Operations Analytics (`/admin`)**: Station congestion overview, IST time-period trends, route conditions, 12-coach utilization, AI scan quality stats, data freshness monitoring, and moderated audit logs.
- **Multilingual PWA (EN / हिन्दी / मराठी)**: Accessible text scaling (`100%` / `112.5%` / `125%`), `prefers-reduced-motion`, installable `manifest.webmanifest`, and offline-safe Service Worker (`sw.js`).

## Architecture

```mermaid
flowchart LR
  User["Commuter / Admin Browser (Next.js PWA on Amplify)"] -->|HTTPS + JWT| APIGW["Amazon API Gateway HTTP API"]
  APIGW --> Router["AWS Lambda (API Router)"]
  APIGW --> ScannerFn["AWS Lambda (AI Scanner)"]
  User -->|Presigned PUT| S3["Amazon S3 (Private + Ephemeral)"]
  ScannerFn -->|DetectLabels + DeleteObject| S3
  ScannerFn -->|Anonymous Person Count| Rekog["Amazon Rekognition"]
  Router --> DDB["Amazon DynamoDB (Reports, Occupancy, Idempotency)"]
  Router -->|JWKS RS256 Verify| Cognito["Amazon Cognito User Pool"]
```

### Monorepo Structure

- `apps/web` — Next.js 15 App Router, React 19, Tailwind CSS v4, Motion, Zustand, TanStack Query, Leaflet
- `services/api` — Zod-validated TypeScript AWS Lambda handlers, aggregation, recommendation, forecasting, journey planner, auth, and admin analytics engines
- `packages/constants` — Mumbai lines, stations (with Marathi names & coordinates), coach layouts, crowd thresholds, and design tokens
- `packages/contracts` — Shared Zod schemas and TypeScript contracts
- `packages/validation` — Centralized environment variable validation
- `infrastructure` — AWS CDK v2 stack (`FoundationStack`)
- `tests/unit` & `tests/e2e` — Vitest unit/integration/security tests and Playwright E2E suite

## AWS Services Used

| Service | Purpose |
| --- | --- |
| **Amazon API Gateway (HTTP API v2)** | HTTPS routing with stage-restricted CORS and throttling (`50–250 req/s`) |
| **AWS Lambda** | Serverless TypeScript API Router & AI Scanner functions with CloudWatch logs |
| **Amazon DynamoDB** | Pay-per-request tables (`CrowdReports`, `CoachOccupancy`, `Idempotency`) with TTL & GSIs |
| **Amazon S3** | Private (`BLOCK_ALL`), SSL-enforced, 1-day lifecycle bucket for ephemeral scanner frames |
| **Amazon Rekognition** | `DetectLabels` anonymous person bounding boxes (zero facial recognition) |
| **Amazon Cognito** | Minimal-PII User Pool (`email` only), `Commuter` & `Administrator` groups |
| **AWS Budgets & CloudWatch** | Monthly cost budget alert and Lambda error alarms |
| **AWS Amplify Hosting** | Monorepo Next.js SSR/Static deployment (`amplify.yml`) |

## Local Setup

### Prerequisites
- Node.js `22+`
- `pnpm` `10.6+` (`corepack enable`)

### Commands

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Run verification checks locally:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright test --workers=2
```

## Production Deployment (AWS CDK + Amplify Hosting)

1. **Deploy Backend Infrastructure (AWS CDK)**:
   ```bash
   pnpm --filter @railpulse/api build
   cd infrastructure
   pnpm exec cdk bootstrap
   AMPLIFY_APP_URL="https://main.<your-app-id>.amplifyapp.com" \
     pnpm exec cdk deploy --context stage=prod --require-approval never
   ```
   Note the stack outputs: `HttpApiUrl`, `CognitoUserPoolId`, `CognitoClientId`, and `ScannerBucketName`.

2. **Deploy Frontend (AWS Amplify Hosting)**:
   - Connect the GitHub repository in **AWS Amplify Hosting** (uses root [`amplify.yml`](amplify.yml) with `appRoot: apps/web`).
   - Set production environment variables in Amplify Console:
     - `NEXT_PUBLIC_API_BASE_URL` = `<HttpApiUrl>`
     - `NEXT_PUBLIC_COGNITO_USER_POOL_ID` = `<CognitoUserPoolId>`
     - `NEXT_PUBLIC_COGNITO_CLIENT_ID` = `<CognitoClientId>`
     - `NEXT_PUBLIC_AWS_REGION` = `ap-south-1`
     - `NEXT_PUBLIC_DEMO_MODE` = `false`
     - `NEXT_PUBLIC_APP_ENV` = `production`

3. **Automated CI Checks**:
   - [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `cdk synth --context stage=prod` on every push and pull request to `main`.

## Privacy Considerations

- **Zero Facial Recognition**: RailPulse AI never calls `IndexFaces`, `SearchFaces`, or biometric tracking APIs.
- **Immediate Frame Deletion**: Scanner images stay private in S3 and are deleted immediately after Rekognition `DetectLabels` scoring.
- **Minimal PII**: Cognito registration collects only an email address; commuter reports are decoupled from personal identity in aggregated coach snapshots.
- **Strict Demo Isolation**: Guest simulation datasets (`demo_simulation`) are isolated from genuine commuter observations.

## Data Limitations

- **Doorway-Only Scope**: Vision estimates reflect visible doorway/platform passengers only—never complete interior coach occupancy.
- **No Fabricated Timetables**: Live departure times, running durations, and live train availability are never fabricated; unverified schedule fields remain `null`.
- **Non-Affiliation**: RailPulse AI is a hackathon prototype and is not affiliated with, endorsed by, or connected to Indian Railways or Mumbai Railway authorities.
