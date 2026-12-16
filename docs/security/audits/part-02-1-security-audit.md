# Part 02.1 Security Audit Report — Database & Infrastructure Hardening

## 1. Audit Scope & Date

- **Scope**: PostgreSQL 17.2 → 17.12 security upgrade, Trivy container vulnerability & IaC scanning (`pnpm security:containers`), Gitleaks working-tree vs. Git-history separation & regression suite, database integrity & concurrency verification, manifest-verified backup/restore & corruption rejection, clean-install simulation, and full Risk Register (`RISK-001`–`RISK-008`) review.
- **Date**: 2026-12-16

## 2. Security Verification Matrix

| Check                     | Command                      | Exit Code | Status                         | Notes                                                                                                                                                                             |
| ------------------------- | ---------------------------- | --------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency Audit + OSV    | `pnpm security:deps`         | `0`       | **PASSED**                     | `pnpm audit`: 0 vulns; `osv-scanner 2.7.1`: 826 packages, 0 issues                                                                                                                |
| Secret Scanning           | `pnpm security:secrets`      | `0`       | **PASSED**                     | Gitleaks `8.30.1`: working tree + 44 commits clean (`gitleaks.toml` + strict `gitleaks-git.toml`)                                                                                 |
| Architecture Boundaries   | `pnpm security:architecture` | `0`       | **PASSED**                     | 0 boundary violations; server-only DB deps enforced                                                                                                                               |
| Browser Bundle Leakage    | `pnpm security:bundle`       | `0`       | **PASSED**                     | 15 built files scanned; 0 source maps, 0 backend/Prisma/DB markers                                                                                                                |
| CycloneDX 1.6 SBOM        | `pnpm security:sbom`         | `0`       | **PASSED**                     | 826 external + 4 workspace = 830 components, 831 dependency entries                                                                                                               |
| Static Analysis (SAST)    | `pnpm security:sast`         | `0`       | **PASSED**                     | Semgrep `1.188.0` via Docker `:ro` mount; 14 rules, 0 findings                                                                                                                    |
| Container Scanning        | `pnpm security:containers`   | `1`       | **FAILED (Upstream Artifact)** | 0 OS Critical/High CVEs after upgrade to `postgres:17.12-alpine`; 1 Critical / 30 High in upstream `usr/local/bin/gosu` (`stdlib@v1.24.6`) tracked as `RISK-008` (not suppressed) |
| Repository Security Tests | `pnpm security:tests`        | `0`       | **PASSED**                     | 13/13 tests passing (incl. disposable Git repo `.env` & `backups/` leak detection)                                                                                                |

## 3. PostgreSQL Upgrade Security Impact

- **Before (`postgres:17.2-alpine`)**: `CRITICAL=7, HIGH=111, MEDIUM=110, LOW=46, UNKNOWN=1`.
- **After (`postgres:17.12-alpine@sha256:af0fdbc877fc571fd90e131fc083cd84b6ab35e2123a34192592c016cffb8428`)**: `CRITICAL=1, HIGH=30, MEDIUM=31, LOW=3, UNKNOWN=1` — **100% of Alpine OS Critical & High CVEs eliminated** (from 7 Critical / 111 High down to **0 OS Critical / 0 OS High**). All remaining Critical/High CVEs reside exclusively in upstream `usr/local/bin/gosu`.

## 4. Risk Register Status (`RISK-001` through `RISK-008`)

- `RISK-001` (Medium — SAST): **Closed (Part 01.1)**.
- `RISK-002` (Medium — Admin Prod Headers): **Pending Deployment (Part 24)**.
- `RISK-003` (Low — Storefront CSP `unsafe-inline`): **Deferred (Part 12 / Part 23)**.
- `RISK-004` (Low — Public Security Contact): **Pending Deployment (Part 24)**.
- `RISK-005` (Low — In-Memory Rate Limiter): **Deferred (Part 04 / Part 24)**.
- `RISK-006` (Medium — Host Node.js `v22.13.0`): **Open (Host Action Required — upgrade to `v22.24.0` with developer approval)**.
- `RISK-007` (Low — Local Dev Loopback Postgres Without TLS): **Accepted (Dev-Only; production `sslmode=disable` rejected by `env.ts`; TLS enforced in Part 24)**.
- `RISK-008` (Medium — Upstream `gosu` `stdlib@v1.24.6` in `postgres:17.12-alpine`): **Open (Upstream Dev-Only Image Artifact; production uses managed PostgreSQL)**.

## 5. Final Security Gate Assessment

- **First-party application, database role, secret-scanning, dependency, architecture, bundle, SBOM, backup/restore, and SAST controls**: **PASSED (0 confirmed first-party vulnerabilities)**.
- **External / Host / Upstream items tracked transparently without suppression**: `RISK-006` (local host Node.js `v22.13.0`) and `RISK-008` (upstream `gosu` binary inside official `postgres:17.12-alpine` dev image).
