# RailPulse AI — Permanent Engineering & Design Rules

## 1. Architecture & Monorepo Boundaries
- Keep `apps/web` (Next.js frontend), `services/api` (Lambda/API business logic), `packages/*` (shared contracts, constants, validation), and `infrastructure` (AWS CDK) strictly decoupled.
- Use strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`).
- Validate all external inputs and environment variables with Zod via `@railpulse/validation` and `@railpulse/contracts`.
- Do not create empty placeholder modules or dead UI buttons.

## 2. Data Integrity, AI Honesty & Privacy
- Never present simulated or guest demo data (`demo_simulation`) as real railway telemetry.
- Keep guest demonstration datasets strictly isolated from genuine commuter reports.
- Never fabricate AWS AI (Rekognition) responses.
- Never claim image-based counts represent complete interior coach occupancy; always scope them as visible doorway/platform passenger estimates.
- Never perform facial recognition or individual identity tracking. Keep uploaded scanner images private in S3 and delete them immediately after processing.
- Never hardcode credentials or commit secrets.

## 3. Design System & Accessibility
- Follow the RailPulse AI Midnight (`#070B14`), Deep Navy (`#101827`), Surface (`#172235`), Electric Cyan (`#22D3EE`), Electric Blue (`#3B82F6`), and crowd-semantic palette (`#10B981`, `#F59E0B`, `#F97316`, `#EF4444`, `#64748B`).
- Support both dark and light themes, mobile-first layouts starting at 360px, and keyboard-accessible semantic HTML.
- Never rely on color alone for crowd status — always pair with text codes/labels and icons.
- Respect `prefers-reduced-motion` and keep animations transform/opacity-driven.
- Implement loading, error, empty, offline, and success states for data-driven views.

## 4. Verification Standard
- Before concluding any phase, run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- Update `docs/PROGRESS.md` with verified results and remaining limitations.
