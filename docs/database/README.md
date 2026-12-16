# Database & Infrastructure Architecture (Part 02)

This document describes the PostgreSQL, Docker Compose, Prisma 7 ORM, migration, seeding, logging, health-check, and backup/restore foundation for **stych&co**.

## 1. Local Docker Infrastructure (`docker-compose.yml`)

- **Image**: `postgres:17.12-alpine@sha256:af0fdbc877fc571fd90e131fc083cd84b6ab35e2123a34192592c016cffb8428` (explicitly pinned patched PostgreSQL 17 release and immutable digest; no `latest` tag).
- **Container**: `stychco_postgres` on dedicated bridge network `stychco_network`.
- **Port Binding**: `127.0.0.1:${POSTGRES_PORT:-5434}:5432` (localhost-only; defaults to `5434` to avoid conflicting with existing local services on `5432` or `5433`).
- **Storage**: Persistent named volume `stychco_pgdata` (`pnpm db:down` stops/removes the container while preserving `stychco_pgdata`).
- **Hardening**: `no-new-privileges:true`, `cap_drop: [ALL]` with minimal PostgreSQL-compatible capabilities (`CHOWN`, `DAC_OVERRIDE`, `FOWNER`, `SETGID`, `SETUID`), `stop_grace_period: 30s`, healthcheck via `pg_isready`, UTF-8 encoding, and UTC timezone.

## 2. PostgreSQL Roles & Least-Privilege Model

Initialized idempotently by `docker/postgres/init/01-init-roles.sh` across both `stychco_dev` and isolated `stychco_test`:

| Role                                           | Purpose                                     | Privileges                                                                                                                                                                            | Connection Limit                    |
| ---------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `stychco_admin` (`POSTGRES_ADMIN_USER`)        | Docker container bootstrap & backup/restore | Container superuser (never used by API runtime)                                                                                                                                       | Server default                      |
| `stychco_migrator` (`POSTGRES_MIGRATION_USER`) | Prisma schema migrations                    | `NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`, owns schema `public`                                                                                                                 | `10`                                |
| `stychco_app` (`POSTGRES_APP_USER`)            | Express API runtime & seeding               | `NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`, `CONNECT`, `USAGE` on `public`, DML (`SELECT/INSERT/UPDATE/DELETE`) + sequence `USAGE/SELECT` only; **NO `CREATE` or `DROP` rights** | `30` (30s `statement_timeout`, UTC) |

`CREATE` on `public` and database-level grants are revoked from `PUBLIC` on both `stychco_dev` and `stychco_test`.

## 3. Clean-Checkout Setup (Windows PowerShell)

```powershell
# 1. Install dependencies
pnpm install

# 2. Create local gitignored environment files from examples and set unique passwords
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
# Edit .env and apps/api/.env to replace CHANGE_ME_* placeholders with matching local passwords

# 3. Start PostgreSQL and wait until healthy
pnpm db:up
pnpm db:status

# 4. Generate Prisma Client, apply migrations to dev DB, and seed
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed

# 5. Apply migrations to isolated test DB and run tests
$env:MIGRATION_DATABASE_URL = "postgresql://stychco_migrator:<YOUR_MIGRATOR_PASS>@127.0.0.1:5434/stychco_test?schema=public"
pnpm db:migrate:deploy
Remove-Item Env:MIGRATION_DATABASE_URL

pnpm db:check
pnpm test
```

## 4. Prisma 7 Configuration & Migrations

- Configuration: `apps/api/prisma.config.ts` (uses `MIGRATION_DATABASE_URL ?? DATABASE_URL`).
- Schema: `apps/api/prisma/schema.prisma` (`SystemMetadata` Part 02 foundation model only).
- Runtime client: `apps/api/src/lib/prisma.ts` using `@prisma/adapter-pg` + `pg.Pool` with development hot-reload singleton reuse and bounded graceful disconnection.
- **Migration rules**:
  - Never edit applied migrations or run destructive resets automatically.
  - Development: `pnpm db:migrate` (`prisma migrate dev`), `pnpm db:validate`, `pnpm db:migrate:status`.
  - Production/CI: `pnpm db:migrate:deploy` (`prisma migrate deploy`, non-interactive).
  - Drift recovery: Inspect `pnpm db:migrate:status`, generate a forward corrective migration, and test against `stychco_test` before applying.

