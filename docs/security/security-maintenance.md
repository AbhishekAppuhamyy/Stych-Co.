# Post-Deployment Security Maintenance Plan

> **Status:** Operational schedule applies upon production launch (Part 24). Do not configure live production monitoring during Part 01.

## Maintenance Cadence

### Daily

- Monitor critical error and security alerts (Sentry, uptime, WAF).
- Verify automated PostgreSQL backup completion.
- Review payment callback anomalies, failed checkout spikes, and suspicious login alerts.

### Weekly

- Review dependency advisories (`pnpm security:deps`, GitHub Dependabot/advisories).
- Review administrative audit logs and security events.
- Triage and patch prioritized vulnerabilities.

### Monthly

- Review staff accounts, RBAC role assignments, and MFA enforcement.
- Review production HTTP headers, CORS allowlists, TLS certificates, and cloud configuration.
- Perform a scheduled database backup restoration drill in an isolated environment.

### Quarterly

- Review and update `docs/security/threat-model.md` and `docs/security/risk-register.md`.
- Conduct authorized security assessments (DAST, dependency/SBOM review, access-control review).
- Review incident response readiness and secret rotation schedules.

### After Major Changes

- Re-run full functional and security verification suites.
- Verify any new trust boundaries, third-party integrations, or CSP adjustments.
- Update architecture, roadmap, and security audit documentation.
