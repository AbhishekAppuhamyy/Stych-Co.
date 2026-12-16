# Dependency Security Policy

## Controls Implemented in Part 01

1. **Single Root Lockfile**: `pnpm-lock.yaml` at repository root; nested npm/Yarn/pnpm lockfiles are forbidden and checked by `architecture-check.mjs`.
2. **Lifecycle Script Allowlist**: pnpm 11 blocks arbitrary dependency install scripts by default; `pnpm-workspace.yaml` explicitly permits only `esbuild: true` (`allowBuilds`).
3. **Engine Enforcement**: `.npmrc` sets `engine-strict=true` with Node.js `>=22.12.0` and pnpm `>=10.0.0`.
4. **Dual Vulnerability Scanning**: `pnpm security:deps` runs both `pnpm audit --audit-level=moderate` and `osv-scanner scan source --lockfile pnpm-lock.yaml` (675 packages verified, 0 issues).
5. **Runtime Scope Boundary**: `pnpm audit` and `osv-scanner` audit npm packages in `pnpm-lock.yaml` only — they do **not** audit the host Node.js runtime binary. Host runtime patch status is tracked separately (`RISK-006`: local `v22.13.0` should be upgraded to the latest patched Node.js 22 LTS or 24 LTS release).
6. **CycloneDX 1.6 SBOM**: `pnpm security:sbom` parses `pnpm-lock.yaml` and workspace manifests directly to generate and validate `sbom/cyclonedx-sbom.json` (675 external packages + 4 internal workspace packages = 679 components, 680 dependency graph entries, SHA-512 hashes).
7. **Minimal Scope Discipline**: Future dependencies (Prisma, Three.js, GSAP, PayHere, Redis, auth libraries) are excluded until their assigned implementation parts.

## Remediation Policy

- **Critical / High vulnerabilities**: Release-blocking; remediate via patched versions before advancing.
- **Medium / Low vulnerabilities**: Assess exploitability and document remediation timeline or justified deferral in `risk-register.md`.
- Never blindly run unreviewed remote install scripts or perform unverified breaking upgrades.
