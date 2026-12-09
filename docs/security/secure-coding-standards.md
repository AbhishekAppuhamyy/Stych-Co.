# secure coding standards

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Perform source code security analysis using appropriate tools.

Preferred tools:

- Semgrep with reviewed applicable security rules.
- ESLint security-oriented rules where appropriate.
- CodeQL when available and supported.
- TypeScript strict checks.
- Manual security review.

Inspect for:

- SQL injection.
- Command injection.
- Cross-site scripting.
- Unsafe HTML rendering.
- Server-side request forgery.
- Path traversal.
- Insecure file handling.
- Unsafe dynamic code execution.
- Prototype pollution.
- Insecure deserialization.
- Insecure regular expressions.
- Hardcoded credentials.
- Weak cryptographic algorithms.
- Weak random number generation.
- Authentication bypass.
- Authorization bypass.
- Race conditions.
- Insecure object access.
- Unvalidated redirects.
- Sensitive information disclosure.
- Unsafe exception handling.
- Denial-of-service weaknesses.

Review scanner findings manually to identify actual vulnerabilities and false positives.

Never blanket-disable security rules.

Any approved suppression must include a narrow scope, justification, responsible owner and review date.

Use centralized Zod validation for appropriate API inputs.

Validate:

- Request bodies.
- Query parameters.
- Route parameters.
- Uploaded file metadata.
- Search terms.
- Product quantities.
- Monetary values.
- Product identifiers.
- Order identifiers.
- Email addresses.
- URLs.
- Pagination parameters.
- Sorting fields.
- Enumeration values.
- Date ranges.

Reject unexpected fields where appropriate.

Apply maximum lengths and appropriate numeric limits.

Use Prisma parameterized queries.

Avoid unsafe raw SQL.

If raw SQL is necessary, use parameterized query methods and review the implementation.

Never concatenate untrusted input into SQL.

Never pass untrusted input into shell commands.

Never use eval or dynamic code execution for customer-provided content.

Use appropriate output encoding.

Sanitize rich text using a maintained allowlist-based sanitizer.

Avoid dangerouslySetInnerHTML unless explicitly justified and protected.

Protect against prototype pollution, unsafe object merging and dynamic property assignment.

Validate URLs and restrict server-side outbound requests to approved destinations.

Protect against SSRF, including requests to private networks, loopback addresses, cloud metadata endpoints and unsafe redirects.
