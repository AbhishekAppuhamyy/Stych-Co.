# Secrets Management

## Part 01 State

No production secrets, database credentials, JWT signing keys, or external service API keys exist in Part 01. Only non-sensitive local development `.env.example` templates are committed.

## Permanent Rules

1. **Never commit real secrets**: All `.env`, `.env.local`, `.env.*.local`, `*.key`, `*.pem`, `*.p12`, and `*.pfx` files are excluded in `.gitignore`.
2. **Public prefix hygiene**: `NEXT_PUBLIC_*` (`apps/web`) and `VITE_*` (`apps/admin`) are embedded into client-side JavaScript bundles and MUST NEVER hold private keys, secrets, or credentials.
3. **No raw secret logging**: `apps/api/src/config/env.ts` reports only variable names and validation reasons, never raw values.
4. **Automated scanning**: `pnpm security:secrets` executes Gitleaks with `--redact` across both the working tree and Git history.
5. **Production secret storage (Part 24)**: Production secrets will be injected via the hosting platform's encrypted secret manager (Vercel, Railway/Render, Neon/Supabase, Cloudflare) with separate credentials per environment and scheduled rotation.
6. **Exposure response**: Any exposed credential must be revoked and rotated immediately without printing raw values in logs or reports.
