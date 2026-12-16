# Security Testing Strategy

## Part 01 Implemented Security Tests

- **API Security (`apps/api/tests/security/api-security.test.ts`)**: Helmet headers, `X-Powered-By` removal, production HSTS, CORS allowlist enforcement, arbitrary origin rejection, malformed JSON (`400`), oversized payload (`413`), sanitized internal errors (`500`), rate limiting (`429`), and safe startup/shutdown + port-conflict handling.
- **Environment Validation (`apps/api/tests/unit/env.test.ts`)**: Production isolation, HTTPS non-loopback origin enforcement, malformed URL rejection, non-echoing error messages using synthetic credentials.
- **Repository Security (`security/tests/`)**: Architecture boundary isolation, `.gitignore` & `turbo.json` safety, pnpm `allowBuilds` allowlist enforcement, `.env.example` hygiene, independent frontend header configuration, public directory hygiene, and live synthetic Gitleaks regression tests across `.env.example`, source code, config, client bundles, and accidentally committed `.env` / `backups/` files in disposable Git repositories.
- **Automated Scanners (`security/scripts/`)**: Gitleaks (`secrets.mjs` with separate `gitleaks.toml` and strict `gitleaks-git.toml`), `pnpm audit` + `osv-scanner` (`dependencies.mjs`), Semgrep `1.188.0` via native CLI or read-only Docker (`static-analysis.mjs`, 14 rules), Trivy `0.77.0` container image + Docker Compose IaC scanning (`containers.mjs`), architecture boundary scanner (`architecture-check.mjs`), production bundle leakage scanner (`bundle-check.mjs`), and lockfile-backed CycloneDX 1.6 SBOM generator (`sbom.mjs`).

## Planned Security Testing (Future Parts)

- **Parts 04–05**: Brute-force/lockout tests, session fixation/rotation tests, CSRF negative tests, IDOR / BOLA / BFLA authorization bypass tests.
- **Parts 07, 18, 19**: Concurrent checkout overselling tests, client price-tampering rejection tests, forged/replayed PayHere callback negative tests.
- **Part 08**: Malicious file upload, polyglot/MIME spoofing, and oversized upload rejection tests.
- **Part 23**: Full Playwright E2E security flows, axe-core accessibility verification, OWASP ZAP DAST scan against staging, k6 load/abuse tests, and Trivy container/IaC scanning.
