# Part 02 Security Audit Report — Database & Infrastructure

## 1. Audit Scope & Date

- **Scope**: Docker Compose PostgreSQL infrastructure, least-privilege database roles, Prisma 7 ORM integration, migrations, idempotent seeding, API environment validation, Pino structured logging & redaction, `/health/live` & `/health/ready`, backup/restore scripts, and full repository security verification.
- **Date**: 2026-12-16

## 2. Security Controls Verified

| Control Area                           | Verification Evidence                                                                                                                                                                  | Status     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| PostgreSQL image & container hardening | `postgres:17.2-alpine`, localhost-only `127.0.0.1:5434`, `no-new-privileges:true`, `cap_drop: [ALL]` + minimal caps, no Docker socket mount, named volume preserved                    | **PASSED** |
| Least-privilege DB roles               | `database.test.ts`: `stychco_app` verified `rolsuper=false`, `rolcreatedb=false`, `rolcreaterole=false`; `CREATE TABLE` (`permission denied`) & `DROP TABLE` (`must be owner`) blocked | **PASSED** |
| Server-only DB boundary                | `architecture-check.mjs` & `bundle-check.mjs`: zero `prisma`/`@prisma/client`/`pg`/`DATABASE_URL` in `apps/web`, `apps/admin`, `packages/shared`, or built client bundles              | **PASSED** |
| SQL injection prevention               | Parameterized Prisma Client & tagged `$queryRaw` queries across `prisma.ts` and `seed.ts`                                                                                              | **PASSED** |
| Env & credential protection            | `env.test.ts`: `DATABASE_URL` required in prod, `sslmode=disable` & `TEST_DATABASE_URL` rejected in prod, raw DB passwords redacted from `EnvValidationError`                          | **PASSED** |
| Log redaction                          | `logger.test.ts`: Pino redacts passwords, tokens, cookies, auth headers, DB URLs, API keys, and PII; `redactConnectionStrings` strips embedded PG credentials                          | **PASSED** |
| Health endpoint safety                 | `health.test.ts`: `/health/ready` returns `503` without credentials, connection strings, or stack traces when DB unavailable                                                           | **PASSED** |
| Backup confidentiality & safety        | `backups/` gitignored; `restore.mjs` verifies SHA-256, refuses protected/existing DBs and `NODE_ENV=production`                                                                        | **PASSED** |
| Dependency supply chain                | `pnpm-workspace.yaml` `allowBuilds` restricted to `@prisma/engines`, `esbuild`, `prisma`; `pnpm audit` + `osv-scanner` (826 packages, 0 issues)                                        | **PASSED** |
| Secret scanning                        | Gitleaks `8.30.1`: working tree + 43 Git commits clean; synthetic credential detection test passing                                                                                    | **PASSED** |
| Static analysis (SAST)                 | Semgrep `1.188.0` via Docker `:ro` mount: 14 rules on 39 files, ~100% parsed, 0 findings                                                                                               | **PASSED** |
| SBOM integrity                         | CycloneDX 1.6: 826 external + 4 workspace = 830 components, 831 dependency graph entries, schema validated                                                                             | **PASSED** |

## 3. Confirmed Findings & Remediation During Part 02

| ID            | Severity                       | Finding                                                                                                                                                   | Remediation & Verification                                                                                                                                                                                                                               | Status       |
| ------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `P02-DEP-001` | **High (CVSS 8.7)**            | Transitive `effect@3.20.0` via `prisma>@prisma/config>effect` affected by `GHSA-7589-6fvf-x4pw` (ReDoS in `Schema.TemplateLiteral`, fixed in `>=3.22.1`). | Added `overrides: { effect: "^3.22.1" }` in `pnpm-workspace.yaml` (scoped to `^3.22.1` to preserve `@prisma/config` compatibility). Re-verified: `pnpm audit` = 0 vulns, `osv-scanner` (826 packages) = 0 issues, `pnpm db:check` & all 47 tests PASSED. | **RESOLVED** |
| `P02-SEC-001` | Informational (Local Artifact) | Gitleaks `dir` scan flagged lines 6 & 8 of local gitignored `.env`. Zero tracked/committed files affected.                                                | Added narrowly scoped working-tree allowlist for gitignored local `.env` / `apps/*/.env(.local)` / `backups/` in `security/config/gitleaks.toml` while keeping `gitleaks git` and `.env.example` fully scanned. Re-verified: exit `0`.                   | **RESOLVED** |

## 4. Remaining Risks

- `RISK-006` (Medium — Host Environment): Local Node.js `v22.13.0` upgrade pending developer approval.
- `RISK-002` (Medium — Pending Part 24): Static-host production security headers for `apps/admin`.
- `RISK-003`, `RISK-004`, `RISK-005`, `RISK-007` (Low): Documented in `docs/security/risk-register.md`.

## 5. Final Part 02 Security Gate Status

**PASSED — Part 02 database and infrastructure security controls are implemented and verified with 0 unresolved Critical or High vulnerabilities.**
