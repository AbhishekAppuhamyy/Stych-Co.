# State Management Architecture

## Server State — TanStack Query

- **Storefront (`apps/web`)**: `makeQueryClient()` creates an isolated `QueryClient` per browser session (`useState` in `QueryProvider`) and per server request during SSR to prevent cross-request cache leakage.
- **Admin (`apps/admin`)**: Separate `createAdminQueryClient()` instance and `adminQueryKeys` namespace (`["stychco", "admin", ...]`).
- **Retry & Cache Policy**:
  - `staleTime`: `30s` (storefront) / `15s` (admin); `gcTime`: `5m`; `refetchOnWindowFocus: false`.
  - Queries never retry `4xx` errors (`400`, `401`, `403`, `404`, `409`, `422`, `429`) or aborted requests; max `2` retries on transient `5xx`/network errors.
  - Mutations never retry automatically (`retry: false`).
- **Query Keys**: Structured key factories (`queryKeys` / `adminQueryKeys`) enable predictable targeted cache invalidation.

## Client UI State — Zustand

- Small, focused stores strictly for ephemeral client-only UI state (`useUiStore` in `apps/web`, `useAdminUiStore` in `apps/admin`) with explicit `reset()` actions.
- **Never** store server data fetched by TanStack Query, authentication tokens, or sensitive PII in Zustand or `localStorage`.
- Future guest cart/wishlist UI coordination (Part 17) will keep server-authoritative totals in `apps/api` and TanStack Query.
