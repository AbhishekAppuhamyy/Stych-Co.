# incident response

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

The responder opens a restricted incident record with UTC timestamps, affected environments, reporter, evidence locations and an incident owner. The owner assesses customer, credential and financial exposure. Preserve access-controlled copies and hashes of relevant logs before changing systems. Keep raw evidence outside the repository.

The owner coordinates containment with the service operator. Obtain authorization for customer-facing interruption and credential rotation. Revoke compromised credentials and sessions, inspect dependent services and accessible history, and deploy a reviewed fix. Recovery requires a clean build, a targeted regression test, verification of restored service, and monitoring for recurrence. The privacy and business owners assess notification duties and deadlines for the jurisdictions involved. Record the actual timeline, decision makers, residual risk and follow-up owners at closure.

Include:

1. Detection.
2. Triage.
3. Severity classification.
4. Containment.
5. Evidence preservation.
6. Credential revocation or rotation.
7. Vulnerability remediation.
8. Recovery.
9. Verification.
10. Required notifications.
11. Post-incident review.

Establish vulnerability reporting procedures.

Create a responsible vulnerability disclosure policy.

Do not automatically publish sensitive findings.

Classify vulnerabilities using appropriate risk and severity criteria.

Use CVSS where relevant, supplemented by actual business impact and exploitability.

Document remediation targets.

Proposed remediation policy:

- Critical: Immediate triage and containment; block affected deployment.
- High: Prompt remediation; block release until resolved or formally mitigated.
- Medium: Document, prioritize and assign a remediation deadline.
- Low: Track and resolve through normal maintenance.
- Informational: Review and document as appropriate.

Any risk acceptance must require explicit authorized human approval, documented compensating controls and an expiry or review date.

The coding agent must not silently accept security risks on behalf of the owner.
