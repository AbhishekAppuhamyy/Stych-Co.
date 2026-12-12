# Master Security Policy

## Standards Baseline

**stych&co** adopts applicable controls from:

- **OWASP ASVS Level 2**, plus selected **Level 3** controls for authentication, administrative authorization, and payment integrity.
- **OWASP Top 10** and **OWASP API Security Top 10**.
- **OWASP Web Security Testing Guide (WSTG)** and **OWASP Cheat Sheet Series**.
- **NIST SSDF**, **CWE**, **CIS Benchmarks**, and applicable **PCI DSS** obligations for hosted payment integration (PayHere).

> Passing automated security tools does **not** constitute OWASP ASVS or PCI DSS compliance certification. Independent assessment is required for formal compliance claims.

## Core Security Principles

1. **Least privilege & deny-by-default authorization**: All protected backend operations require explicit authentication and authorization checks in `apps/api`.
2. **Explicit trust boundaries**: Frontends (`apps/web`, `apps/admin`) and client inputs are untrusted. Pricing, inventory, promotions, discounts, order transitions, and payment verification belong exclusively to `apps/api`.
3. **Defense in depth**: Independent security headers per application, strict CORS allowlisting, input validation, rate limiting, and sanitized error handling.
4. **Data minimization & safe failure**: Minimal public status payloads, no stack traces or file paths in API responses, no raw card/CVV storage.
5. **Continuous verification**: Every implementation part undergoes secret scanning, dependency auditing, architecture boundary checks, static analysis, negative security testing, and documented audit reporting.

## Implemented vs. Planned Controls

- **Implemented (Part 01)**: Express HTTP security (Helmet, strict CORS allowlist, 16KB body limit, rate limiting, sanitized error/404 responses, Zod env validation, bounded graceful shutdown), independent storefront/admin security headers, disabled production browser source maps, centralized `security/` scripts and tests, Gitleaks/OSV-Scanner/pnpm audit/CycloneDX SBOM integration.
- **Planned (Parts 02–24)**: PostgreSQL least-privilege roles and TLS (Part 02), Argon2id authentication, HTTP-only cookie sessions/MFA/CSRF (Part 04), RBAC & object-level authorization (Parts 04–05), atomic inventory reservations and server-authoritative checkout (Parts 07, 18), PayHere callback verification (Part 19), secure media uploads (Part 08), production edge headers, monitoring, and backups (Part 24).
