import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const CONTAINER = "stychco_postgres";

function loadDotEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    result[key] = val;
  }
  return result;
}

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run local development restore script with NODE_ENV=production.");
  process.exit(1);
}

const fileEnv = loadDotEnv(path.join(ROOT, ".env"));
const env = { ...fileEnv, ...process.env };

const fileArg = process.argv.find((a) => a.startsWith("--file="));
const targetArg = process.argv.find((a) => a.startsWith("--target-db="));
const dropAfterVerify = process.argv.includes("--drop-after-verify");

if (!fileArg || !targetArg) {
  console.error(
    "Usage: pnpm db:restore -- --file=backups/<file>.dump --target-db=<isolated_db_name> [--drop-after-verify]",
  );
  process.exit(1);
}

const backupFile = path.resolve(ROOT, fileArg.slice("--file=".length));
const targetDb = targetArg.slice("--target-db=".length);
const protectedDbs = new Set([
  "postgres",
  "template0",
  "template1",
  env.POSTGRES_DB || "stychco_dev",
  env.POSTGRES_TEST_DB || "stychco_test",
]);

if (!/^[a-zA-Z0-9_]+$/.test(targetDb)) {
  console.error(
    "Invalid target database name. Only alphanumeric characters and underscores are allowed.",
  );
  process.exit(1);
}

if (protectedDbs.has(targetDb)) {
  console.error(
    `Refusing to overwrite protected database '${targetDb}'. Restore into a fresh isolated database name instead.`,
  );
  process.exit(1);
}

if (!fs.existsSync(backupFile)) {
  console.error(`Backup file not found: ${backupFile}`);
  process.exit(1);
}

const adminUser = env.POSTGRES_ADMIN_USER || "stychco_admin";
const adminPassword = env.POSTGRES_ADMIN_PASSWORD;
if (!adminPassword) {
  console.error("POSTGRES_ADMIN_PASSWORD is required in root .env or environment.");
  process.exit(1);
}

const dumpBuffer = fs.readFileSync(backupFile);
const checksumPath = `${backupFile}.sha256`;
if (fs.existsSync(checksumPath)) {
  const expected = fs.readFileSync(checksumPath, "utf8").trim().split(/\s+/)[0];
  const actual = crypto.createHash("sha256").update(dumpBuffer).digest("hex");
  if (expected !== actual) {
    console.error("Checksum verification FAILED: backup archive does not match .sha256 digest.");
    process.exit(1);
  }
  console.log("Backup SHA-256 checksum verified.");
}

function runPsql(database, sql) {
  return spawnSync(
    "docker",
    [
      "exec",
      "-e",
      `PGPASSWORD=${adminPassword}`,
      CONTAINER,
      "psql",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      adminUser,
      "-d",
      database,
      "-tAc",
      sql,
    ],
    { cwd: ROOT, encoding: "utf8", shell: false },
  );
}

const existsCheck = runPsql("postgres", `SELECT 1 FROM pg_database WHERE datname = '${targetDb}';`);
if (existsCheck.status !== 0) {
  console.error("Failed to query PostgreSQL server.");
  process.exit(1);
}
if (existsCheck.stdout.trim() === "1") {
  console.error(
    `Target database '${targetDb}' already exists. Refusing to overwrite an existing database automatically.`,
  );
  process.exit(1);
}

console.log(`Creating isolated restore database '${targetDb}'...`);
const createRes = runPsql(
  "postgres",
  `CREATE DATABASE "${targetDb}" WITH ENCODING 'UTF8' TEMPLATE template0;`,
);
if (createRes.status !== 0) {
  console.error("Failed to create isolated target database.");
  process.exit(1);
}

try {
  console.log(`Restoring archive into '${targetDb}'...`);
  const restoreRes = spawnSync(
    "docker",
    [
      "exec",
      "-i",
      "-e",
      `PGPASSWORD=${adminPassword}`,
      CONTAINER,
      "pg_restore",
      "--no-owner",
      "--no-privileges",
      "--exit-on-error",
      "-U",
      adminUser,
      "-d",
      targetDb,
    ],
    { cwd: ROOT, input: dumpBuffer, shell: false },
  );

  if (restoreRes.status !== 0) {
    console.error(`Restore FAILED (exit ${restoreRes.status ?? 1}).`);
    process.exit(restoreRes.status ?? 1);
  }

  const verifyTables = runPsql(
    targetDb,
    "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';",
  );
  const tableCount = Number.parseInt(verifyTables.stdout.trim(), 10);
  if (verifyTables.status !== 0 || Number.isNaN(tableCount)) {
    console.error("Restore verification query FAILED.");
    process.exit(1);
  }

  console.log(
    `Restore PASSED into isolated database '${targetDb}' (${tableCount} public tables verified).`,
  );
} finally {
  if (dropAfterVerify) {
    runPsql("postgres", `DROP DATABASE IF EXISTS "${targetDb}";`);
    console.log(`Cleaned up temporary verification database '${targetDb}'.`);
  }
}
