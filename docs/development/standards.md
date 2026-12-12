# Development Standards

## Naming Conventions

- **Public brand name**: `stych&co`
- **Root repository name**: `stych-and-co`
- **Workspace packages**: `@stychco/web`, `@stychco/api`, `@stychco/admin`, `@stychco/shared`
- **Directories**: lowercase (`apps/web`, `apps/api`, `apps/admin`, `packages/shared`)
- **React components**: `PascalCase` (e.g., `ProductCard.tsx`)
- **Functions and variables**: `camelCase`
- **Backend files**: layered suffixes (`product.routes.ts`, `product.controller.ts`, `product.service.ts`, `product.repository.ts`)

## Code Quality & Tooling

- Strict TypeScript across all packages (`strict: true`, `noImplicitAny: true`, `noUncheckedIndexedAccess: true`).
- ESLint flat configuration (`eslint.config.mjs`) per workspace package.
- Prettier formatting enforced via `pnpm format:check`.
- Single root `pnpm-lock.yaml`; nested npm/Yarn/pnpm lockfiles are prohibited.
- Cross-platform scripts (Windows, Linux, macOS) using Node.js scripts rather than OS-specific shell assumptions.

## Git Workflow Rules

- Coding agents NEVER run `git add`, `git commit`, `git push`, `git reset`, `git stash`, or `git mv`.
- All changes remain unstaged in the working tree for manual developer review, staging, committing, and pushing.

## Verification Gate (Every Part)

1. `pnpm install --frozen-lockfile`
2. `pnpm format:check`
3. `pnpm lint`
4. `pnpm typecheck`
5. `pnpm test`
6. `pnpm build`
7. `pnpm security:check` (and individual security sub-commands)
8. Runtime verification of affected applications
9. Implementation report (`docs/development/reports/part-XX-report.md`) and security audit report (`docs/security/audits/part-XX-security-audit.md`)
