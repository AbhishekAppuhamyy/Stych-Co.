# Centralized Security Tooling

This directory holds first-party security scanner configurations, automation scripts, and repository-level security tests for **stych&co**.

## Commands (run from repository root)

- `pnpm security:check` — Runs the full security verification suite and prints a status summary.
- `pnpm security:architecture` — Verifies monorepo trust boundaries, import isolation, env hygiene, and public asset safety.
- `pnpm security:secrets` — Runs Gitleaks secret scanning with `--redact` across working-tree files and Git history.
- `pnpm security:deps` — Runs `pnpm audit` and `osv-scanner` against `pnpm-lock.yaml`.
- `pnpm security:sast` — Runs Semgrep (`security/config/semgrep/foundation.yml`); exits with code `2` (`BLOCKED`) if `semgrep` is unavailable.
- `pnpm security:bundle` — Inspects production frontend builds (`apps/web/.next`, `apps/admin/dist`, `packages/shared/dist`) for source-map exposure and backend leakage.
- `pnpm security:sbom` — Generates a CycloneDX SBOM to `sbom/cyclonedx-sbom.json` (gitignored).
- `pnpm security:tests` — Runs repository security tests under `security/tests/`.

## Storage Rules

Raw security reports and generated SBOMs are written to `security/reports/` and `sbom/`, which are excluded from Git and never placed inside public frontend directories.
