# Frontend Architecture (`apps/web` & `apps/admin`)

## Application Separation

- **Storefront (`apps/web`)**: Next.js 16 App Router (Server Components by default; `"use client"` strictly at interactive boundaries).
  - Server-side API calls use `createServerApiClient()` (`API_INTERNAL_URL` fallback to `NEXT_PUBLIC_API_URL`, `credentials: "omit"`, per-request isolation).
  - Browser-side API calls use `createBrowserApiClient()` (`NEXT_PUBLIC_API_URL`, `credentials: "include"` for future HTTP-only cookies).
- **Admin Dashboard (`apps/admin`)**: Independent React 19 + Vite 8 SPA (`createAdminApiClient()` using `VITE_API_URL`).

## Typed API Client (`createApiClient`)

- Enforces trusted API origin and rejects absolute, protocol-relative (`//`), or backslash paths.
- Supports `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, query params, JSON, `FormData`, `AbortController`, configurable timeouts, `204 No Content`, strict `application/json` content-type validation, and optional runtime Zod response validation.
- Never stores tokens in `localStorage` and never automatically retries unsafe mutations.

## Forms (`React Hook Form` + `Zod`)

- Client-side validation uses `zodResolver` from `@hookform/resolvers/zod` with shared Zod schemas.
- `applyApiFormErrors()` maps sanitized server `ApiClientError.details` to allowlisted form fields while preserving user input and announcing errors via `role="alert"`.
