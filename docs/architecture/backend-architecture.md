# Backend Application Architecture (`apps/api`)

## Request Lifecycle

```text
HTTP Request
  → Request Context / Correlation ID (X-Request-Id + Pino timing)
  → Security Middleware (Helmet, CORS allowlist, Rate Limiter, 16kb JSON limit)
  → Route Declaration (src/routes/)
  → Validation Middleware (src/middleware/validate.ts — Zod body/params/query/headers)
  → Controller (extracts res.locals.validated, delegates to Service, uses src/utils/apiResponse.ts)
  → Service (business rules, authorization, transactions)
  → Repository (encapsulated Prisma queries, explicit field selection)
  → Prisma 7 (@prisma/adapter-pg + pg.Pool) → PostgreSQL 17
  → Centralized Error Handler (src/middleware/errorHandler.ts)
```

## Layer Rules

- **Routes**: Declare paths and compose middleware only; never query Prisma directly.
- **Controllers**: Thin HTTP adapters; no business logic or direct Prisma calls.
- **Services**: Authoritative business logic, pricing, inventory, and authorization.
- **Repositories**: Database queries only; never receive Express `Request` or `Response` objects.
- **Validation**: `validateRequest()` parses with Zod `safeParseAsync`, blocks prototype-pollution keys (`__proto__`, `constructor`, `prototype`), and attaches parsed values to `res.locals.validated` without mutating Express 5 read-only properties.
