# Monorepo Import & Architectural Boundaries

Enforced automatically by `pnpm security:architecture` (`security/scripts/architecture-check.mjs`) and verified by negative regression tests in `security/tests/architecture/boundaries.test.mjs`.

| Workspace         | Allowed Internal Imports          | Strictly Prohibited Imports                                                                                        |
| ----------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `apps/web`        | `@stychco/shared`                 | `@stychco/api`, `@stychco/admin`, `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, relative cross-app paths |
| `apps/admin`      | `@stychco/shared`                 | `@stychco/api`, `@stychco/web`, `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, relative cross-app paths   |
| `apps/api`        | `@stychco/shared`                 | `@stychco/web`, `@stychco/admin`, `react`, `react-dom`, `next`                                                     |
| `packages/shared` | Browser-safe dependencies (`zod`) | `apps/*`, `react`, `next`, `vite`, `express`, `prisma`, `@prisma/client`, `pg`, `node:*`, `process.env`            |
