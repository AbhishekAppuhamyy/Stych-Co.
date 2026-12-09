# Release evidence

The release owner records date, environment, verifier and evidence for each item. Launch remains gated until applicable items have passed.

- Rebuild from a reviewed immutable revision and frozen lockfile. Compare the SBOM to the reviewed artifact and verify applicable licenses and provenance.
- Inspect public asset roots, delivered source maps, CDN caches, cookies and headers on every deployed origin. Verify HTTPS, renewal, origin restrictions and HSTS coverage.
- Review identity, permissions, ownership, payment callbacks, inventory reservations, negative tests and independent security review results.
- Verify private networking, secrets injection, least-privileged database roles, migration rollback and restore a real backup into an isolated environment.
- Exercise monitoring and incident notification, verify alert recipients, retention and the production rollback procedure.
- Resolve blockers and obtain explicit owner sign-off for any residual accepted risks. Record the deployed revision, verification outcome and recovery contacts.
