# frontend security

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Apply security controls to both frontend applications.

### Next.js security

Review:

- Server and client component boundaries.
- Server-only environment variables.
- Server-side data fetching.
- Route protection.
- Server Actions, if introduced.
- Middleware or proxy configuration appropriate to the installed framework version.
- Public API exposure.
- Image optimization configuration.
- Remote image host allowlists.
- Redirect and rewrite rules.
- Cache behavior.
- Static generation behavior.
- React Server Component payloads.
- Client component properties.
- Production source-map handling.
- Error pages.
- Debug information.
- Framework security advisories.

Never cache private customer information as public content.

Never expose sensitive server-side objects through component properties or serialized responses.

Treat every Server Action as an externally callable operation requiring appropriate validation and authorization.

### React + Vite security

Review:

- Environment variable exposure.
- Production bundle contents.
- Development server exposure.
- Allowed hosts.
- Hot-reload configuration.
- Route protection.
- Client-side storage.
- Unsafe rendering.
- Debug configuration.
- Production source maps.

Never rely on React route guards as the sole authorization mechanism.

### Browser storage

Never store sensitive session tokens in localStorage or sessionStorage by default.

Do not store passwords, full payment information or sensitive personal information in browser storage.

Use secure HTTP-only cookies for the approved session architecture.

Browser-side state must never be treated as authoritative for privileges or financial calculations.

Establish an application-specific security header strategy.

Evaluate and configure appropriate controls for:

- Content-Security-Policy.
- Strict-Transport-Security.
- X-Content-Type-Options.
- Referrer-Policy.
- Permissions-Policy.
- Frame protection using CSP frame-ancestors.
- X-Frame-Options where compatible.
- Cross-Origin-Opener-Policy.
- Cross-Origin-Resource-Policy.
- Cross-Origin-Embedder-Policy where justified.
- Appropriate Cache-Control headers.

Use Helmet for suitable Express security headers.

Configure appropriate headers for Next.js and the deployed admin application independently.

Do not assume that Express headers automatically protect independently hosted frontend applications.

Create a restrictive Content Security Policy.

Avoid unnecessary wildcard origins, unsafe-inline and unsafe-eval.

Use approved nonces or hashes where required by the framework.

Review required exceptions for PayHere, Cloudinary, monitoring and analytics integrations.

Use CSP report-only testing when necessary before enforcing a complex production policy.

Prevent clickjacking on sensitive pages.

Enable HSTS only in appropriate HTTPS production environments.

Evaluate subdomain coverage and preload implications before enabling those settings.

Do not introduce cross-origin isolation policies that unnecessarily break legitimate payment or authentication workflows.

Verify actual browser response headers.
