import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const CONTAINER = "stychco_postgres";
const BACKUP_DIR = path.join(ROOT, "backups");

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

const fileEnv = loadDotEnv(path.join(ROOT, ".env"));
const env = { ...fileEnv, ...process.env };

const dbArg = process.argv.find((a) => a.startsWith("--db="));
const targetDb = dbArg ? dbArg.slice("--db=".length) : env.POSTGRES_DB || "stychco_dev";
const adminUser = env.POSTGRES_ADMIN_USER || "stychco_admin";
const adminPassword = env.POSTGRES_ADMIN_PASSWORD;

if (!/^[a-zA-Z0-9_]+$/.test(targetDb)) {
  console.error("Invalid database name. Only alphanumeric characters and underscores are allowed.");
  process.exit(1);
}

if (!adminPassword) {
  console.error("POSTGRES_ADMIN_PASSWORD is required in root .env or environment.");
  process.exit(1);
}

function queryScalar(database, sql) {
  const res = spawnSync(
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
  if (res.status !== 0) {
    throw new Error(`Snapshot query failed (exit ${res.status ?? 1})`);
  }
  return res.stdout.trim();
}

function collectDatabaseManifest(database) {
  const tablesRaw = queryScalar(
    database,
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;",
  );
  const tables = tablesRaw ? tablesRaw.split(/\r?\n/).filter(Boolean) : [];

  const rowCounts = {};
  for (const tbl of tables) {
    rowCounts[tbl] = Number.parseInt(
      queryScalar(database, `SELECT count(*) FROM public."${tbl}";`),
      10,
    );
  }

  let metadataChecksum = null;
  if (tables.includes("system_metadata")) {
    const rowsCanonical = queryScalar(
      database,
      "SELECT key || '=' || value || '|' || COALESCE(description, '') FROM public.system_metadata ORDER BY key;",
    );
    metadataChecksum = crypto.createHash("sha256").update(rowsCanonical).digest("hex");
  }

  let migrations = [];
  if (tables.includes("_prisma_migrations")) {
    const migRaw = queryScalar(
      database,
      "SELECT migration_name FROM public._prisma_migrations WHERE finished_at IS NOT NULL ORDER BY migration_name;",
    );
    migrations = migRaw ? migRaw.split(/\r?\n/).filter(Boolean) : [];
  }

  const constraintCount = Number.parseInt(
    queryScalar(
      database,
      "SELECT count(*) FROM information_schema.table_constraints WHERE table_schema = 'public';",
    ),
    10,
  );
  const indexCount = Number.parseInt(
    queryScalar(database, "SELECT count(*) FROM pg_indexes WHERE schemaname = 'public';"),
    10,
  );

  return {
    database,
    tables,
    rowCounts,
    metadataChecksum,
    migrations,
    constraintCount,
    indexCount,
  };
}

fs.mkdirSync(BACKUP_DIR, { recursive: true });

const stamp = new Date()
  .toISOString()
  .replace(/[-:]/g, "")
  .replace(/\.\d+Z$/, "Z");
const fileName = `${targetDb}_${stamp}.dump`;
const outPath = path.join(BACKUP_DIR, fileName);
const checksumPath = `${outPath}.sha256`;
const manifestPath = `${outPath}.manifest.json`;

console.log(`Creating PostgreSQL custom-format backup for database '${targetDb}'...`);

const manifest = collectDatabaseManifest(targetDb);

const dump = spawnSync(
  "docker",
  [
    "exec",
    "-e",
    `PGPASSWORD=${adminPassword}`,
    CONTAINER,
    "pg_dump",
    "-U",
    adminUser,
    "-d",
    targetDb,
    "--format=custom",
    "--no-owner",
    "--no-privileges",
  ],
  {
    cwd: ROOT,
    maxBuffer: 256 * 1024 * 1024,
    shell: false,
  },
);

if (dump.error || dump.status !== 0) {
  console.error(`Backup FAILED (exit ${dump.status ?? 1}).`);
  process.exit(dump.status ?? 1);
}

const dumpBuffer = dump.stdout;
if (
  !dumpBuffer ||
  dumpBuffer.length < 16 ||
  dumpBuffer.subarray(0, 5).toString("ascii") !== "PGDMP"
) {
  console.error(
    "Backup FAILED: output does not have a valid PostgreSQL custom dump header (PGDMP).",
  );
  process.exit(1);
}

fs.writeFileSync(outPath, dumpBuffer, { mode: 0o600 });

const sha256 = crypto.createHash("sha256").update(dumpBuffer).digest("hex");
fs.writeFileSync(checksumPath, `${sha256}  ${fileName}\n`, { encoding: "utf8", mode: 0o600 });
fs.writeFileSync(
  manifestPath,
  `${JSON.stringify({ ...manifest, createdAt: new Date().toISOString(), sha256, bytes: dumpBuffer.length }, null, 2)}\n`,
  { encoding: "utf8", mode: 0o600 },
);

const verify = spawnSync("docker", ["exec", "-i", CONTAINER, "pg_restore", "--list"], {
  cwd: ROOT,
  input: dumpBuffer,
  encoding: "utf8",
  shell: false,
});

if (verify.error || verify.status !== 0) {
  console.error("Backup integrity verification FAILED: pg_restore --list rejected archive.");
  process.exit(1);
}

console.log(
  `Backup PASSED: backups/${fileName} (${dumpBuffer.length} bytes, ${manifest.tables.length} tables, ${manifest.migrations.length} migrations, sha256=${sha256.slice(0, 16)}...)`,
);
