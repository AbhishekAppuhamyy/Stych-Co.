# Authentication Architecture (`stych&co`)

> **Stage:** Part 04.1 — Authentication Database & Security Foundations  
> **Status:** Implemented (Foundations; public `/api/v1/auth/*` HTTP endpoints belong to Part 04.2)

## 1. Architectural Decision

`stych&co` uses **centralized, PostgreSQL-backed opaque session authentication** managed exclusively inside `apps/api`:

- **Password hashing:** Argon2id (`argon2@^0.45.3`, OWASP-aligned parameters).
- **Session transport:** Secure, `HttpOnly` cookies (`__Host-stychco_session` for storefront customers, `__Host-stychco_admin_session` for staff/admin in production).
- **Session storage:** 256-bit cryptographically random opaque tokens; PostgreSQL stores only domain-separated SHA-256 digests (`token_hash`).
- **No parallel JWT authority:** Auth.js and browser-stored JWTs (`localStorage`/`sessionStorage`) are explicitly prohibited.
- **No frontend authority:** `apps/web` and `apps/admin` treat session state as server-authoritative and never hold raw credentials or tokens in persistent client stores.

```mermaid
flowchart LR
  Web["apps/web (Customer Storefront)"] -->|"HttpOnly Cookie + Origin + X-CSRF-Token"| Api["apps/api (Express REST API)"]
  Admin["apps/admin (Admin Dashboard)"] -->|"Separate Admin Cookie + Origin + X-CSRF-Token"| Api
  Api --> AuthMW["authenticate.ts -> SessionService"]
  AuthMW --> AuthzMW["authorize.ts (RBAC / MFA / Context)"]
  AuthzMW --> CsrfMW["csrf.ts (Origin + Sec-Fetch-Site + Token)"]
  AuthMW --> PG[("PostgreSQL 17.12 (sessions, users, roles, permissions)")]
```

## 2. User Account Lifecycle

| Status                 | Meaning                                              | Session Validation Allowed?                  |
| ---------------------- | ---------------------------------------------------- | -------------------------------------------- |
| `PENDING_VERIFICATION` | Newly registered account awaiting email verification | No                                           |
| `ACTIVE`               | Verified, active account                             | Yes                                          |
| `SUSPENDED`            | Temporarily suspended (e.g., abuse/investigation)    | No (immediately invalidates active sessions) |
| `DISABLED`             | Permanently deactivated account                      | No                                           |

### Email Normalization

- `normalizeEmail(email)` trims leading/trailing whitespace and lowercases the address before storing in `users.normalized_email` (`UNIQUE`).
- Original display casing is preserved in `users.email`.
- Database uniqueness on `normalized_email` prevents duplicate registration race conditions.

## 3. Single-Use Verification & Reset Tokens

- `email_verification_tokens` and `password_reset_tokens` store only domain-separated SHA-256 digests (`email_verification:<token>`, `password_reset:<token>`).
- Issuing a new token atomically invalidates prior unconsumed tokens for the same user inside a transaction.
- Consumption uses a conditional `updateMany({ where: { id, consumedAt: null, expiresAt: { gt: now } } })` inside a transaction so concurrent replay attempts cannot consume the same token twice.

## 4. Administrative Bootstrap Design (Zero Default Passwords)

- `apps/api/prisma/seed.ts` seeds **only** system roles (`9`), permissions (`11`), and role-permission mappings (`37`), plus `system_metadata` (`4`).
- **No default admin user or hardcoded password** is ever seeded into the database.
- Initial `SUPER_ADMIN` provisioning in Part 04.2+ will use an explicit, audited CLI bootstrap or single-use invite flow with runtime-supplied credentials and mandatory MFA enrollment.

## 5. Authentication Audit Events

- `auth_audit_events` records security-relevant authentication events (`REGISTRATION`, `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `SESSION_REVOKED`, `PASSWORD_RESET_COMPLETED`, `MFA_ENABLED`, `ROLE_ASSIGNED`, `ADMIN_ACCESS_DENIED`, etc.).
- `AuditService` recursively strips secret-like keys (`password`, `token`, `secret`, `cookie`, `authorization`, `recovery`, `mfa`, `hash`) and masks IPs to privacy-minimized prefixes (`/24` for IPv4, `/48` for IPv6).
- Foreign keys use `ON DELETE SET NULL` so audit trails remain intact even if a user record is deleted.
