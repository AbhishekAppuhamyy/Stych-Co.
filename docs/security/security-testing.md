# security testing

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Establish a combination of:

- Static application security testing.
- Software composition analysis.
- Secret scanning.
- Infrastructure configuration scanning.
- Container image scanning.
- Dynamic application security testing.
- Manual security code review.
- Authentication tests.
- Authorization tests.
- API abuse tests.
- Business logic security tests.
- Concurrency tests.
- Production configuration verification.

Preferred tools:

- Semgrep.
- Gitleaks.
- OSV-Scanner.
- pnpm audit.
- Trivy.
- OWASP ZAP.
- CodeQL where available.
- Vitest.
- Supertest.
- Playwright.
- CycloneDX SBOM tooling.

Prefer free or open-source local tools when feasible.

Do not require paid security services for foundational security checks.

Verify actual tool availability and compatibility.

Use reviewed versions of security tools.

Do not execute arbitrary downloaded installation scripts without inspecting their trustworthiness.

Dynamic testing must target only authorized environments.

Do not run destructive security scans against live customer systems.

Use isolated fixtures for tests.

Avoid exposing real customer data to security testing tools.

Implement relevant tests as each feature is introduced.

### Authentication tests

- Invalid login credentials.
- Expired sessions.
- Revoked sessions.
- Invalid authentication tokens.
- Missing authentication.
- Reused refresh tokens.
- Invalid reset tokens.
- Expired reset tokens.
- Reused reset tokens.
- Unauthorized MFA changes.
- Credential stuffing protections.
- Session fixation prevention.

### Authorization tests

- Guest accesses protected endpoint.
- Customer accesses administrative endpoint.
- Customer accesses another customer's order.
- Customer changes another customer's address.
- Customer attempts to assign an administrative role.
- Staff attempts unauthorized inventory adjustment.
- Staff attempts unauthorized refund.
- Restricted user attempts customer data export.
- Revoked staff member attempts privileged action.
- Unauthorized modification of protected object properties.

### Input security tests

- Invalid object identifiers.
- Unexpected request properties.
- Invalid types.
- Oversized request bodies.
- Invalid quantities.
- Negative quantities.
- Invalid monetary values.
- Unsafe rich text.
- Untrusted URLs.
- Unsupported file formats.
- Invalid upload metadata.
- Invalid pagination.
- Excessively large search queries.

### Payment tests

- Invalid payment callback.
- Incorrect payment amount.
- Incorrect payment currency.
- Unknown order.
- Incorrect merchant identifier.
- Duplicate payment event.
- Out-of-order payment event.
- Unverified payment redirect.
- Unauthorized refund.
- Excessive refund amount.
- Payment received after reservation expiration.

### Inventory and checkout tests

- Manipulated product price.
- Invalid promotional discount.
- Expired coupon.
- Duplicate coupon usage.
- Simultaneous final-stock purchase.
- Duplicate checkout submission.
- Invalid order transition.
- Unavailable product purchase.
- Archived product purchase.
- Reservation expiration and release.

### Browser security tests

- Disallowed CORS origin.
- Invalid CSRF protection.
- Unauthorized iframe embedding.
- Public exposure of restricted environment values.
- Sensitive data in frontend bundles.
- Private customer data cached publicly.
- Unsafe redirect destinations.
- Incorrect production security headers.

### Infrastructure tests

- Missing production secrets.
- Invalid production configuration.
- Excessive database privileges.
- Public database exposure.
- Unprotected backups.
- Insecure container configuration.
- Vulnerable production dependencies.
- Missing security monitoring.

Create new tests when vulnerabilities are discovered to prevent recurrence.
