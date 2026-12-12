# @stychco/web

Customer-facing Next.js storefront for **stych&co**.

## Local Development

Default address: `http://localhost:3000` (bound to `127.0.0.1` by default).

```bash
pnpm --filter @stychco/web dev
```

## Environment Variables

Copy `.env.example` to `.env.local` for local overrides:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

Never place private credentials or backend secrets in `NEXT_PUBLIC_*` variables.

## Security Headers

Independent HTTP security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, COOP, CORP, and production HSTS) are configured in `next.config.ts`. `X-Powered-By` and production browser source maps are disabled.
