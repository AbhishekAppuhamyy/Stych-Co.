# CSRF Protection Architecture (`stych&co`)

> **Stage:** Part 04.2 — Authentication APIs & Account Recovery

## 1. Defense-in-Depth Layers

All state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) on `/api/v1/auth/*` enforce four layers in [csrf.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/src/middleware/csrf.ts):

1. **Fetch Metadata check:** Rejects `Sec-Fetch-Site: cross-site`.
2. **Strict Origin verification:** Requires `Origin` (or `Referer` origin) matching the explicit allowlist (`STOREFRONT_URL`, `ADMIN_URL`).
3. **Credentialed CORS allowlist:** `apps/api/src/app.ts` sets `credentials: true` strictly for the explicit allowlist (`Access-Control-Allow-Origin` is never `*` and never reflects untrusted origins).
4. **Bound `X-CSRF-Token` verification:**
   - **Pre-authentication mutations:** `GET /api/v1/auth/csrf` sets an `HttpOnly` cookie (`__Host-stychco_csrf` in production / `stychco_csrf` in dev) with a 256-bit nonce and returns `deriveSessionCsrfToken(hashToken("csrf", nonce))`.
   - **Authenticated mutations:** `GET /api/v1/auth/csrf` returns `deriveSessionCsrfToken(auth.sessionTokenHash)`.
   - **Rotation on login:** `POST /api/v1/auth/login` clears the pre-auth CSRF cookie and binds subsequent CSRF checks exclusively to the newly minted session digest, preventing pre-auth CSRF token reuse.
