# Part 04.2 Security Audit Report — Authentication APIs & Account Recovery

- **Date:** 2026-12-20
- **Scope:** All 14 `/api/v1/auth/*` HTTP endpoints, credentialed CORS, pre-auth & session-bound CSRF protection, per-endpoint IP + account rate limiting, Resend/local/test email delivery, editorial templates, session lifecycle, password recovery/change, and headless Chrome browser transport verification.
- **Part 04.2 First-Party Findings:** **0 Critical, 0 High, 0 Medium, 0 Low**.
- **Carried-Forward Infrastructure Risk:** `RISK-008` (upstream CVEs in local dev `postgres:17.12-alpine` image — reported separately, never suppressed).

## 1. Security Controls Verified

- **Account Enumeration Resistance:** Registration, resend-verification, and forgot-password return identical generic `202 Accepted` responses for known and unknown emails. Login performs equivalent Argon2id verification against a dummy hash for unknown accounts and only enforces account status (`PENDING_VERIFICATION`, `SUSPENDED`, `DISABLED`) after verifying the password.
- **Session Fixation & Token Security:** Login revokes any prior customer session cookie before minting a fresh 256-bit opaque session. `POST /api/v1/auth/refresh` rotates the opaque token while strictly preserving `absoluteExpiresAt`. Raw session tokens, password hashes, and token digests are never returned in JSON or written to logs.
- **CSRF & Credentialed CORS:** `GET /api/v1/auth/csrf` issues pre-auth `HttpOnly` cookies + derived tokens before login and session-bound tokens after login; pre-auth CSRF tokens are invalidated upon login. Cross-site Fetch Metadata (`Sec-Fetch-Site: cross-site`), untrusted `Origin`, and missing/invalid `X-CSRF-Token` headers are rejected with `403`.
- **MFA Fail-Closed & Privilege Isolation:** Accounts with active MFA fail closed (`403 MFA_REQUIRED`) on customer login until MFA challenge endpoints are added. Customer registration strictly assigns `CUSTOMER` (0 admin permissions) and rejects unexpected fields via `.strict()` Zod schemas.
- **Email Security:** HTML escaping prevents template injection; links are built exclusively from validated `STOREFRONT_URL` (never untrusted `Host` headers); raw verification/reset tokens are never logged; production (`NODE_ENV=production`) strictly rejects `local`/`test` email providers.

## 2. Scanner & Test Evidence

| Verification Tool                                                    | Status     | Result                                                                                    |
| -------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| `pnpm test` (Vitest `5.1.2` + Supertest + `stychco_test` PostgreSQL) | **PASSED** | **93 / 93 tests** (incl. 14 security tests + 59 API tests)                                |
| Isolated Headless Chrome CDP Verification                            | **PASSED** | 0 console errors, 0 page exceptions, `HttpOnly` CSRF cookie hidden from `document.cookie` |
| `pnpm security:architecture`                                         | **PASSED** | 0 boundary violations                                                                     |
| `pnpm security:secrets` (Gitleaks `8.30.1`)                          | **PASSED** | 0 leaks (working tree + Git history)                                                      |
| `pnpm security:deps` (`pnpm audit` + OSV-Scanner `2.7.1`)            | **PASSED** | 842 packages scanned, 0 vulnerabilities                                                   |
| `pnpm security:sast` (Semgrep `1.188.0`)                             | **PASSED** | 14 rules across 108 files, 0 findings                                                     |
| `pnpm security:bundle`                                               | **PASSED** | 32 built browser files scanned, 0 leaks                                                   |
| `pnpm security:sbom` (CycloneDX `1.6`)                               | **PASSED** | 846 components (`sbom/cyclonedx-sbom.json`)                                               |
| `pnpm security:containers` (Trivy `0.77.0`)                          | **FAILED** | Carried-forward `RISK-008` (`CRITICAL=1, HIGH=33, MEDIUM=37, LOW=7`)                      |

## 3. Separate Reporting: Carried-Forward `RISK-008`

- **Image:** `postgres:17.12-alpine@sha256:af0fdbc877fc571fd90e131fc083cd84b6ab35e2123a34192592c016cffb8428`
- **Fresh Trivy `0.77.0` Counts:** `CRITICAL=1, HIGH=33, MEDIUM=37, LOW=7` (`usr/local/bin/gosu` `stdlib@v1.24.6` + `busybox@1.38.0-r9`).
- **Status:** Open (local development only; bound to `127.0.0.1:5434`, `cap_drop: [ALL]`, `no-new-privileges:true`, managed PostgreSQL planned for production in Part 24). Not suppressed.

## 4. Limitations

- Rate limiting currently uses a bounded single-instance in-memory store (`MAX_STORE_ENTRIES=10,000`); distributed Redis backing is planned for multi-instance production scaling.
- Administrative login endpoints and TOTP MFA enrollment/challenge routes remain deferred to their dedicated roadmap stages.
- No compliance certification or complete security is claimed.
