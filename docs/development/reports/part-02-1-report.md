# Part 02.1 Implementation Report — Database & Infrastructure Security Hardening (Final)

## 1. Initial Audit Findings

- **PostgreSQL baseline**: `postgres:17.2-alpine` (`sha256:7e5df973...`, Alpine `3.21.2`) had `CRITICAL=7, HIGH=111, MEDIUM=110, LOW=46, UNKNOWN=1` under Trivy `0.77.0`.
- **Host Node.js baseline**: `v22.13.0` (`RISK-006`).
- **Semgrep execution bottleneck**: Mounting full repo root (`node_modules/` + `.next/`) over Windows Docker virtiofs caused Semgrep to stall for several minutes.

## 2. Node.js Upgrade (`RISK-006` — CLOSED)

- **Before**: `v22.13.0` | **After**: **`v22.24.0`** (`pnpm` `11.25.0`).
- **Method**: Installed with explicit developer approval via `winget install --id OpenJS.NodeJS.22 --version 22.24.0 --exact` (`WINGET_EXIT: 0`, installer hash verified).
- **Repository alignment**: Updated `.nvmrc` to `22.24.0` and root `package.json` `engines.node` to `>=22.24.0`.
- **Regression**: All 4 workspace builds, 50/50 tests, `pnpm install --frozen-lockfile`, `pnpm db:check`, and all first-party security checks **PASSED** on `v22.24.0`. **`RISK-006` is CLOSED.**

## 3. PostgreSQL Upgrade & Container Variant Comparison (`RISK-008`)

- **Upgraded**: `postgres:17.2-alpine` → `postgres:17.12-alpine@sha256:af0fdbc877fc571fd90e131fc083cd84b6ab35e2123a34192592c016cffb8428` (in-place upgrade preserving `stychco_pgdata`, `stychco_dev`, `stychco_test`, roles, and all 4 seed records).
- **Trivy Scanner Pinned**: `aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36` (no `:latest`).
- **Official PostgreSQL 17.12 Variant Comparison (Trivy `0.77.0`, 2026-12-19 DB)**:

| Variant                                                   | Critical | High   | Medium | Low   | OS Crit/High                                   | `usr/local/bin/gosu` Crit/High |
| --------------------------------------------------------- | -------- | ------ | ------ | ----- | ---------------------------------------------- | ------------------------------ |
| **`postgres:17.12-alpine@sha256:af0fdbc8...`** _(Pinned)_ | **1**    | **33** | **37** | **7** | **3** (`busybox@1.38.0-r9`, `CVE-2026-124747`) | **31** (`stdlib@v1.24.6`)      |
| `postgres:17.12-alpine3.25`                               | 1        | 33     | 37     | 7     | 3                                              | 31                             |
| `postgres:17.12-trixie` (Debian 13.8)                     | 2        | 103    | 198    | 154   | 74                                             | 31                             |
| `postgres:17.12-bookworm` (Debian 12.15)                  | 4        | 121    | 310    | 205   | 94                                             | 31                             |

- **Conclusion**: `postgres:17.12-alpine` is the cleanest official PostgreSQL 17.12 image available. No upstream official variant eliminates `usr/local/bin/gosu` (`stdlib@v1.24.6`) or `busybox@1.38.0-r9` yet. Findings are **not suppressed**; `RISK-008` is documented with compensating controls and a **proposed development-only risk acceptance awaiting explicit developer review**.

## 4. Fresh Semgrep SAST Results

- **Pinned Image**: `semgrep/semgrep:1.188.0@sha256:6b9720fe4840fd9469f9189ce61a8cfa5ff6200c786e7ef5a822c3ec58f880c8`.
- **Execution Fix**: `security/scripts/static-analysis.mjs` now stages only first-party target files + `foundation.yml` into a temporary read-only mount (`os.tmpdir()`), eliminating Windows Docker `node_modules` traversal.
- **Result**: **PASSED (exit `0`, 9.4s)** — 14 rules across **40 first-party TS/JS files** (including `containers.mjs`, `backup.mjs`, `restore.mjs`, `leakage.test.mjs`, `database.test.ts`), `~100.0%` parsed lines, **0 findings**.

## 5. Full Regression Verification Results (Node.js `v22.24.0`)

| Command                          | Exit Code | Status                                                                                                                       |
| -------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile` | `0`       | **PASSED**                                                                                                                   |
| `pnpm format:check`              | `0`       | **PASSED**                                                                                                                   |
| `pnpm lint`                      | `0`       | **PASSED**                                                                                                                   |
| `pnpm typecheck`                 | `0`       | **PASSED**                                                                                                                   |
| `pnpm build`                     | `0`       | **PASSED**                                                                                                                   |
| `pnpm test`                      | `0`       | **PASSED** (50/50 tests: `@stychco/shared` 2, `@stychco/api` 33, `@stychco/web` 1, `@stychco/admin` 1, `security/tests/` 13) |
| `pnpm db:check`                  | `0`       | **PASSED**                                                                                                                   |
| `pnpm security:deps`             | `0`       | **PASSED** (`pnpm audit`: 0 vulns; `osv-scanner`: 826 packages, 0 issues)                                                    |
| `pnpm security:secrets`          | `0`       | **PASSED** (Gitleaks `8.30.1`, working tree + 44 commits clean)                                                              |
| `pnpm security:sast`             | `0`       | **PASSED** (Semgrep `1.188.0`, 14 rules, 40 files, 0 findings)                                                               |
| `pnpm security:architecture`     | `0`       | **PASSED** (0 boundary violations)                                                                                           |
| `pnpm security:bundle`           | `0`       | **PASSED** (15 built files, 0 source maps, 0 leaks)                                                                          |
| `pnpm security:sbom`             | `0`       | **PASSED** (CycloneDX 1.6, 830 components, 831 dependency entries)                                                           |
| `pnpm security:containers`       | `1`       | **FAILED** (upstream `postgres:17.12-alpine` `gosu` & `busybox` CVEs — `RISK-008`, not suppressed)                           |
| `pnpm security:check`            | `1`       | **FAILED** (6 of 7 checks PASSED; `containers` FAILED due to `RISK-008`)                                                     |

## 6. Git Safety & Final Readiness

- **Git Safety**: Zero files staged, zero commits created, zero pushes performed.
- **Outstanding Developer Decision**: Review and decide on **proposed dev-only risk acceptance for `RISK-008`** (upstream `postgres:17.12-alpine` local dev image CVEs; production uses managed PostgreSQL).
- **Readiness for Part 03**: Ready for Part 03 upon your review of `RISK-008` and explicit approval to begin Part 03.
