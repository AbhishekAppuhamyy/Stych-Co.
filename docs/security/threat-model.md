# Threat model

Part 01 exposes two public HTML interfaces and three read-only API routes. Browsers are untrusted. Each frontend is independently hosted. npm registry → lockfile → build machine → artifact is a separate trust boundary. The Next runtime needs its private build manifests. The admin host needs only dist/. Local build operators can read build material. Private environment, scanner output and Git history must stay outside document roots.

| Surface and asset                    | STRIDE concern                            | Current control or required milestone                                        | Residual risk and evidence                                    |
| ------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Storefront HTML and scripts          | Tampering, disclosure                     | Per-response nonce, HTML-safe React rendering, same-origin sources           | Validate CSP and hydration with each framework upgrade        |
| Admin browser                        | Spoofing, elevation                       | Public placeholder. Server permission checks and MFA required at 04/09       | Domain and route guards grant no privileges                   |
| API status                           | Information disclosure, denial of service | Explicit response fields, parser cap, rate limiter, bounded sockets          | Per-process IP limiter needs edge-aware design before scaling |
| Authentication and staff permissions | Spoofing, elevation, repudiation          | Part 04/05 session lifecycle and permission tests                            | Credential recovery and staff audit trails require review     |
| PostgreSQL                           | Tampering, disclosure                     | Part 02 isolated network, roles and restore test                             | Migration privileges require independent review               |
| Uploads and 3D assets                | Tampering, exhaustion                     | Parts 08/13–15 signed uploads, validated formats, GPU budgets                | Licensed inputs and decoder behavior require verification     |
| Cart, checkout and inventory         | Tampering, repudiation                    | Parts 17/18 server prices, transactional reservations, idempotency           | Concurrency tests before orders                               |
| Payments                             | Spoofing, tampering                       | Part 19 authenticated callbacks and reconciled amount, currency, order       | Redirects never authorize fulfillment                         |
| Shipping and returns                 | Disclosure, elevation                     | Parts 20/21 ownership, restricted evidence and approvals                     | Tracking links and refund access require review               |
| Analytics                            | Disclosure                                | Part 22 consent, minimized events, controlled exports                        | Review external processors                                    |
| Tooling and deployment               | Tampering, elevation                      | Locked installs, build allowlist, private outputs; future protected releases | Verify publisher provenance and external access before launch |

Reassess when a new role, public route, data store, external host, deployment identity or artifact becomes trusted. The module owner records changed flows, mitigations, test evidence and residual risk before merging.
