# OWASP ASVS Traceability Matrix

Tracks applicable OWASP ASVS Level 2 (and selected Level 3) control families across the 24-part roadmap.

| ASVS Area                         | Control Requirement                                             | Target Part      | Part 01 Status               | Verification Evidence                                   |
| --------------------------------- | --------------------------------------------------------------- | ---------------- | ---------------------------- | ------------------------------------------------------- |
| V1 Architecture                   | Explicit trust boundaries, separated admin/storefront/API       | Part 01          | **Implemented**              | `architecture-check.mjs`, `boundaries.test.mjs`         |
| V2 Authentication                 | Argon2id, password policy, MFA, brute-force protection          | Part 04          | **Deferred**                 | Planned for Part 04                                     |
| V3 Session Management             | HTTP-only/Secure/SameSite cookies, rotation, revocation, CSRF   | Part 04          | **Deferred**                 | Planned for Part 04                                     |
| V4 Access Control                 | Deny-by-default RBAC, object/function/property authz            | Parts 04–05      | **Deferred**                 | Planned for Parts 04–05                                 |
| V5 Validation                     | Strict schema validation, malformed JSON & payload limits       | Part 01+         | **Partially Implemented**    | Zod `env.ts`, `16kb` body limit, `api-security.test.ts` |
| V6 Cryptography                   | Standard algorithms only (Argon2id, TLS, PayHere HMAC/hash)     | Parts 04, 19     | **Deferred**                 | Policy established in `secure-coding-standards.md`      |
| V7 Error Handling & Logging       | Sanitized errors, no stack traces/paths/secrets in responses    | Part 01+         | **Implemented (Foundation)** | `errorHandler.ts`, `api-security.test.ts`               |
| V8 Data Protection                | No secrets in browser bundles, no source maps, no public PII    | Part 01+         | **Implemented (Foundation)** | `bundle-check.mjs`, `secrets.mjs`, `leakage.test.mjs`   |
| V10 Malicious Code / Supply Chain | Lockfile integrity, build-script allowlist, SBOM, vuln scans    | Part 01          | **Implemented**              | `pnpm-workspace.yaml`, `dependencies.mjs`, `sbom.mjs`   |
| V11 Business Logic                | Server-authoritative pricing, atomic inventory, idempotency     | Parts 07, 18, 19 | **Deferred**                 | Planned for Parts 07, 18, 19                            |
| V12 Files & Media                 | Upload type/signature validation, size limits, private URLs     | Part 08          | **Deferred**                 | Planned for Part 08                                     |
| V13 API Security                  | Versioned API, strict CORS allowlist, rate limiting             | Part 01+         | **Implemented (Foundation)** | `app.ts`, `api-security.test.ts`                        |
| V14 Configuration                 | Hardened HTTP headers, disabled `X-Powered-By`, prod env checks | Part 01+         | **Implemented (Foundation)** | `next.config.ts`, `vite.config.ts`, `app.ts`, `env.ts`  |
