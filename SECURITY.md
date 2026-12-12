# Security Policy — stych&co

## Security Principles

The **stych&co** platform is built on a security-first foundation aligned with applicable controls from OWASP ASVS Level 2 (and selected Level 3 controls for authentication, authorization, and payments), OWASP Top 10, OWASP API Security Top 10, NIST SSDF, CWE, and PCI DSS (as applicable to hosted payment integration).

Core principles:

- Least privilege and deny-by-default authorization.
- Explicit trust boundaries: `apps/api` is the sole authoritative backend for authentication, authorization, pricing, inventory, and payment verification.
- Defense in depth across storefront, admin dashboard, and API.
- Zero hardcoded secrets and continuous automated verification.

## Reporting a Vulnerability

> **Pending Project Requirement:** An official public security contact email address and disclosure channel have not yet been established during Part 01. Until a dedicated security contact is configured prior to public launch (Part 24), report security issues privately through the repository maintainer's direct private channel. Do **not** open public GitHub issues for unpatched security vulnerabilities.

When reporting a vulnerability, please include:

- Affected application or component (`apps/web`, `apps/api`, `apps/admin`, `packages/shared`, or infrastructure).
- Reproduction steps and impact assessment.
- Any relevant proof-of-concept using non-destructive, synthetic data.

## Authorized Testing Boundaries

- Only authorized security testing against local development or explicitly designated staging environments is permitted.
- Never perform unauthorized testing against third-party services (e.g., PayHere, Cloudinary, Resend) or live production systems without written authorization.

## Supported Releases

The platform is currently in **Stage 01 — Part 01 (Project Foundation)** and has no public production releases yet. Supported release versions will be published upon commercial launch (Part 24).

## Secret Exposure Response

If a real credential, API key, or private key is ever committed or exposed:

1. Immediately revoke and rotate the exposed credential at the issuing provider.
2. Audit provider access logs for unauthorized usage.
3. Never print or copy raw secret values into issue trackers, chat logs, or reports.
4. Coordinate repository history remediation manually with the repository owner.

## Detailed Security Documentation

- [`docs/security/security-policy.md`](docs/security/security-policy.md)
- [`docs/security/threat-model.md`](docs/security/threat-model.md)
- [`docs/security/secrets-management.md`](docs/security/secrets-management.md)
- [`docs/security/incident-response.md`](docs/security/incident-response.md)
- [`docs/security/security-maintenance.md`](docs/security/security-maintenance.md)