## 5. Idempotent Seeding

- `apps/api/prisma/seed.ts` uses `upsert` inside a `$transaction` for synthetic foundation metadata only.
- Refuses execution when `NODE_ENV=production`.
- Re-running `pnpm db:seed` produces zero duplicate rows.

## 6. Structured Logging & Health Endpoints

- **Logging (`apps/api/src/lib/logger.ts`)**: Pino JSON logs with UTC ISO timestamps, `service`, `environment`, `requestId` (`X-Request-Id`), request duration, and automatic redaction of passwords, tokens, cookies, authorization headers, connection strings, API keys, and PII.
- **Health Endpoints**:
  - `GET /health/live` — HTTP `200` confirming process responsiveness.
  - `GET /health/ready` — Executes bounded `SELECT 1` (2000ms timeout); returns HTTP `200` when PostgreSQL is reachable and HTTP `503` with a sanitized message when unavailable.

## 7. Backup & Restore

```powershell
# Create timestamped custom-format dump + SHA-256 checksum + snapshot manifest in gitignored backups/
pnpm db:backup

# Verify restore into a fresh isolated database with full table, row-count, checksum, constraint, index, and migration parity
pnpm db:restore -- --file=backups/<filename>.dump --target-db=stychco_restore_verify --drop-after-verify
```

- Backups are stored in `backups/` (excluded from Git via `.gitignore`, written with `0600` POSIX permissions; protected by Windows user-profile NTFS ACLs locally).
- Corrupted or tampered dumps are rejected before restore via `PGDMP` header and `.sha256` digest verification.
- Restore refuses to overwrite protected (`postgres`, `stychco_dev`, `stychco_test`) or already-existing databases, and refuses execution when `NODE_ENV=production`.
- **PostgreSQL Minor-Version Upgrade & Recovery Procedure (Tested in Part 02.1)**:
  1. Run `pnpm db:backup` and verify the dump with `pnpm db:restore -- --file=backups/<latest>.dump --target-db=stychco_pre_upgrade_verify --drop-after-verify`.
  2. Pull and record the exact digest of the target `postgres:17.x-alpine` image, update `docker-compose.yml`, and run `pnpm db:up` (preserves `stychco_pgdata`).
  3. Verify `SELECT version();`, row counts, `pnpm db:check`, and `pnpm test`.
  4. If rollback is ever required: pin the previous `postgres:17.x-alpine@sha256:...` digest, run `pnpm db:up`, or restore the pre-upgrade dump into a fresh database.
- Production retention & encryption recommendation (Part 24): automated AES-256/KMS-encrypted daily backups with 30-day retention, off-site replication, and monthly restoration drills.

## 8. Development vs. Production Differences

- **Local Development**: Loopback `127.0.0.1:5434` Docker container without TLS (`RISK-007`).
- **Production (Part 24)**: Managed PostgreSQL (Neon/Supabase) over private/restricted network with mandatory TLS (`env.ts` rejects `sslmode=disable` and `TEST_DATABASE_URL` in production, and requires `DATABASE_URL`).

## 9. Troubleshooting (Windows)

- **Port conflict on `5432` or `5433`**: Default `POSTGRES_PORT` is `5434`; override in root `.env` and `apps/api/.env` if needed.
- **Container unhealthy**: Inspect `pnpm db:logs` and verify `.env` passwords match between root `.env` and `apps/api/.env`.
- **Permission denied on `CREATE TABLE`**: Expected when connecting with `stychco_app` (`DATABASE_URL`); use `MIGRATION_DATABASE_URL` (`stychco_migrator`) for migrations.
