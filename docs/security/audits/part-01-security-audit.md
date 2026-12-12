# Part 01 Security Audit Report — stych&co

## 1. Audit Scope

Full first-party repository, workspace configuration, lockfile, build artifacts, HTTP runtime headers, environment validation, and centralized security tooling for **Stage 01 — Part 01 (Project Initialization and Folder Structure)** across `apps/web`, `apps/api`, `apps/admin`, `packages/shared`, `security/`, and root configuration.

## 2. Audit Date

2026-12-13

## 3. Repository State

Clean Part 01 initialization in working tree (no staged changes, no new commits). Existing `.git` metadata preserved (41 historical commits scanned by Gitleaks).

## 4. Security Standards Applied

Applicable foundational controls from OWASP ASVS Level 2 (V1, V5, V7, V8, V10, V13, V14), OWASP Top 10, OWASP API Security Top 10, NIST SSDF, and CWE. Passing automated checks does **not** represent formal compliance certification.

## 5. Threat Model Summary

Detailed in [`docs/security/threat-model.md`](../threat-model.md). Active Part 01 threats addressed: secret/backend leakage into browser bundles or Git, malicious install scripts or vulnerable dependencies, arbitrary CORS origin reflection, payload/request DoS, and verbose error/metadata disclosure.

## 6. Trust Boundaries

- **TB-1**: Browser → `apps/web` (Next.js independent HTTP security headers).
- **TB-2**: Browser → `apps/admin` (separate origin/app, strict CSP, `no-store`).
- **TB-3**: Frontends / external HTTP clients → `apps/api` (explicit CORS allowlist, Helmet, `16kb` body limit, rate limiting, Zod env validation).
- **TB-4**: Frontend bundles ↔ Backend code/env (enforced by `architecture-check.mjs`, `bundle-check.mjs`, disabled browser source maps).

## 7. Reviewed First-Party Files

All first-party source, configuration, test, and security script files under root, `apps/web`, `apps/api`, `apps/admin`, `packages/shared`, `security/`, and `docs/`.

## 8. Security Tools and Versions

| Tool                               | Version                                   | Status      |
| ---------------------------------- | ----------------------------------------- | ----------- |
| Gitleaks                           | `8.30.1`                                  | Executed    |
| pnpm audit                         | pnpm `11.25.0`                            | Executed    |
| OSV-Scanner                        | `2.7.1`                                   | Executed    |
| Architecture Boundary Checker      | `security/scripts/architecture-check.mjs` | Executed    |
| Browser Bundle Leakage Checker     | `security/scripts/bundle-check.mjs`       | Executed    |
| CycloneDX 1.6 SBOM Generator       | `security/scripts/sbom.mjs`               | Executed    |
| Vitest + Supertest Security Suites | `vitest@5.1.2`, `supertest@7.3.2`         | Executed    |
| Semgrep                            | Not installed                             | **Blocked** |

## 9–10. Exact Commands and Exit Codes

| Command                      | Exit Code | Status                                                       |
| ---------------------------- | --------- | ------------------------------------------------------------ |
| `pnpm security:architecture` | `0`       | **Passed**                                                   |
| `pnpm security:secrets`      | `0`       | **Passed**                                                   |
| `pnpm security:deps`         | `0`       | **Passed**                                                   |
| `pnpm security:sast`         | `2`       | **Blocked** (`semgrep` CLI not installed)                    |
| `pnpm security:bundle`       | `0`       | **Passed**                                                   |
| `pnpm security:sbom`         | `0`       | **Passed** (`sbom/cyclonedx-sbom.json`, 585 unique packages) |
| `pnpm security:tests`        | `0`       | **Passed** (10/10 repository security tests)                 |
| `pnpm security:check`        | `2`       | **Blocked** (5 passed, 1 blocked: `static-analysis`)         |

## 11. Secret Scanning Results

- **Status**: **Passed** (exit `0`).
- **Scope**: Gitleaks `8.30.1` with `--redact` across working tree (~23.18 MB) and full Git history (41 commits, ~15.68 MB).
- **Initial Triage (False Positive / Build Artifact Investigation)**: Initial working-tree scan flagged 8 `generic-api-key` matches exclusively inside 5 Next.js build-generated server-only files (`apps/web/.next/cache/.rscinfo`, `apps/web/.next/cache/.previewinfo`, `apps/web/.next/prerender-manifest.json`, `apps/web/.next/server/preview-props.json`, `apps/web/.next/server/server-reference-manifest.json`). Investigation confirmed these are ephemeral per-build Next.js preview/RSC encryption keys, are excluded from Git via `.gitignore`, and do **not** appear in browser-accessible `apps/web/.next/static/` (0 findings). A narrowly scoped allowlist was added to `security/config/gitleaks.toml` for those 5 exact server-only paths while keeping `.next/static/` and all first-party source code scanned. Re-run passed with **0 leaks** in both working tree and Git history.

## 12. Dependency Scanning Results

