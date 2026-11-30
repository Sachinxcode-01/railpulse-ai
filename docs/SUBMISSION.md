# RailPulse AI — Hackathon Submission Package

**Competition:** IIT Bombay Techfest × AWS Campus to Cloud Hackathon  
**Public Production URL:** https://main.dfdjk80jq0wgd.amplifyapp.com/  
**GitHub Repository:** https://github.com/Sachinxcode-01/railpulse-ai  

---

## 1. Idea Brief

Mumbai suburban trains carry dense daily commuter flows across four corridors (Western, Central, Harbour, and Trans-Harbour). Passengers cluster near foot-over-bridges and staircases, causing doorway bottlenecks while adjacent coaches remain comparatively lighter. **RailPulse AI** gives commuters coach-by-coach boarding clarity *before* the train arrives using privacy-first visible-doorway computer vision, time-decayed commuter reports, and crowd-aware journey planning.

## 2. Build Summary

- **Frontend (`apps/web`)**: Next.js 15 App Router, React 19, Tailwind CSS v4, Motion, Zustand, TanStack Query, Leaflet, and offline-safe PWA (`en`, `hi`, `mr`).
- **Backend (`services/api`)**: Zod-validated TypeScript AWS Lambda handlers for health, railway services, crowd reports & aggregation, AI doorway scanner, coach occupancy, platform heatmaps, recommendations, forecasting, journey planning, Cognito auth/RBAC, and admin analytics/moderation.
- **Shared Packages (`packages/*`)**: `@railpulse/constants`, `@railpulse/contracts`, `@railpulse/validation`.
- **Infrastructure (`infrastructure`)**: AWS CDK v2 `FoundationStack` provisioning API Gateway HTTP API v2, Lambda, DynamoDB, private ephemeral S3, Rekognition IAM permissions, Cognito User Pool, CloudWatch alarms, and AWS Budgets.

## 3. System Architecture & AWS Service Usage

| AWS Service | Role in RailPulse AI |
| --- | --- |
| **AWS Amplify Hosting** | Hosts Next.js monorepo (`amplify.yml`, `appRoot: apps/web`) over HTTPS at `https://main.dfdjk80jq0wgd.amplifyapp.com/` |
| **Amazon API Gateway (HTTP API v2)** | Routes `/v1/*` requests with stage-restricted CORS and rate-limiting (`250 req/s` prod) |
| **AWS Lambda** | Runs decoupled `ApiRouterFunction` and `AiScannerFunction` |
| **Amazon Rekognition** | Runs `DetectLabels` on doorway/platform frames for anonymous person bounding boxes (zero facial recognition) |
| **Amazon S3** | Private (`BLOCK_ALL`), SSL-enforced bucket with immediate post-analysis `DeleteObject` + 1-day lifecycle rule |
| **Amazon DynamoDB** | Pay-per-request tables (`CrowdReports`, `CoachOccupancy`, `Idempotency`) with TTL & GSIs |
| **Amazon Cognito** | Minimal-PII User Pool (`email` only) with `Commuter` & `Administrator` groups and RS256 JWKS verification |
| **Amazon CloudWatch & AWS Budgets** | Lambda error alarms and monthly cost budget alerts |

## 4. Testing Evidence (Observed)

- `pnpm lint`: passed (`0` errors)
- `pnpm typecheck`: passed across all workspace packages
- `pnpm test`: passed (`15` test files, `55` unit/API-integration/security/i18n-PWA tests)
- `pnpm build`: passed (`apps/web` 14/14 static pages; shared First Load JS `104 kB`)
- `pnpm --filter @railpulse/infrastructure synth -- --context stage=prod`: passed (`RailPulse-Foundation-prod`)
- `pnpm exec playwright test --workers=2`: passed (`14/14` Chromium E2E tests across `360px`, `768px`, `1024px`, `1440px`)
- Live URL probe (`https://main.dfdjk80jq0wgd.amplifyapp.com/`): HTTP `200` on `/`, `/dashboard`, `/planner`, `/scanner`, `/demo`, `/auth`, `/admin`, `/manifest.webmanifest`, `/sw.js`

## 5. Data Limitations & Honesty Commitments

- **Doorway-Only Scope**: AI vision estimates reflect visible doorway/platform passengers only—never complete interior coach occupancy, seating, or standing room.
- **No Fabricated Timetables**: Live departure times, running durations, and live train availability are never fabricated (`null` when unverified).
- **Strict Demo Isolation**: Guest demonstration datasets (`demo_simulation`) are strictly isolated from genuine commuter observations.
- **Non-Affiliation**: Prototype only; not affiliated with or endorsed by Indian Railways or Mumbai Railway authorities.

## 6. Demo Video Script (Under 3 Minutes — ~2:35)

1. **[0:00–0:25] Problem & Landing Page (`/`)**: Open `https://main.dfdjk80jq0wgd.amplifyapp.com/`. Highlight the Mumbai suburban boarding bottleneck near foot-over-bridges, the interactive corridor schematic, and zero-facial-recognition privacy commitments.
2. **[0:25–0:55] Guest Demo & 12-Coach Radar (`/demo`, `/dashboard`)**: Open `/demo` without login. Switch between `12-Coach` and `15-Coach` rakes, inspect Coach 8 (`Divyangjan`) vs Coach 11 (`General`), and show the Coach Detail drawer with confidence and freshness indicators.
3. **[0:55–1:25] AI Doorway Crowd Scanner (`/scanner`)**: Run an authorized sample scan (`Sample A` / `Sample B` / `Sample C`). Point out anonymous person bounding boxes, quality assessment (`INADEQUATE` -> `Unknown`), and immediate S3 frame deletion.
4. **[1:25–1:55] Crowd-Aware Journey Planner (`/planner`)**: Plan `CCG → TNA` (interchange at `DR`). Compare **Fastest**, **Less Crowded**, and **Balanced** modes and note that unverified schedules are never fabricated.
5. **[1:55–2:20] Fast Reporting, Multilingual PWA & Security (`/report`, `/auth`, `/admin`)**: Switch language (`EN` → `हिन्दी` → `मराठी`), show `/auth` Cognito sign-in & `/admin` role-restricted analytics.
6. **[2:20–2:35] Closing**: Summarize serverless AWS architecture (Amplify, API Gateway, Lambda, Rekognition, S3, DynamoDB, Cognito) and privacy-by-design.

## 7. Final Submission Checklist

- [x] Public Amplify HTTPS URL live (`https://main.dfdjk80jq0wgd.amplifyapp.com/` returns HTTP 200)
- [x] Guest demonstration accessible without mandatory registration (`/demo`, `/`, `/planner`)
- [x] Zero hardcoded secrets or credentials in repository
- [x] Unit, integration, security, and Playwright E2E suites passing
- [x] README, architecture diagram, and <3-minute demo script prepared
- [ ] Deploy backend CDK stack (`cdk deploy --context stage=prod`) from an authenticated AWS account and set `NEXT_PUBLIC_API_BASE_URL`, `COGNITO_USER_POOL_ID`, and `COGNITO_CLIENT_ID` in Amplify Console for live Rekognition + DynamoDB execution
- [ ] Run Lighthouse CLI against `https://main.dfdjk80jq0wgd.amplifyapp.com/` to record numerical Performance (`90+`) and Accessibility (`95+`) scores
