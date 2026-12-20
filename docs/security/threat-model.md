# Threat Model — stych&co

## Current Scope (Part 01)

In Part 01, the active attack surface consists of:

1. Local development and build supply chain (`pnpm`, `pnpm-lock.yaml`, Turborepo, build scripts).
2. `apps/web` Next.js storefront (static foundation page + HTTP headers).
3. `apps/admin` Vite administrative application (static foundation page + dev/preview headers).
4. `apps/api` Express REST API (`GET /`, `GET /api/v1`, `GET /api/v1/status`, error/404 handlers, CORS, Helmet, rate limiting, Zod env validation).
5. `packages/shared` workspace package consumed by all three applications.

## Trust Boundaries

| Boundary                         | Untrusted Side                                   | Trusted Side                    | Enforcement Mechanism                                                                                                                                                      |
| -------------------------------- | ------------------------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TB-1: Browser → Storefront       | Public internet user                             | `apps/web`                      | Independent HTTP security headers (CSP, XFO, XCTO, COOP, CORP, HSTS)                                                                                                       |
| TB-2: Browser → Admin            | Staff browser / internet                         | `apps/admin`                    | Separate origin/app, strict CSP, `no-store`, future MFA + backend RBAC                                                                                                     |
| TB-3: Frontends → API            | `apps/web`, `apps/admin`, arbitrary HTTP clients | `apps/api`                      | Explicit CORS allowlist, Helmet, body size limit (`16kb`), rate limiting, Zod validation                                                                                   |
| TB-4: Workspace Package Boundary | Frontend bundles                                 | Backend code & env              | `security/scripts/architecture-check.mjs`, `bundle-check.mjs`, no `@stychco/api` imports                                                                                   |
| TB-5: API → Database             | API runtime                                      | PostgreSQL (`stychco_postgres`) | Implemented (Part 02): least-privilege `stychco_app` role (non-superuser, no DDL), parameterized Prisma queries, isolated `stychco_test`, prod `sslmode=disable` rejection |
| TB-6: API → PayHere _(Part 19)_  | External webhook callbacks                       | `apps/api`                      | Planned: cryptographic callback verification, amount/currency/order validation, idempotency                                                                                |

## Key Threats & Mitigations

| ID    | Threat                                                            | Status                       | Mitigation                                                                                                                                                                                                                       |
| ----- | ----------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TM-01 | Secret or backend env leakage into browser bundles or Git         | Active (Part 01)             | `.gitignore`, Gitleaks (`secrets.mjs`), `bundle-check.mjs`, disabled browser source maps, `NEXT_PUBLIC_`/`VITE_` naming checks                                                                                                   |
| TM-02 | Malicious supply-chain install scripts or vulnerable dependencies | Active (Part 01)             | pnpm 11 `allowBuilds` allowlist (`esbuild` only), `pnpm audit`, `osv-scanner`, CycloneDX SBOM                                                                                                                                    |
| TM-03 | Cross-origin data exposure or arbitrary origin reflection         | Active (Part 01)             | Explicit `STOREFRONT_URL`/`ADMIN_URL` allowlist in `apps/api`, production HTTPS non-loopback enforcement                                                                                                                         |
| TM-04 | DoS via oversized payloads or request floods                      | Active (Part 01)             | `16kb` JSON/urlencoded body limits, HTTP server timeouts, `express-rate-limit`                                                                                                                                                   |
| TM-05 | Information disclosure via verbose error/status responses         | Active (Part 01)             | Sanitized `errorHandler`, minimal `/api/v1/status`, disabled `X-Powered-By`, non-echoing `EnvValidationError`                                                                                                                    |
| TM-06 | Broken auth, session hijacking, privilege escalation              | Planned (Part 04)            | Centralized Express auth, Argon2id, HTTP-only cookies, MFA, RBAC + object-level authz                                                                                                                                            |
| TM-07 | Price manipulation, overselling, forged payment callbacks         | Planned (Parts 07, 18, 19)   | Server-authoritative pricing, atomic DB inventory reservations, verified PayHere webhooks                                                                                                                                        |
| TM-08 | Credential theft, session hijacking, token replay, RBAC bypass    | Part 04.1–04.2 (Implemented) | Argon2id (`19 MiB`), timing-equalized login, 256-bit opaque SHA-256 sessions, pre-auth & session-bound CSRF with rotation, independent IP/account rate limiting, atomic single-use tokens, MFA fail-closed, deny-by-default RBAC |
