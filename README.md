# RailPulse AI

Intelligent railway crowd monitoring and commuter safety platform for Mumbai suburban rail (IIT Bombay Techfest × AWS Campus to Cloud Hackathon).

## Monorepo Structure

- `apps/web` — Next.js + React + TypeScript + Tailwind CSS v4 + Motion commuter web application (PWA-ready)
- `packages/constants` — Mumbai suburban lines, stations, coach categories, and crowd-level tokens
- `packages/contracts` — Shared Zod schemas and TypeScript contracts
- `tests/unit` — Vitest unit tests
- `docs/PROGRESS.md` — Phase-by-phase implementation log

## Quick Start

```bash
pnpm install
pnpm dev
```

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
