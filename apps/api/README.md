# @stychco/api

Centralized Express REST API for **stych&co**.

## Local Development

Default address: `http://localhost:5000` (bound to `127.0.0.1` by default).

```bash
pnpm --filter @stychco/api dev
```

## Endpoints (Part 01)

- `GET /` — API service metadata
- `GET /api/v1` — Version `v1` metadata
- `GET /api/v1/status` — API process availability only (does not assert database or external service readiness)

## Environment Variables

See `.env.example`. All environment variables are validated at startup via Zod (`src/config/env.ts`). Production requires explicit HTTPS non-loopback `STOREFRONT_URL` and `ADMIN_URL` values and explicit `HOST` and `PORT`.

## Security Controls (Part 01)

- `X-Powered-By` disabled and `trust proxy` disabled by default.
- Helmet security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `COOP`, `CORP`, production `HSTS`).
- `Permissions-Policy` and `Cache-Control: no-store`.
- Explicit CORS allowlist for storefront and admin origins only.
- Request body size limit (`16kb`) and strict JSON parsing.
- Initial rate limiting (`express-rate-limit`).
- Sanitized JSON responses for `400`, `404`, `413`, `429`, and `500` errors.
- Bounded graceful shutdown and safe startup failure handling.
