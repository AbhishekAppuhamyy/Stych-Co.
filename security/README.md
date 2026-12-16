# Centralized Security Tooling

This directory holds first-party security scanner configurations, automation scripts, and repository-level security tests for **stych&co**.

## Commands (run from repository root)

- `pnpm security:check` — Runs all 6 centralized security checks and prints a status summary.
- `pnpm security:architecture` — Verifies monorepo trust boundaries, import isolation, env hygiene, and public asset safety.
- `pnpm security:secrets` — Runs Gitleaks secret scanning with `--redact` across working-tree files and Git history.
- `pnpm security:deps` — Runs `pnpm audit` and `osv-scanner` against `pnpm-lock.yaml` (note: audits npm lockfile dependencies only, not the host Node.js binary).
- `pnpm security:sast` — Runs Semgrep (`security/config/semgrep/foundation.yml`, 14 rules) via native `semgrep` CLI if installed, or automatically via official Docker image `semgrep/semgrep:latest` with a read-only mount (`:ro`) and `--metrics=off`; exits with code `2` (`BLOCKED`) if neither is available.
- `pnpm security:bundle` — Inspects production frontend builds (`apps/web/.next/static`, `apps/admin/dist`, `packages/shared/dist`) for source-map exposure and backend leakage.
- `pnpm security:sbom` — Parses `pnpm-lock.yaml` and workspace manifests to generate and structurally validate a CycloneDX 1.6 JSON SBOM (`sbom/cyclonedx-sbom.json`, gitignored) covering 100% of external lockfile packages, internal workspaces, SHA-512 hashes, and full `dependencies` relationships.
- `pnpm security:tests` — Runs repository security tests under `security/tests/` (including live synthetic Gitleaks credential detection).

## Storage Rules

Raw security reports and generated SBOMs are written to `security/reports/` and `sbom/`, which are excluded from Git and never placed inside public frontend directories.
