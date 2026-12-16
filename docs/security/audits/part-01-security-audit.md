# Part 01 Security Audit Report — stych&co (Updated for Part 01.1 Final Verification)

## 1. Audit Scope

Full first-party repository, workspace configuration, lockfile, fresh production build artifacts, live HTTP runtime headers, environment validation, and centralized security tooling for **Stage 01 — Part 01 (Project Initialization and Folder Structure)** across `apps/web`, `apps/api`, `apps/admin`, `packages/shared`, `security/`, and root configuration.

## 2. Audit Date

- Initial Part 01 Audit: 2026-12-13 (5 of 6 scanners passed; Semgrep blocked).
- Part 01.1 Final Verification: 2026-12-15 (6 of 6 scanners passed; Semgrep resolved via Docker; SBOM upgraded to 100% lockfile parity; runtime Node.js advisory assessed).

## 3. Repository State

Clean Part 01 working tree (zero staged files, zero commits created by agent). Existing `.git` metadata preserved (42 historical commits scanned by Gitleaks).

## 4. Security Standards Applied

Applicable foundational controls from OWASP ASVS Level 2 (V1, V5, V7, V8, V10, V13, V14), OWASP Top 10, OWASP API Security Top 10, NIST SSDF, and CWE. Passing automated checks does **not** constitute formal compliance certification or complete application security.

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

| Tool                               | Version                                                                | Status                          |
| ---------------------------------- | ---------------------------------------------------------------------- | ------------------------------- |
| Gitleaks                           | `8.30.1`                                                               | Executed (Passed)               |
| pnpm audit                         | pnpm `11.25.0`                                                         | Executed (Passed)               |
| OSV-Scanner                        | `2.7.1`                                                                | Executed (Passed)               |
| Semgrep                            | `1.188.0` (`semgrep/semgrep:latest` via Docker `:ro` mount)            | Executed (Passed)               |
| Architecture Boundary Checker      | `security/scripts/architecture-check.mjs`                              | Executed (Passed)               |
| Browser Bundle Leakage Checker     | `security/scripts/bundle-check.mjs`                                    | Executed (Passed)               |
| CycloneDX 1.6 SBOM Generator       | `security/scripts/sbom.mjs` (`v0.2.0`, direct `pnpm-lock.yaml` parser) | Executed (Passed)               |
| Vitest + Supertest Security Suites | `vitest@5.1.2`, `supertest@7.3.2`                                      | Executed (Passed — 35/35 tests) |

## 9–10. Exact Commands and Exit Codes

| Command                      | Exit Code | Status                                                                                 |
| ---------------------------- | --------- | -------------------------------------------------------------------------------------- |
| `pnpm security:architecture` | `0`       | **Passed**                                                                             |
| `pnpm security:secrets`      | `0`       | **Passed**                                                                             |
| `pnpm security:deps`         | `0`       | **Passed**                                                                             |
| `pnpm security:sast`         | `0`       | **Passed** (14 rules, 30 target files, 0 findings, ~100% parsed)                       |
| `pnpm security:bundle`       | `0`       | **Passed** (15 built files scanned)                                                    |
| `pnpm security:sbom`         | `0`       | **Passed** (675 external + 4 workspace = 679 components, 680 dependency graph entries) |
| `pnpm security:tests`        | `0`       | **Passed** (12/12 repository security tests)                                           |
| `pnpm security:check`        | `0`       | **Passed** (6 of 6 security checks passed)                                             |

## 11. Secret Scanning & Gitleaks Exclusion Assessment

