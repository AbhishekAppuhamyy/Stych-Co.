# AGENTS.md — Permanent Coding Agent Instructions for stych&co

All coding agents working in this repository MUST follow these rules without exception.

## Mandatory Git Safety Rules

**NEVER automatically stage, commit or push Git changes.**

- NEVER run `git add`, `git commit`, `git push`, `git mv`, `git reset`, `git stash`, or `git checkout -- <file>`.
- NEVER discard existing user modifications or restore deleted files from Git history.
- NEVER rewrite Git history or create/modify remote repositories without explicit developer authorization.
- Read-only Git inspection (`git status`, `git log`, `git diff`) is permitted.
- Leave all modifications in the working tree for manual developer review.

## Scope and Architecture Rules

1. **Inspect before editing**: Inspect the actual repository state, previous implementation reports (`docs/development/reports/`), and previous security audits (`docs/security/audits/`) before making changes.
2. **Follow approved architecture**: Read `docs/architecture/overview.md`, `docs/architecture/tech-stack.md`, and `docs/architecture/file-structure.md`. Preserve the monorepo layout (`apps/web`, `apps/api`, `apps/admin`, `packages/shared`) and the conventional layered backend (`routes/`, `controllers/`, `services/`, `repositories/`, `middleware/`, `config/`, `lib/`, `jobs/`, `utils/`).
3. **Implement only the assigned part**: Do not proceed to subsequent roadmap parts automatically. Stop after the assigned part is verified and reported.
4. **Preserve valid work**: Never break existing functionality or overwrite valid user modifications.
5. **Strict TypeScript and lean dependencies**: Maintain strict TypeScript without unsafe suppressions. Never install dependencies prematurely or outside the approved stack without developer approval.

## Mandatory Security Workflow (Every Part)

1. Follow `SECURITY.md` and `docs/security/security-policy.md`.
2. Review existing security findings in `docs/security/risk-register.md` and prior audit reports.
3. Threat model new functionality and trust boundaries; update `docs/security/threat-model.md` when boundaries change.
4. Review all new and affected first-party code.
5. Run full functional verification (`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`) and applicable runtime checks.
6. Run full security verification (`pnpm security:check`, `pnpm security:deps`, `pnpm security:secrets`, `pnpm security:sast`, `pnpm security:architecture`, `pnpm security:bundle`, `pnpm security:sbom`) and applicable negative security tests.
7. Never suppress security findings silently, never print raw secret values, and never report unavailable/blocked tools as passed.
8. Remediate release-blocking (Critical/High) findings and re-run affected checks.
9. Update affected documentation.
10. Generate both the part implementation report (`docs/development/reports/part-XX-report.md`) and security audit report (`docs/security/audits/part-XX-security-audit.md`).
11. Stop and leave all changes for manual developer review.
