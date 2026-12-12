# Deployment Security (Planned — Part 24)

> **Status:** No cloud resources, domains, or production deployments exist in Part 01. All deployment-dependent controls below are **pending Part 24**.

## Proposed Hosting Topology

- **Storefront (`apps/web`)**: Vercel (HTTPS, edge TLS, production `NODE_ENV=production`).
- **Admin Dashboard (`apps/admin`)**: Cloudflare Pages or equivalent static host on a separate origin (e.g., `admin.<domain>`).
- **Backend API (`apps/api`)**: Railway or Render (HTTPS behind managed reverse proxy; configure explicit `trust proxy` hop count only once exact proxy topology is verified).
- **Database (Part 02 / Part 24)**: Neon or Supabase PostgreSQL with mandatory TLS verification, private/restricted network access, separate migration vs. least-privilege runtime roles, and encrypted automated backups.
- **DNS & Edge**: Cloudflare DNS with WAF/rate-limiting rules and HSTS.

## Mandatory Pre-Launch Deployment Controls

1. Configure independent HTTP security headers on the static host serving `apps/admin` (CSP, HSTS, XFO, XCTO, Referrer-Policy, Permissions-Policy, `Cache-Control: no-store`).
2. Enforce HTTPS-only non-loopback `STOREFRONT_URL` and `ADMIN_URL` in `apps/api`.
3. Provision separate secrets per environment in platform secret managers; never reuse development secrets.
4. Disable browser source maps in production builds (already enforced in `next.config.ts` and `vite.config.ts`).
5. Configure Sentry error monitoring, structured API logging (Pino), backup verification, and uptime alerting.
