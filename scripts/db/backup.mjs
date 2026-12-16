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

fs.mkdirSync(BACKUP_DIR, { recursive: true });

const stamp = new Date()
  .toISOString()
  .replace(/[-:]/g, "")
  .replace(/\.\d+Z$/, "Z");
const fileName = `${targetDb}_${stamp}.dump`;
const outPath = path.join(BACKUP_DIR, fileName);
const checksumPath = `${outPath}.sha256`;

console.log(`Creating PostgreSQL custom-format backup for database '${targetDb}'...`);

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

fs.writeFileSync(outPath, dumpBuffer);

const sha256 = crypto.createHash("sha256").update(dumpBuffer).digest("hex");
fs.writeFileSync(checksumPath, `${sha256}  ${fileName}\n`, "utf8");

// Verify archive readability with pg_restore --list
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
  `Backup PASSED: backups/${fileName} (${dumpBuffer.length} bytes, sha256=${sha256.slice(0, 16)}...)`,
);
