# Shared Package Architecture (`@stychco/shared`)

`packages/shared` (`@stychco/shared`) is the single browser-safe, framework-independent workspace package consumed by `apps/web`, `apps/admin`, and `apps/api`.

## Responsibilities & Public API (`src/index.ts`)

- **Constants (`src/constants/`)**: Machine-readable `ERROR_CODES`, `PAGINATION_DEFAULTS` (default page `1`, default limit `20`, max limit `100`), `SORT_DIRECTIONS`, `VALIDATION_LIMITS`, `FORBIDDEN_OBJECT_KEYS`.
- **Contracts (`src/contracts/`)**: Discriminated union `ApiResponse<TData, TMeta>` (`ApiSuccessResponse` | `ApiErrorResponse`), `PaginatedApiResponse<TItem>`, `PaginationMeta`, `ValidationFieldError`, `HealthLiveData`, `HealthReadyData`, `ServiceStatusData`, `ApiRootData`.
- **Schemas (`src/schemas/`)**: Reusable Zod 4 schemas for UUIDs, slugs, request IDs, bounded non-empty text, emails, HTTP(S) URLs, ISO-8601 UTC datetimes, strict boolean & positive integer query parsing, pagination, and allowlisted sorting.
- **Utilities (`src/utils/`)**: `formatZodErrors`, `hasForbiddenObjectKeys`, `formatMinorUnits` (integer minor-unit currency display), `formatIsoDateUtc`, and `createApiClient` (typed native Fetch transport).

## Strict Independence Rules

- Zero React, Next.js, Vite, Express, Prisma, `pg`, or `node:*` imports.
- Zero `process.env` reads or server secrets.
- Enforced automatically by `security/scripts/architecture-check.mjs` and negative regression tests.
