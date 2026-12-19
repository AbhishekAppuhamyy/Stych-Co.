# stych&co

Production-grade e-commerce platform monorepo for **stych&co**.

> **Current Status:** Stage 01 — Part 03 (Shared Packages & Core Architecture) functionally completed.

## Architecture

This repository is a pnpm + Turborepo monorepo with three independently deployable applications and one browser-safe shared package:

- [`apps/web`](apps/web/README.md) (`@stychco/web`) — Customer-facing Next.js storefront (`http://localhost:3000`).
- [`apps/api`](apps/api/README.md) (`@stychco/api`) — Centralized Express REST API (`http://localhost:5000`).
- [`apps/admin`](apps/admin/README.md) (`@stychco/admin`) — Separate React + Vite administrative dashboard (`http://localhost:5173`).
- [`packages/shared`](packages/shared/package.json) (`@stychco/shared`) — Browser-safe shared types, API response contracts, and constants.

## Prerequisites

- Node.js `>=22.12.0` (LTS 22 recommended; see `.nvmrc`)
- pnpm `>=10.0.0` (pinned via `packageManager` in `package.json`)

## Getting Started

```bash
pnpm install
```

### Run all applications

```bash
pnpm dev
```

### Run individual applications

```bash
pnpm dev:web
pnpm dev:api
pnpm dev:admin
```

### Verification commands

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

### Database commands (Part 02)

```bash
pnpm db:up              # Start local PostgreSQL container (127.0.0.1:5434)
pnpm db:down            # Stop container (preserves stychco_pgdata volume)
pnpm db:status          # Inspect container health
pnpm db:generate        # Generate Prisma Client
pnpm db:validate        # Validate Prisma schema
pnpm db:migrate:deploy  # Apply migrations non-interactively
pnpm db:seed            # Run idempotent development seed
pnpm db:backup          # Create verified timestamped dump in backups/
pnpm db:check           # Run Docker, health, schema, and migration checks
```

### Security commands

```bash
pnpm security:check
pnpm security:deps
pnpm security:secrets
pnpm security:sast
pnpm security:architecture
pnpm security:bundle
pnpm security:sbom
pnpm security:containers
```

## Documentation

- Architecture: [`docs/architecture/overview.md`](docs/architecture/overview.md), [`docs/architecture/tech-stack.md`](docs/architecture/tech-stack.md), [`docs/architecture/file-structure.md`](docs/architecture/file-structure.md), [`docs/architecture/shared-package.md`](docs/architecture/shared-package.md), [`docs/architecture/api-contracts.md`](docs/architecture/api-contracts.md), [`docs/architecture/state-management.md`](docs/architecture/state-management.md), [`docs/architecture/design-system.md`](docs/architecture/design-system.md)
- Database & Infrastructure: [`docs/database/README.md`](docs/database/README.md)
- Development: [`docs/development/roadmap.md`](docs/development/roadmap.md), [`docs/development/standards.md`](docs/development/standards.md)
- 3D Experience Plan: [`docs/design/3d-experience.md`](docs/design/3d-experience.md)
- Security Policy & Audits: [`SECURITY.md`](SECURITY.md), [`docs/security/security-policy.md`](docs/security/security-policy.md)
- Agent Instructions: [`AGENTS.md`](AGENTS.md)
