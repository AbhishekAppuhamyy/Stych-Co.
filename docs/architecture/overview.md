# System Architecture Overview

## Purpose

**stych&co** is a premium clothing e-commerce platform initially targeting Sri Lanka, designed with architectural support for future international expansion.

## Monorepo Architecture

The platform uses a conventional pnpm + Turborepo monorepo with three independently deployable applications and one browser-safe shared package:

| Workspace         | Package Name      | Role                                                                              | Local Dev URL           |
| ----------------- | ----------------- | --------------------------------------------------------------------------------- | ----------------------- |
| `apps/web`        | `@stychco/web`    | Customer-facing Next.js storefront (SSR/App Router + future 3D landing page)      | `http://localhost:3000` |
| `apps/api`        | `@stychco/api`    | Centralized Express REST API (`/api/v1`)                                          | `http://localhost:5000` |
| `apps/admin`      | `@stychco/admin`  | Separate React + Vite administrative dashboard                                    | `http://localhost:5173` |
| `packages/shared` | `@stychco/shared` | Browser-safe API contracts, types, and future shared validation schemas/constants | Internal package        |

## Architectural & Trust Boundaries

1. **Authoritative Backend (`apps/api`)**: Express is the sole authoritative backend for authentication, authorization, pricing, promotions, inventory consistency, order transitions, and payment verification.
2. **Authoritative Database (Planned — Part 02)**: PostgreSQL accessed exclusively via Prisma ORM inside `apps/api`. Neither `apps/web` nor `apps/admin` may connect to PostgreSQL directly.
3. **API-Only Frontend Communication**: Both `apps/web` and `apps/admin` communicate with `apps/api` over versioned REST APIs (`/api/v1`). Neither frontend may import private backend source files or `@stychco/api`.
4. **Administrative Separation**: `apps/admin` is an independent application and is never nested inside `apps/web`.
5. **Browser-Safe Shared Package**: `packages/shared` contains only browser-safe contracts, types, and schemas. It never contains Node-only private modules, database access, secrets, or server-side authorization logic.

## Backend Layering (Conventional)

`apps/api` follows a conventional layered architecture (implemented progressively from Part 01 through Part 22):

- **Routes (`src/routes/`)**: Endpoint declarations, middleware composition, auth/authz hooks, and request validation.
- **Controllers (`src/controllers/`)**: HTTP request/response mapping and delegation to services (no complex business logic).
- **Services (`src/services/`)**: Business logic, financial calculations, transactional coordination, inventory rules, and order state transitions.
- **Repositories (`src/repositories/`)**: Encapsulated Prisma database queries and persistence operations.
- **Middleware (`src/middleware/`)**: Cross-cutting HTTP concerns (error handling, not-found handling, future auth, CSRF, rate limiting, validation).
- **Config (`src/config/`)**: Typed environment validation and runtime configuration.
- **Security (`src/security/`)**: Future RBAC, permissions, policies, password hashing, and session/token primitives.
- **Integrations (`src/integrations/`)**: Future external service adapters (PayHere, Cloudinary, Resend, couriers).

## Local vs. Future Production Architecture

- **Current (Part 01)**: Local development processes bound to `127.0.0.1` on ports `3000` (web), `5000` (api), and `5173` (admin). No database, cloud resources, or external service integrations are active.
- **Planned Production (Part 24)**: Proposed hosting on Vercel (`apps/web`), Cloudflare Pages or static host (`apps/admin`), Railway or Render (`apps/api`), Neon or Supabase (PostgreSQL), Cloudinary (media), Cloudflare (DNS/edge protection), and Upstash Redis when justified. Hosting choices remain proposals until Part 24.
