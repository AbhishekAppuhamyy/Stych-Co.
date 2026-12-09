# deployment security

Planned controls. Verify at the first part that introduces the affected data or operation.

Security responsibilities continue after deployment.

Establish a production security checklist covering:

- HTTPS.
- TLS configuration.
- Certificate renewal.
- HSTS.
- Production security headers.
- DNS security.
- Registrar account protection.
- Cloud provider MFA.
- Administrative MFA.
- Database network restrictions.
- Least-privileged service identities.
- Cloud secret management.
- CDN and WAF configuration.
- Origin protection.
- Monitoring.
- Security alerts.
- Backup automation.
- Backup restoration testing.
- Dependency monitoring.
- Log retention.
- Incident response.
- Deployment rollback procedures.
- Disaster recovery.

Maintain separate local, staging and production environments.

Never run unreviewed schema changes directly against production.

Perform controlled production smoke tests after deployments.

Verify deployed HTTP headers and access controls.

Review external service security configuration.

Schedule recurring security reviews.

Perform independent security testing before the commercial launch, especially for authentication, administrative access, payments and customer data protection.
