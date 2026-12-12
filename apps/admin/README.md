# @stychco/admin

Separate React + Vite administrative dashboard for **stych&co**.

## Local Development

Default address: `http://localhost:5173` (bound to `127.0.0.1` with `strictPort: true`).

```bash
pnpm --filter @stychco/admin dev
```

## Environment Variables

Copy `.env.example` to `.env.local` for local overrides:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Never place private credentials or backend secrets in `VITE_*` variables.

## Production Security Headers (Deployment-Dependent)

Vite development and preview headers in `vite.config.ts` apply only to local development and `vite preview`. Because the admin dashboard builds to static files, the production static hosting platform (e.g., Cloudflare Pages `_headers` or edge rules) **must** deliver independent HTTP security headers:

- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' <PRODUCTION_API_ORIGIN>; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Resource-Policy: same-origin`
- `Cache-Control: no-store` (for HTML entrypoints)

These production headers are currently **pending deployment** (Part 24).