- **Status**: **Passed** (exit `0`).
- `pnpm audit --audit-level=moderate`: **No known vulnerabilities found**.
- `osv-scanner scan source --lockfile pnpm-lock.yaml`: **675 packages scanned, 0 issues found**.
- Lifecycle scripts: pnpm 11 `allowBuilds` explicitly permits only `esbuild: true`.

## 13. Static Analysis (SAST) Results

- **Status**: **Blocked** (exit `2`).
- `security/config/semgrep/foundation.yml` is authored and formatted, but `semgrep` CLI is not installed in the Windows host environment. Per policy, this check is explicitly reported as **Blocked** (never Passed).

## 14. Architecture Verification Results

- **Status**: **Passed** (exit `0`).
- Verified 0 frontend-to-backend imports (`@stychco/api` / `apps/api`), browser-safe `packages/shared`, no `apps/web/src/app/admin`, single root `pnpm-lock.yaml`, clean `public/` directories, and no sensitive `NEXT_PUBLIC_`/`VITE_` keys.

## 15. Browser Bundle Leakage Results

- **Status**: **Passed** (exit `0`).
- 15 built files scanned across `apps/web/.next/static`, `apps/admin/dist`, and `packages/shared/dist`: **0 browser source maps**, **0 backend config/module markers**.

## 16. Security Header Results

- **Express API (`127.0.0.1:5000`)**: **Passed** — `X-Powered-By` removed, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, strict API CSP (`default-src 'none'`), `Permissions-Policy`, `Cache-Control: no-store`, production `HSTS` verified in tests.
- **Next.js Storefront (`127.0.0.1:3000` prod start)**: **Passed** — `X-Powered-By` removed, CSP (no `unsafe-eval`), HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, COOP, CORP.
- **Vite Admin (`127.0.0.1:4173` preview & `5173` dev)**: **Passed (local preview/dev)** — strict CSP (`script-src 'self'` in preview), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cache-Control: no-store`. **Production static-host headers remain Pending (Part 24).**

## 17. Environment Configuration Results

- **Status**: **Passed** (6/6 unit tests in `apps/api/tests/unit/env.test.ts`).
- Verified production refuses to inherit development defaults, requires HTTPS non-loopback `STOREFRONT_URL` and `ADMIN_URL`, rejects malformed/credentialed URLs, and never echoes raw env values in error messages.

## 18. API Security Test Results

- **Status**: **Passed** (9/9 tests in `apps/api/tests/security/api-security.test.ts`, 4/4 integration tests in `apps/api/tests/integration/api.test.ts`).
- Verified CORS allowlist/rejection, malformed JSON (`400`), oversized payload >16KB (`413`), sanitized `500` errors without stack traces/file paths, rate limiting (`429`), graceful shutdown, and port-conflict (`EADDRINUSE`) failure without false startup logging.

## 19–21. Confirmed Vulnerabilities, Remediation & Regression

- **Confirmed Critical / High / Medium / Low vulnerabilities in first-party code**: **0**.
- **Remediated Operational/Tooling Issues during Audit**:
  - `AUD-01` (Informational): Narrowly scoped Gitleaks allowlist for 5 verified server-only Next.js build manifests; regression verified (`pnpm security:secrets` exit `0`, `leakage.test.mjs` passed).
  - `AUD-02` (Informational): Replaced `@cyclonedx/cyclonedx-npm` with native pnpm CycloneDX 1.6 SBOM generator (`security/scripts/sbom.mjs`) to resolve pnpm 11 `--all` incompatibility; regression verified (`pnpm security:sbom` exit `0`).

## 22. Remaining Risks

Tracked in [`docs/security/risk-register.md`](../risk-register.md):

- `RISK-001` (Medium — Environment Limitation): `semgrep` CLI not installed locally.
- `RISK-002` (Medium — Pending Deployment): Static-host production security headers for `apps/admin` (Part 24).
- `RISK-003` (Low — Deferred): Evaluate nonce-based strict CSP for `apps/web` to remove `script-src 'unsafe-inline'` (Part 12 / Part 23).
- `RISK-004` (Low — Pending): Official vulnerability reporting email address in `SECURITY.md` (Part 24).
- `RISK-005` (Low — Deferred): Redis-backed distributed rate limiting for multi-instance production (Part 04 / Part 24).

## 23. Unavailable Tools

- `semgrep` CLI (blocked `pnpm security:sast`).
- `trivy` CLI (not applicable in Part 01; Docker/containers begin in Part 02).

## 24. Deferred Future Controls

Database roles/TLS (Part 02), Argon2id authentication/sessions/MFA/CSRF/RBAC (Parts 04–05), atomic inventory & server-authoritative checkout (Parts 07, 18), secure media upload validation (Part 08), 3D asset validation (Parts 13–15), PayHere callback verification (Part 19), and live production monitoring/backups/DAST (Parts 23–24).

## 25. Final Security Gate Status

**Implementation completed, security verification incomplete (1 blocked external CLI check: `semgrep` not installed on local Windows host).** All 5 executable security scanners, all 19 API tests, and all 10 repository security tests **Passed** with **0 confirmed vulnerabilities**.
