# architecture security

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Audit and enforce strict application boundaries.

### Storefront

`apps/storefront` may contain:

- Customer interfaces.
- Public content.
- Server-side rendering.
- Client-side rendering.
- API communication.
- 3D experiences.
- Public assets.

It must not contain:

- Database credentials.
- Direct PostgreSQL access.
- Prisma database client usage.
- Payment merchant secrets.
- Administrative authorization logic as the sole security mechanism.
- Private customer documents in public directories.
- Server-only secrets imported by browser code.

### Admin dashboard

`apps/admin` must not contain:

- Database credentials.
- Private payment credentials.
- Hardcoded administrator passwords.
- Privileged API tokens.
- Direct database access.
- Secret business configuration embedded into frontend bundles.

The admin dashboard must never be trusted simply because it is deployed on a separate domain.

All administrative actions require backend authorization.

### Backend API

`apps/api` is the authoritative security boundary for:

- Authentication.
- Authorization.
- Business rules.
- Pricing.
- Inventory.
- Order processing.
- Payment verification.
- Database access.
- Private integrations.
- Staff permissions.
- Audit logging.

Maintain clear boundaries between:

- Routes.
- Middleware.
- Controllers.
- Services.
- Repositories.
- Database access.
- External integrations.
- Configuration.
- Security utilities.

### Shared packages

Prevent shared packages from accidentally exporting:

- Server-only configuration.
- Database clients.
- Private credentials.
- Internal payment utilities.
- Administrative secrets.
- Sensitive internal implementation details.

Only browser-safe functionality may be imported into browser applications.

Enforce restricted imports and package boundaries through appropriate lint rules and automated architecture checks.

### Public directories

Review every public asset directory.

Never place any of the following in a public directory:

- Environment files.
- Database dumps.
- Private documents.
- Customer uploads.
- Payment records.
- Private keys.
- Internal configuration.
- Source Blender project files containing private information.
- Security audit reports containing sensitive details.
- Backup archives.
- Server source code.
- Internal logs.

Treat everything inside a frontend public directory as potentially accessible to anyone.
