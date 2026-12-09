# authentication security

Planned controls. Verify at the first part that introduces the affected data or operation.

When authentication is implemented in Part 04, enforce the following controls.

### Password security

- Use Argon2id.
- Follow current authoritative password hashing recommendations.
- Benchmark hashing settings against actual deployment resources.
- Use unique salts through the approved hashing implementation.
- Support long passphrases.
- Allow password managers.
- Allow pasted passwords.
- Block commonly compromised passwords using an appropriate privacy-preserving method.
- Avoid arbitrary composition rules that reduce usability without improving security.
- Never store plaintext or reversibly encrypted passwords.
- Never log passwords.
- Never email passwords.
- Never create default administrator credentials.
- Apply safe password-reset procedures.

### Login security

- Rate limit authentication attempts.
- Apply suitable account-based and network-based abuse controls.
- Prevent credential stuffing.
- Prevent user enumeration where practical.
- Detect abnormal login activity.
- Avoid indefinite account lockouts that attackers can abuse.
- Require reauthentication for sensitive account changes.
- Require MFA for privileged administrative users.

### Multi-factor authentication

Prefer phishing-resistant authentication methods such as WebAuthn or passkeys for privileged users.

Use TOTP as an appropriate alternative when required.

Provide secure recovery procedures.

Protect recovery codes using appropriate hashing.

Never allow recovery workflows to silently bypass MFA security.

### Session security

Use cryptographically secure session identifiers or carefully validated signed tokens.

Prefer revocable server-managed sessions where suitable.

If JWTs are used:

- Use approved signature algorithms.
- Explicitly restrict accepted algorithms.
- Validate issuer.
- Validate audience.
- Validate expiration.
- Validate required claims.
- Use short-lived access tokens.
- Implement refresh token rotation.
- Detect refresh token reuse.
- Support session revocation.
- Protect signing keys.
- Support key rotation.

Use Secure and HTTP-only cookies in production.

Configure appropriate SameSite behavior.

Use host-only cookies where practical.

Avoid unnecessary broad cookie domain scope.

Rotate sessions after login and privilege changes.

Invalidate sessions following sensitive security events where appropriate.

Implement session expiry and logout.

Never trust a user ID or role simply because the frontend sends it.

Configure explicit trusted origins.

Never use unrestricted wildcard CORS together with credentialed requests.

Validate the configured origins.

Only allow required HTTP methods and request headers.

Do not dynamically trust arbitrary Origin headers.

Understand that CORS is a browser access control mechanism, not authentication or authorization.

For cookie-authenticated state-changing requests:

- Implement appropriate CSRF protection.
- Validate trusted origins where applicable.
- Use suitable anti-CSRF tokens.
- Configure SameSite cookies.
- Evaluate Fetch Metadata headers.
- Prevent state changes through GET requests.

Design storefront, admin and API session boundaries carefully.

Test cross-origin authentication flows.

Test legitimate payment provider redirects and callbacks.

Do not disable CSRF protection globally to make external webhooks work.

External callback routes require their own verification controls.
