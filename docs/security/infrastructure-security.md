# infrastructure security

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Configure appropriate:

- API request rate limits.
- Authentication rate limits.
- Payment initiation limits.
- Password reset limits.
- Upload limits.
- Search limits.
- Pagination limits.
- Request timeouts.
- Connection timeouts.
- Database connection pool limits.
- Background job concurrency limits.
- Resource quotas.
- Request body limits.

Use endpoint-specific limits based on risk.

Apply distributed rate limiting when multiple backend instances are introduced.

Configure proxy trust correctly for the actual deployment topology.

Do not blindly trust arbitrary forwarded headers.

Prevent client IP spoofing from bypassing rate limits.

Evaluate bot protection for login, registration, checkout and high-abuse endpoints.

Use CDN and WAF protections when deploying publicly.

Do not treat a WAF as a replacement for secure application code.

Ensure rate limiting does not unintentionally prevent legitimate payment callbacks.

When Docker infrastructure is introduced:

- Use trusted supported base images.
- Pin reviewed image versions or digests.
- Scan container images.
- Run application containers as non-root.
- Use minimal production images.
- Use multi-stage builds where appropriate.
- Exclude sensitive files using .dockerignore.
- Never embed secrets into images.
- Never place real credentials in Dockerfiles.
- Restrict published ports.
- Restrict container network access.
- Avoid privileged containers.
- Avoid unnecessary Linux capabilities.
- Avoid mounting the Docker socket.
- Configure appropriate resource limits.
- Use read-only filesystems where compatible.
- Separate development and production configurations.
- Keep infrastructure dependencies updated.
- Protect database volumes and backups.

Do not expose the PostgreSQL container to public interfaces unnecessarily.

Use Docker secrets or protected runtime environment injection where appropriate.

Audit configuration using Trivy or equivalent tools.

Apply relevant CIS hardening guidance.

Prepare a secure CI/CD architecture.

When GitHub automation is introduced:

- Enable dependency vulnerability monitoring where available.
- Enable secret scanning where available.
- Enable push protection where available.
- Enable appropriate code scanning.
- Use branch protection or rulesets where supported.
- Require reviewed changes for sensitive branches.
- Require passing security and quality checks.
- Restrict workflow permissions.
- Use least-privileged GitHub tokens.
- Pin third-party GitHub Actions to reviewed immutable commit identifiers.
- Protect deployment environments.
- Require approval for sensitive production deployments.
- Separate staging and production secrets.
- Prefer short-lived federated credentials where supported.
- Prevent untrusted pull requests from accessing secrets.
- Avoid unsafe interpolation of untrusted workflow inputs.
- Restrict artifact access.
- Protect signing and release credentials.

Generate an SBOM for production release artifacts.

Consider build provenance and artifact signing when supported.

Do not grant broad repository write access to security scanners.

Do not expose security findings publicly when they contain sensitive project details.

Never automatically stage, commit or push any code changes.

Document GitHub settings that require manual account-level configuration.

Do not claim these settings are enabled unless independently verified.
