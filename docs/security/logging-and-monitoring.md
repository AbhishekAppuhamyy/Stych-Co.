# logging and monitoring

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Use structured backend logging when the logging infrastructure is introduced.

Redact:

- Passwords.
- Authorization headers.
- Cookies.
- Session tokens.
- Refresh tokens.
- API keys.
- Payment secrets.
- Sensitive personal data.
- Database connection strings.
- Password reset tokens.

Use request correlation identifiers.

Log appropriate security events, including:

- Failed authentication attempts.
- Suspicious login activity.
- MFA changes.
- Password resets.
- Session revocation.
- Administrative login.
- Staff account creation.
- Role changes.
- Permission changes.
- Inventory adjustments.
- Product price changes.
- Payment status changes.
- Refund initiation and approval.
- Customer data exports.
- Security-sensitive configuration changes.

Record:

- Actor identifier.
- Action.
- Affected resource.
- Timestamp.
- Outcome.
- Correlation identifier.
- Appropriate non-sensitive context.

Protect audit records from unauthorized modification and deletion.

Design append-only or tamper-evident audit mechanisms where justified.

Do not make audit logs publicly accessible.

Restrict log access.

Configure retention policies.

Avoid logging entire HTTP request bodies by default.

Prevent log injection.

Protect monitoring integrations from accidentally transmitting secrets or customer data.
