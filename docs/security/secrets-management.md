# secrets management

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Perform a comprehensive secret leakage audit.

Check for:

- Database connection strings.
- API keys.
- Authentication signing secrets.
- Refresh token secrets.
- Cloudinary credentials.
- PayHere merchant secrets.
- Resend API keys.
- GitHub access tokens.
- Cloud provider credentials.
- Private SSH keys.
- TLS private keys.
- Hardcoded passwords.
- OAuth client secrets.
- Monitoring credentials.
- Credentials embedded in URLs.
- Credentials in comments.
- Credentials in test fixtures.
- Credentials in documentation.
- Credentials in application logs.
- Credentials in Git history.
- Credentials in generated frontend bundles.
- Credentials in source maps.
- Credentials in public assets.
- Credentials in Docker images and build layers.
- Credentials in CI/CD configuration.

Use a suitable local secret scanner such as Gitleaks.

Scan applicable working-tree files and accessible Git history.

Do not display discovered secret values.

Redact all sensitive findings in logs and reports.

If a potentially real secret is discovered:

1. Identify its location without revealing its value.
2. Determine the potential exposure.
3. Remove inappropriate references from the active implementation where safely possible.
4. Document the requirement to revoke or rotate the credential.
5. Report whether historical exposure may exist.
6. Do not rewrite Git history automatically.
7. Do not claim that deleting a secret from the current file invalidates the previously exposed credential.

Use example environment files containing placeholders only.

Real environment files must be excluded from Git and public assets.

Production secrets must be injected through the selected hosting provider's protected secret management mechanisms.

Production startup must fail securely when mandatory secrets are missing or invalid.

Review all environment variable handling.

Use centralized, typed and validated backend configuration.

Validate:

- Environment name.
- Server host.
- Port.
- Allowed origins.
- Service URLs.
- Required credentials when applicable.
- Secret format.
- Cryptographic configuration.
- Production-specific requirements.

Do not expose the complete process environment through API responses or logs.

Treat `NEXT_PUBLIC_` variables as public browser information.

Treat `VITE_` variables as public browser information.

Never place private credentials in publicly prefixed variables.

Prevent server-only modules from being imported into Next.js client components.

Review Next.js configuration for environment values that may be embedded in browser bundles.

Inspect generated frontend assets to verify that private values are not included.

Use separate environment configurations for:

- Local development.
- Automated testing.
- Staging.
- Production.

Production must never silently inherit insecure local defaults.
