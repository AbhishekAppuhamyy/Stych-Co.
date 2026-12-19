# Part 02.1 Security Audit Report — Final Outstanding Security Verification

## 1. Audit Scope & Date

- **Scope**: Node.js `v22.24.0` runtime upgrade (`RISK-006`), pinned Trivy `0.77.0` 4-variant PostgreSQL 17.12 container comparison (`RISK-008`), pinned Semgrep `1.188.0` fresh SAST verification (`40` first-party files), Gitleaks working-tree vs. Git-history separation & regression suite, manifest-verified backup/restore, clean-install simulation, and full 15-command regression on Node.js `v22.24.0`.
- **Date**: 2026-12-19

## 2. Final Verification Matrix (Node.js `v22.24.0`)

| Check                                 | Command                                      | Exit Code | Status     | Evidence                                                                                                                                                                                                          |
| ------------------------------------- | -------------------------------------------- | --------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frozen Lockfile                       | `pnpm install --frozen-lockfile`             | `0`       | **PASSED** | All 5 workspace projects up to date                                                                                                                                                                               |
| Formatting / Lint / Typecheck / Build | `format:check`, `lint`, `typecheck`, `build` | `0`       | **PASSED** | All 4 packages built & checked cleanly                                                                                                                                                                            |
| Automated Tests                       | `pnpm test`                                  | `0`       | **PASSED** | **50/50 tests** across 13 test files                                                                                                                                                                              |
| Database Infrastructure               | `pnpm db:check`                              | `0`       | **PASSED** | `stychco_postgres` (`17.12`) healthy, Prisma valid & up to date                                                                                                                                                   |
| Dependencies                          | `pnpm security:deps`                         | `0`       | **PASSED** | `pnpm audit`: 0 vulns; `osv-scanner 2.7.1`: 826 packages, 0 issues                                                                                                                                                |
| Secrets                               | `pnpm security:secrets`                      | `0`       | **PASSED** | Gitleaks `8.30.1`: working tree + 44 Git commits clean                                                                                                                                                            |
| Static Analysis (SAST)                | `pnpm security:sast`                         | `0`       | **PASSED** | Pinned Semgrep `1.188.0`: 14 rules, **40 files**, ~100% parsed, **0 findings** (9.4s)                                                                                                                             |
| Architecture Boundaries               | `pnpm security:architecture`                 | `0`       | **PASSED** | 0 violations; server-only DB deps enforced                                                                                                                                                                        |
| Browser Bundle Leakage                | `pnpm security:bundle`                       | `0`       | **PASSED** | 15 built files; 0 source maps, 0 backend/Prisma/DB markers                                                                                                                                                        |
| SBOM                                  | `pnpm security:sbom`                         | `0`       | **PASSED** | CycloneDX 1.6: 826 external + 4 workspace = 830 components, 831 dependency entries                                                                                                                                |
| Container Image & Compose             | `pnpm security:containers`                   | `1`       | **FAILED** | Compose hardening PASSED; Trivy `0.77.0` flagged upstream `gosu` (`stdlib@v1.24.6`: 1 Crit + 30 High) and `busybox@1.38.0-r9` (`CVE-2026-124747`: 3 High) in `postgres:17.12-alpine` (`RISK-008`, not suppressed) |
| Combined Security Suite               | `pnpm security:check`                        | `1`       | **FAILED** | 6 of 7 checks PASSED; `containers` FAILED solely due to upstream `RISK-008`                                                                                                                                       |

## 3. `RISK-006` & `RISK-008` Status

- **`RISK-006` (Host Node.js Runtime)**: **CLOSED (2026-12-19)** — Upgraded from `v22.13.0` to **`v22.24.0`**, `.nvmrc` & `package.json` updated, full 15-command regression verified.
- **`RISK-008` (Official `postgres:17.12-alpine` Upstream CVEs)**: **OPEN — Proposed Dev-Only Risk Acceptance (Awaiting Developer Review)** — `postgres:17.12-alpine` is empirically the cleanest official PostgreSQL 17.12 image (34 Crit/High vs. 105 in `17.12-trixie` and 125 in `17.12-bookworm`). Compensating controls: localhost-only `127.0.0.1:5434`, `no-new-privileges:true`, `cap_drop: [ALL]`, least-privilege non-superuser roles, `gosu` entrypoint-only execution, and managed PostgreSQL in production (Part 24). **Developer decision required** to approve temporary dev-only acceptance while tracking upstream `postgres:17.x-alpine` image rebuilds.

## 4. Final Gate Statement

- **All first-party code, database, secret-scanning, dependency, SAST, architecture, bundle, SBOM, and Node.js runtime (`v22.24.0`) security controls**: **PASSED** with **0 confirmed first-party vulnerabilities**.
- **Single open upstream container finding (`RISK-008`)**: Transparently reported as **FAILED** in `pnpm security:containers` / `pnpm security:check` (never suppressed) and submitted for explicit developer review.
