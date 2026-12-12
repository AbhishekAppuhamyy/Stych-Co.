# Incident Response Plan

## Scope

Covers security incidents affecting **stych&co** source repositories, credentials, infrastructure, customer data, and payment workflows (expanding into live production operations in Part 24).

## Response Phases

1. **Detection & Triage**: Identify scope, affected applications (`web`, `api`, `admin`, database, third-party integrations), and classify severity (Critical / High / Medium / Low).
2. **Containment**:
   - Exposed secret: immediately revoke and rotate credentials at the issuing provider.
   - Compromised staff/customer session: revoke active sessions and enforce password/MFA reset (Part 04+).
   - Active API abuse or payment anomaly: tighten edge WAF/rate limits or temporarily isolate affected endpoints.
3. **Eradication & Recovery**: Patch root cause, verify integrity with full functional + security regression suites, restore from verified clean backups if data integrity was affected.
4. **Notification & Post-Incident Review**: Document timeline, root cause, affected scope, and preventive controls in an incident report; notify affected stakeholders/regulators as required by applicable law.

## Sensitive Data Handling During Incidents

- Never paste raw credentials, session tokens, or customer PII into issue trackers, chat channels, or commit messages.
- Preserve immutable audit logs and relevant timestamps for investigation.
