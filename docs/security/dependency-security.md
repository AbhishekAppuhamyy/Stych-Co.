# Dependency Security Policy

## Controls Implemented in Part 01

1. **Single Root Lockfile**: `pnpm-lock.yaml` at repository root; nested npm/Yarn/pnpm lockfiles are forbidden and checked by `architecture-check.mjs`.
2. **Lifecycle Script Allowlist**: pnpm 11 blocks arbitrary dependency install scripts by default; `pnpm-workspace.yaml` explicitly permits only `esbuild: true` (`allowBuilds`).
3. **Engine Enforcement**: `.npmrc` sets `engine-strict=true` with Node.js `>=22.12.0` and pnpm `>=10.0.0`.
4. **Dual Vulnerability Scanning**: `pnpm security:deps` runs both `pnpm audit --audit-level=moderate` and `osv-scanner scan source --lockfile pnpm-lock.yaml`.
5. **CycloneDX SBOM**: `pnpm security:sbom` generates `sbom/cyclonedx-sbom.json` (CycloneDX 1.6 JSON) for software supply-chain transparency.
6. **Minimal Scope Discipline**: Future dependencies (Prisma, Three.js, GSAP, PayHere, Redis, auth libraries) are excluded until their assigned implementation parts.

## Remediation Policy

- **Critical / High vulnerabilities**: Release-blocking; remediate via patched versions before advancing.
- **Medium / Low vulnerabilities**: Assess exploitability and document remediation timeline or justified deferral in `risk-register.md`.
- Never blindly run unreviewed remote install scripts or perform unverified breaking upgrades.
