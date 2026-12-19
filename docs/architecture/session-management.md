# Session Management & CSRF Architecture (`stych&co`)

> **Stage:** Part 04.1 — Authentication Database & Security Foundations

## 1. Opaque Session Tokens

- Generated via `crypto.randomBytes(32).toString("base64url")` (256 bits of CSPRNG entropy).
- Stored in PostgreSQL (`sessions.token_hash`) as a domain-separated SHA-256 hex digest (`session:<rawToken>`).
- Raw session tokens are never stored in the database, never returned in JSON DTOs (`toPublicSessionDto`), and never logged.

## 2. Context-Separated Session Policies

| Policy Parameter                         | Customer (`CUSTOMER`)                    | Admin (`ADMIN`)                                           |
| ---------------------------------------- | ---------------------------------------- | --------------------------------------------------------- |
| Production Cookie Name                   | `__Host-stychco_session`                 | `__Host-stychco_admin_session`                            |
| Development Cookie Name                  | `stychco_session`                        | `stychco_admin_session`                                   |
| `HttpOnly`                               | `true`                                   | `true`                                                    |
| `Secure`                                 | `true` in production                     | `true` in production                                      |
| `SameSite`                               | `lax`                                    | `strict`                                                  |
| Idle Timeout (`expires_at`)              | 24 hours (`CUSTOMER_SESSION_IDLE_HOURS`) | 30 minutes (`ADMIN_SESSION_IDLE_MINUTES`)                 |
| Absolute Timeout (`absolute_expires_at`) | 7 days (30 days with `rememberMe`)       | 8 hours (`ADMIN_SESSION_ABSOLUTE_HOURS`, no `rememberMe`) |
| `last_seen_at` Write Throttle            | 5 minutes                                | 5 minutes                                                 |

## 3. Rotation & Revocation

- **Rotation (`SessionService.rotateSession`):** Replaces `token_hash` with a fresh 256-bit token digest upon privilege elevation (e.g., MFA verification) or periodic rotation, immediately invalidating the previous token.
- **Individual revocation (`revokeSession`):** Sets `revoked_at` and `revoked_reason` for a single device session.
- **Global revocation (`revokeAllUserSessions`):** Revokes all active sessions for a user (with optional `excludeSessionId` or `sessionContext` filter), used on password change, password reset, or account compromise.

## 4. Defense-in-Depth CSRF Protection

`createCsrfProtectionMiddleware` protects state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`):

1. Rejects requests with `Sec-Fetch-Site: cross-site`.
2. Requires `Origin` (or `Referer` origin fallback) matching the explicit allowlist (`STOREFRONT_URL`, `ADMIN_URL`).
3. For authenticated sessions, verifies the `X-CSRF-Token` header in constant time against `deriveSessionCsrfToken(auth.sessionTokenHash)`.
