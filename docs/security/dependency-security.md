# dependency security

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

Review all direct and transitive dependencies.

Use:

- pnpm audit.
- OSV-Scanner or an equivalent vulnerability scanner.
- Appropriate GitHub dependency security tools when available.
- Trivy when container or infrastructure scanning becomes applicable.
- A CycloneDX-compatible SBOM generator.

Requirements:

- Use supported stable dependency versions.
- Maintain one reproducible root lockfile.
- Review dependency publishers and package provenance where available.
- Avoid suspicious or unnecessary packages.
- Detect abandoned dependencies.
- Review install and post-install scripts.
- Restrict dependency build-script permissions where supported.
- Avoid untrusted package registries.
- Detect vulnerable transitive dependencies.
- Review licenses.
- Detect unnecessary duplicate dependencies.
- Monitor Node.js runtime security advisories.
- Monitor Next.js and React security advisories.
- Review package manager security advisories.
- Maintain a software bill of materials.
- Pin CI actions to reviewed immutable commit identifiers.

Never blindly run forced dependency upgrades or automatic audit fixes that introduce breaking changes.

Investigate security advisories, affected versions, exploitability and available mitigations.

Security fixes must be followed by regression tests.

Record scanner version, vulnerability database freshness and actual scan scope.
