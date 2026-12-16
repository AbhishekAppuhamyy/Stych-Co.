#!/bin/sh
set -eu

# Bootstrap least-privilege PostgreSQL roles and isolated dev/test databases for stych&co.
# Runs automatically during first PostgreSQL container initialization and is safe to re-run.

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "postgres" \
  -v dev_db="$POSTGRES_DB" \
  -v test_db="$POSTGRES_TEST_DB" \
  -v mig_user="$POSTGRES_MIGRATION_USER" \
  -v mig_pass="$POSTGRES_MIGRATION_PASSWORD" \
  -v app_user="$POSTGRES_APP_USER" \
  -v app_pass="$POSTGRES_APP_PASSWORD" <<-'EOSQL'
SELECT format(
  'CREATE ROLE %I WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT CONNECTION LIMIT 10',
  :'mig_user',
  :'mig_pass'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'mig_user')\gexec

SELECT format(
  'CREATE ROLE %I WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT CONNECTION LIMIT 30',
  :'app_user',
  :'app_pass'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_user')\gexec

SELECT format(
  'ALTER ROLE %I SET timezone = ''UTC''',
  :'mig_user'
)\gexec

SELECT format(
  'ALTER ROLE %I SET timezone = ''UTC''',
  :'app_user'
)\gexec

SELECT format(
  'ALTER ROLE %I SET statement_timeout = ''30s''',
  :'app_user'
)\gexec

SELECT format(
  'CREATE DATABASE %I WITH ENCODING ''UTF8'' LC_COLLATE ''C.UTF-8'' LC_CTYPE ''C.UTF-8'' TEMPLATE template0',
  :'test_db'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'test_db')\gexec
EOSQL

configure_database() {
  target_db="$1"

  psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname "$target_db" \
    -v db_name="$target_db" \
    -v mig_user="$POSTGRES_MIGRATION_USER" \
    -v app_user="$POSTGRES_APP_USER" <<-'EOSQL'
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE :"db_name" FROM PUBLIC;

GRANT CONNECT, TEMPORARY ON DATABASE :"db_name" TO :"mig_user";
GRANT CONNECT ON DATABASE :"db_name" TO :"app_user";

ALTER SCHEMA public OWNER TO :"mig_user";
GRANT USAGE, CREATE ON SCHEMA public TO :"mig_user";
GRANT USAGE ON SCHEMA public TO :"app_user";
REVOKE CREATE ON SCHEMA public FROM :"app_user";

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO :"app_user";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO :"app_user";

ALTER DEFAULT PRIVILEGES FOR ROLE :"mig_user" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"app_user";

ALTER DEFAULT PRIVILEGES FOR ROLE :"mig_user" IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO :"app_user";
EOSQL
}

configure_database "$POSTGRES_DB"
configure_database "$POSTGRES_TEST_DB"
