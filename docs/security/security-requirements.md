# security requirements

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Apply the following security gates.

### Part 01 — Project initialization

- Repository structure.
- Dependency integrity.
- Secret scanning.
- Environment isolation.
- Frontend bundle exposure.
- Basic Express security.
- Controlled CORS.
- Secure development configuration.
- Architecture boundaries.
- Initial security tooling and policy.

### Part 02 — Database and infrastructure

- Database credentials.
- Database access restrictions.
- Database roles.
- Docker security.
- Migration safety.
- TLS strategy.
- Backup strategy.

### Part 03 — Shared architecture

- Package boundaries.
- Server-only imports.
- Shared validation.
- API client security.
- Error handling.
- Configuration validation.

### Part 04 — Authentication

- Password security.
- Sessions.
- MFA.
- Token security.
- CSRF.
- Authentication abuse protection.
- RBAC foundation.

### Part 05 — Customer and staff management

- Resource ownership.
- Privilege escalation.
- Personal data exposure.
- Administrative account security.
- Data exports.

### Part 06 — Product catalogue

- Input validation.
- Query safety.
- Publication permissions.
- Search abuse.
- Public response field selection.

### Part 07 — Inventory

- Transaction security.
- Concurrent updates.
- Stock integrity.
- SKU uniqueness.
- Administrative stock permissions.

### Part 08 — Media and CMS

- Upload security.
- Signed uploads.
- Rich text sanitization.
- Media ownership.
- Stored XSS prevention.

### Part 09 — Admin foundation

- Administrative access.
- MFA.
- Session handling.
- Security headers.
- Permission enforcement.

### Part 10 — Admin product and inventory management

- Privileged updates.
- Price changes.
- Inventory adjustments.
- Audit trails.
- Resource-level permissions.

### Part 11 — Admin customer and content management

- Customer information access.
- Staff roles.
- Sensitive exports.
- CMS security.
- Administrative auditing.

### Part 12 — Storefront foundation

- Frontend security.
- Browser storage.
- CSP.
- Accessible and secure navigation.
- Server/client separation.

### Part 13 — 3D creative assets

- Asset provenance.
- Asset format validation.
- File sizes.
- Resource budgets.
- Private source asset protection.

### Part 14 — Three.js architecture

- Dependency security.
- Safe asset loading.
- GPU resource management.
- Context-loss handling.
- External resource restrictions.

### Part 15 — Scroll-driven experience

- Animation lifecycle.
- Resource consumption.
- Browser compatibility.
- Safe shader configuration.
- Fallback behavior.

### Part 16 — Shopping pages

- Public data exposure.
- Search validation.
- Cached content.
- Product visibility.
- Image security.

### Part 17 — Accounts, cart and wishlist

- Account ownership.
- Cart isolation.
- Guest session integrity.
- CSRF.
- Inventory validation.

### Part 18 — Checkout

- Price manipulation.
- Discount abuse.
- Stock reservations.
- Concurrency.
- Duplicate order prevention.

### Part 19 — Payments

- Payment authenticity.
- Amount verification.
- Idempotency.
- Payment reconciliation.
- Refund authorization.
- Applicable payment compliance.

### Part 20 — Orders and shipping

- Order ownership.
- Status transitions.
- Tracking privacy.
- Shipping integrations.
- Notification security.

### Part 21 — Returns and exchanges

- Return eligibility.
- Refund limits.
- Evidence upload security.
- Returned inventory integrity.
- Approval workflows.

### Part 22 — Analytics and marketing

- Personal data exposure.
- Consent.
- Financial report permissions.
- Export controls.
- External tracking security.

### Part 23 — Full system security verification

- Comprehensive ASVS review.
- OWASP API review.
- Full static analysis.
- Dynamic testing.
- Dependency scanning.
- Manual security testing.
- Load and abuse testing.
- Independent security review readiness.

### Part 24 — Deployment and launch

- Production secret protection.
- Cloud account security.
- HTTPS.
- Database isolation.
- Production monitoring.
- Backup restoration.
- Incident response readiness.
- Final release security gate.

Every part must also repeat applicable general security checks.

Security controls introduced in previous parts must remain effective.