- **Status**: **Passed** (exit `0`).
- **Scope**: Gitleaks `8.30.1` with `--redact` across working tree (~23.37 MB) and full Git history (42 commits, ~15.96 MB).
- **Exclusion Assessment (Part 01 & Part 01.1)**:
  - The 5 allowlisted paths in `security/config/gitleaks.toml` (`apps/web/.next/cache/.rscinfo`, `apps/web/.next/cache/.previewinfo`, `apps/web/.next/prerender-manifest.json`, `apps/web/.next/server/preview-props.json`, `apps/web/.next/server/server-reference-manifest.json`) contain Next.js build-generated server-only preview/RSC encryption keys and are excluded from Git in `.gitignore`.
  - **Live HTTP verification (Part 01.1)**: Probed all 7 corresponding paths (`/.next/*`, `/_next/*`) against live `next start` (`127.0.0.1:3000`); all returned **HTTP 404**. `apps/web/.next/static/` remains scanned by both Gitleaks and `bundle-check.mjs` (0 findings).
  - **Synthetic detection test (Part 01.1)**: Automated Vitest test in `security/tests/secrets/leakage.test.mjs` confirmed Gitleaks returns exit `1` when an intentionally constructed synthetic AWS-shaped credential is scanned with `security/config/gitleaks.toml`.

## 12. Dependency & Runtime Scanning Results

- **Dependency Status**: **Passed** (exit `0`).
  - `pnpm audit --audit-level=moderate`: **No known vulnerabilities found**.
  - `osv-scanner scan source --lockfile pnpm-lock.yaml`: **675 packages scanned, 0 issues found**.
  - Lifecycle scripts: pnpm 11 `allowBuilds` permits only `esbuild: true`.
- **Host Runtime Assessment (`RISK-006`)**:
  - Installed host runtime is `Node.js v22.13.0` (released Jan 7, 2025). Subsequent Node.js 22 LTS security releases (`v22.13.1+`) patched CVEs including `CVE-2025-23083`, `CVE-2025-23084`, `CVE-2025-23085`, and `CVE-2025-22150`.
  - `pnpm audit` and `osv-scanner` audit npm lockfile packages only and do **not** audit the host Node.js binary (`dependencies.mjs` now prints an explicit notice). Upgrading the local host to the latest patched Node.js 22 LTS (or 24 LTS) is recommended.

## 13. Static Analysis (SAST) Results

- **Status**: **Passed** (exit `0`).
- **Tool**: Semgrep `1.188.0` via official Docker image `semgrep/semgrep:latest` (`sha256:6b9720fe4840fd9469f9189ce61a8cfa5ff6200c786e7ef5a822c3ec58f880c8`), executed locally with read-only bind mount (`:ro`) and `--metrics=off` (no source code uploaded).
- **Rules**: 14 reviewed local rules in `security/config/semgrep/foundation.yml` covering dynamic code execution (`CWE-95`), XSS & `javascript:` URLs (`CWE-79`), weak crypto (`CWE-327`), insecure TLS (`CWE-295`), shell execution in apps (`CWE-78`), wildcard/reflected CORS (`CWE-942`), `trust proxy = true` (`CWE-290`), `process.env` logging (`CWE-532`), stack trace exposure (`CWE-209`), enabled browser source maps / `X-Powered-By` (`CWE-200`), hardcoded private keys (`CWE-798`), and frontend-to-backend imports (`CWE-668`).
- **Coverage & Findings**: 30 TS/JS target files across `apps/web`, `apps/api`, `apps/admin`, `packages/shared`, and `security/`; `~100.0%` parsed lines; **0 findings (0 blocking)**.

## 14. Architecture Verification Results

- **Status**: **Passed** (exit `0`). 0 boundary violations across all 4 packages and root config.

## 15. Browser Bundle Leakage Results

- **Status**: **Passed** (exit `0`). 15 freshly built files scanned across `apps/web/.next/static`, `apps/admin/dist`, and `packages/shared/dist`: 0 source maps, 0 backend markers.

## 16. Security Header Results

