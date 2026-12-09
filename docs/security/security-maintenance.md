# security maintenance

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Document the following proposed operational schedule.

### Every implementation part

- Review threat model changes.
- Review all changed first-party code.
- Review affected existing modules.
- Scan for secrets.
- Scan dependencies.
- Run static security analysis.
- Run relevant security regression tests.
- Review configuration changes.
- Resolve applicable critical and high-risk findings.
- Update security documentation.
- Produce a security report.

### Every pull request or approved change

- Formatting.
- Lint.
- Type checking.
- Unit tests.
- Integration tests.
- Secret scanning.
- Dependency scanning.
- Appropriate static analysis.
- Build verification.

### Every production deployment

- Reproducible build verification.
- Dependency security review.
- Container scanning where applicable.
- Production configuration validation.
- Secret exposure review.
- Deployment security verification.
- Smoke tests.
- Monitoring verification.

### Daily

- Monitor application errors.
- Monitor relevant security alerts.
- Monitor suspicious authentication activity.
- Monitor payment processing anomalies.
- Confirm expected backup completion.

### Weekly

- Review dependency advisories.
- Review security alerts.
- Review suspicious administrative activity.
- Review failed payment and authentication patterns.
- Run applicable automated security scans.

### Monthly

- Review staff permissions.
- Review production access.
- Review infrastructure configuration.
- Review patch status.
- Test relevant backup restoration procedures.
- Review security findings and exceptions.

### Quarterly and after major changes

- Perform deeper security reviews.
- Review threat models.
- Review disaster recovery.
- Review incident response readiness.
- Review third-party integrations.
- Perform appropriate authorized penetration testing.

Document all schedules.

Do not claim recurring automation is operational until it has actually been configured and verified.
