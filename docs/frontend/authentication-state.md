# Frontend Authentication State & CSRF Architecture (`stych&co`)

> **Stage:** Part 04.3 — Premium Customer Authentication UI

## 1. Zero-Browser-Storage Security Model

- **Session credentials:** Stored exclusively in `HttpOnly` cookies managed by `apps/api`; never readable by `document.cookie`.
- **CSRF tokens (`apps/web/src/lib/auth/csrf.ts`):** Held strictly in module memory with single-flight deduplication (`ensureCsrfToken()`, `refreshCsrfToken()`, `clearCsrfToken()`). Never written to `localStorage` or `sessionStorage`.
- **Transient email handoff (`apps/web/src/lib/auth/transient-email.ts`):** Passes the recently registered email from `/register` to `/check-email` in memory only — never placed in URL query parameters.
- **URL token scrubbing:** `/verify-email` and `/reset-password` capture `?token=...` into React component state on mount and immediately remove the query parameter via `window.history.replaceState`.

## 2. TanStack Query & Reusable Hooks (`apps/web/src/hooks/useAuth.ts`)

- `useCurrentUser` / `useAuth` — queries `GET /api/v1/auth/me` with `credentials: "include"` and `retry: false` (401 resolves cleanly to `null` without retry loops).
- `useLogin` — posts credentials with `X-CSRF-Token`, rotates the in-memory CSRF token immediately after login, and populates `queryKeys.auth.me()`.
- `useRegister`, `useVerifyEmail`, `useResendVerification`, `useForgotPassword`, `useResetPassword`, `useLogout` — all mutations disable automatic retries (`retry: false`) and clear `auth` cache + in-memory CSRF state on logout or password reset.

## 3. Safe Post-Login Redirects (`apps/web/src/lib/auth/redirect.ts`)

`getSafeRedirectPath(rawTarget, "/")` rejects external URLs, protocol-relative URLs (`//`), backslashes, control characters, and auth route redirect loops (`/login`, `/register`, `/reset-password`, etc.).