- **Express API (`127.0.0.1:5000`)**: **Passed** — `X-Powered-By` removed, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, strict API CSP, `Permissions-Policy`, `Cache-Control: no-store`, production `HSTS` verified in tests.
- **Next.js Storefront (`127.0.0.1:3000` prod start)**: **Passed** — `X-Powered-By` removed, CSP (no `unsafe-eval`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, CORP.
- **Vite Admin (`127.0.0.1:4173` preview & `5173` dev)**: **Passed (local preview/dev)** — **Production static-host headers remain Pending (Part 24, `RISK-002`)**.

## 17. Environment Configuration & API Security Tests

- **Status**: **Passed** — 6/6 `env.test.ts`, 4/4 `api.test.ts`, 9/9 `api-security.test.ts`, 12/12 `security/tests/`.

## 18. SBOM Validation Results (Part 01.1)

- **Status**: **Passed** (exit `0`).
- **Discrepancy Resolution**: Initial Part 01 SBOM (`pnpm list`) reported 585 packages vs. OSV-Scanner's 675 packages because `pnpm list` omitted 90 hoisted transitive packages (e.g., `@eslint/core`, `@eslint-community/eslint-utils`).
- **Fix**: Upgraded `security/scripts/sbom.mjs` to parse `pnpm-lock.yaml` (`importers`, `packages`, `snapshots`) and workspace `package.json` files directly.
- **Verified Output**: **675 external lockfile packages** (100% parity with OSV-Scanner) + **4 internal workspace packages** = **679 unique components**, **680 dependency graph entries**, SHA-512 integrity hashes, valid `pkg:npm/` PURLs, and built-in CycloneDX 1.6 structural and referential integrity validation.

## 19–21. Confirmed Vulnerabilities, Remediation & Regression

- **Confirmed first-party vulnerabilities (Critical / High / Medium / Low)**: **0**.
- **Remediated during Part 01 & Part 01.1**:
  - `RISK-001` (Closed): Enabled Semgrep `1.188.0` via Docker `:ro` mount and expanded ruleset to 14 rules.
  - `AUD-01` (Closed): Narrowly scoped Gitleaks allowlist for 5 verified non-HTTP-accessible Next.js server-only files; verified with live HTTP 404 probes and synthetic Gitleaks detection test.
  - `AUD-02` (Closed): Upgraded CycloneDX 1.6 SBOM generator to parse `pnpm-lock.yaml` directly (585 -> 675 external packages, 100% lockfile parity).

## 22. Remaining Risks

Tracked in [`docs/security/risk-register.md`](../risk-register.md):

- `RISK-002` (Medium — Pending Deployment): Static-host production security headers for `apps/admin` (Part 24).
- `RISK-006` (Medium — Host Environment): Local host runs Node.js `v22.13.0`; upgrade to latest patched Node.js 22 LTS (or 24 LTS) and pin patched LTS in Part 02/24 containers.
- `RISK-003` (Low — Deferred): Evaluate nonce-based strict CSP for `apps/web` to remove `script-src 'unsafe-inline'` (Part 12 / Part 23).
- `RISK-004` (Low — Pending): Official vulnerability reporting email address in `SECURITY.md` (Part 24).
- `RISK-005` (Low — Deferred): Redis-backed distributed rate limiting for multi-instance production (Part 04 / Part 24).

## 23. Unavailable Tools

- `trivy` CLI (not applicable in Part 01; container/IaC scanning begins in Part 02).

## 24. Deferred Future Controls

Database roles/TLS (Part 02), Argon2id authentication/sessions/MFA/CSRF/RBAC (Parts 04–05), atomic inventory & server-authoritative checkout (Parts 07, 18), secure media upload validation (Part 08), 3D asset validation (Parts 13–15), PayHere callback verification (Part 19), and live production monitoring/backups/DAST (Parts 23–24).

## 25. Final Security Gate Status

**Completed and verified for the current defined scope (Part 01.1).** All 6 mandatory security checks (`architecture`, `secrets`, `dependencies`, `static-analysis`, `bundle-leakage`, `sbom`) and all 35 automated tests **Passed (exit `0`)** with **0 confirmed first-party vulnerabilities**. Deployment-dependent controls and local host Node.js patch update (`RISK-006`) are explicitly tracked in the Risk Register.
