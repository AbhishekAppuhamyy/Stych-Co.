# Secure Coding Standards

## TypeScript & Input Validation

- Strict TypeScript (`strict: true`, `noImplicitAny: true`, `noUncheckedIndexedAccess: true`) across all workspaces.
- Validate all external inputs (HTTP bodies, query parameters, path parameters, environment variables, webhooks) using Zod schemas in `apps/api`.
- Reject malformed JSON (`400`) and oversized payloads (`413`).

## Output & Error Handling

- Return standardized `ApiErrorResponse` JSON objects (`{ success: false, error: { code, message } }`).
- Never return stack traces, SQL errors, file paths, or environment variable values in HTTP responses or error logs.
- Avoid `dangerouslySetInnerHTML`, `eval`, and `new Function` in React/TypeScript code.

## Authentication, Authorization & Cryptography (Planned — Part 04+)

- Never implement custom cryptographic algorithms.
- Use Argon2id for password hashing (`apps/api` only).
- Store session credentials in HTTP-only, `Secure`, `SameSite` cookies — never store long-lived auth tokens in `localStorage`.
- Enforce authentication, RBAC, and object-level ownership checks exclusively in `apps/api`.

## E-Commerce & Payment Integrity (Planned — Parts 07, 18, 19)

- Never trust client-supplied prices, discounts, shipping totals, or payment success redirects.
- Use atomic database transactions for inventory reservations and order creation.
- Verify PayHere server-to-server callbacks using official merchant secret verification, merchant ID, order ID, amount, currency, and status checks with idempotency.

## Frontend & Shared Package Hygiene

- `apps/web` and `apps/admin` must never import from `apps/api` or `@stychco/api`.
- `packages/shared` must remain browser-safe (no `node:*` built-ins, no `process.env`, no server secrets).
- Never place sensitive data in `NEXT_PUBLIC_*` or `VITE_*` variables or in `public/` directories.
