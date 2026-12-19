# Part 04.1 Security Audit Report — Authentication Database & Security Foundations

- **Date:** 2026-12-19
- **Scope:** Authentication database models, migration, Argon2id password hashing, opaque session management, RBAC authorization, CSRF protection, AES-256-GCM MFA secret encryption, audit event redaction, and shared auth contracts.
- **Part 04.1 First-Party Findings:** **0 Critical, 0 High, 0 Medium, 0 Low** (1 transient Gitleaks finding on synthetic test hex literals was remediated by replacing static high-entropy hex fixtures with low-entropy synthetic fixtures).
- **Carried-Forward Infrastructure Risk:** `RISK-008` (upstream CVEs in local dev `postgres:17.12-alpine` image — reported separately below, never suppressed).

## 1. Threat Model & Trust Boundary Review

New trust boundaries introduced in Part 04.1:

- **Credential storage boundary:** Passwords hashed via Argon2id (`19 MiB / t=2 / p=1`, ~22.5 ms); TOTP secrets encrypted via `AES-256-GCM` with unique 96-bit nonces and external `MFA_ENCRYPTION_KEY`; session/verification/reset/recovery tokens stored strictly as domain-separated SHA-256 digests.
- **Session context boundary:** Separate customer (`CUSTOMER`) and administrative (`ADMIN`) cookie names, idle/absolute TTLs, and `SameSite` policies (`lax` vs `strict`). Customer-only users are explicitly blocked from authenticating in `ADMIN` context.
- **Privilege escalation boundary:** `.strict()` Zod schemas reject client-supplied `roles`, `isAdmin`, or `accountStatus`; `assertCanAssignRole` restricts privileged role assignment to `ADMIN`-context actors with `staff.manage`; zero default admin credentials are seeded.
- **Replay & race-condition boundary:** Email verification tokens, password reset tokens, and MFA recovery codes are consumed atomically via conditional `updateMany` inside transactions; verified under 5x concurrent `Promise.all` replay tests in `stychco_test`.
- **Client bundle boundary:** `security/scripts/architecture-check.mjs` now explicitly forbids `argon2` (alongside `prisma`, `@prisma/client`, `pg`) in `apps/web`, `apps/admin`, and `packages/shared`.

## 2. Security Verification Matrix

| Security Control / Command                                                   | Tool & Version                     | Status     | Evidence                                                                  |
| ---------------------------------------------------------------------------- | ---------------------------------- | ---------- | ------------------------------------------------------------------------- |
| Architecture Boundaries (`pnpm security:architecture`)                       | Custom guard                       | **PASSED** | 0 violations across all 4 workspaces                                      |
| Secret Scanning (`pnpm security:secrets`)                                    | Gitleaks `8.30.1`                  | **PASSED** | 0 leaks (working tree + 47 Git commits)                                   |
| Dependency Scanning (`pnpm security:deps`)                                   | `pnpm audit` + OSV-Scanner `2.7.1` | **PASSED** | 842 packages scanned, 0 vulnerabilities                                   |
| Static Analysis (`pnpm security:sast`)                                       | Semgrep `1.188.0` (pinned digest)  | **PASSED** | 14 rules across 101 files, 0 findings                                     |
| Browser Bundle Leakage (`pnpm security:bundle`)                              | Custom scanner                     | **PASSED** | 32 built files scanned, 0 leaks                                           |
| SBOM Generation (`pnpm security:sbom`)                                       | CycloneDX `1.6`                    | **PASSED** | 846 components (`sbom/cyclonedx-sbom.json`)                               |
| Security Regression Tests (`pnpm security:tests` + API security/integration) | Vitest `5.1.2`                     | **PASSED** | 14 security tests + 49 API tests (incl. 6 auth integration + 6 auth unit) |
| Container Scanning (`pnpm security:containers`)                              | Trivy `0.77.0` (pinned digest)     | **FAILED** | Existing `RISK-008` (`CRITICAL=1, HIGH=33, MEDIUM=37, LOW=7`)             |

## 3. Separate Reporting: Carried-Forward `RISK-008`

- **Image:** `postgres:17.12-alpine@sha256:af0fdbc877fc571fd90e131fc083cd84b6ab35e2123a34192592c016cffb8428`
- **Fresh Trivy `0.77.0` Counts:** `CRITICAL=1`, `HIGH=33`, `MEDIUM=37`, `LOW=7` (`usr/local/bin/gosu` `stdlib@v1.24.6` + `busybox@1.38.0-r9`).
- **Status:** Open (development-only container; not deployed to production; bound to `127.0.0.1:5434` with `cap_drop: [ALL]` and `no-new-privileges:true`). Not suppressed; tracked in [risk-register.md](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/docs/security/risk-register.md).

## 4. Audit Limitations & Next Security Steps

- Part 04.1 covers authentication foundations only; public auth endpoints, login rate limiting, account lockout HTTP responses, email delivery, and live TOTP enrollment/verification will be audited in Part 04.2.
- Live browser verification remains `BLOCKED` on this host until Chrome remote debugging (`DevToolsActivePort`) is enabled.
- No compliance certification or complete security is claimed.
