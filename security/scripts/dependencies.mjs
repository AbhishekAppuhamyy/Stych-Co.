import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const isWin = process.platform === "win32";

console.log("Running pnpm audit (--audit-level=moderate)...");
const pnpmAudit = spawnSync(pnpmCmd, ["audit", "--audit-level=moderate"], {
  cwd: ROOT,
  stdio: "inherit",
  shell: isWin,
});

let failed = false;
let blocked = false;

if (pnpmAudit.error) {
  console.error("pnpm audit BLOCKED: unable to execute pnpm.");
  blocked = true;
} else if (pnpmAudit.status !== 0) {
  console.error(`pnpm audit FAILED (exit code ${pnpmAudit.status}).`);
  failed = true;
}

const osvVersion = spawnSync("osv-scanner", ["--version"], {
  cwd: ROOT,
  encoding: "utf8",
  shell: false,
});

if (osvVersion.error) {
  console.error("OSV-Scanner BLOCKED: osv-scanner CLI is not installed or not on PATH.");
  blocked = true;
} else {
  const versionLine = osvVersion.stdout.split(/\r?\n/)[0]?.trim() ?? "installed";
  console.log(`Running OSV-Scanner (${versionLine}) against pnpm-lock.yaml...`);
  const osvScan = spawnSync("osv-scanner", ["scan", "source", "--lockfile", "pnpm-lock.yaml"], {
    cwd: ROOT,
    stdio: "inherit",
    shell: false,
  });
  if (osvScan.status !== 0) {
    console.error(`OSV-Scanner FAILED (exit code ${osvScan.status}).`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}
if (blocked) {
  process.exit(2);
}

console.log("Dependency security scanning PASSED (pnpm audit + OSV-Scanner).");
console.log(
  `Note: Dependency scans cover pnpm-lock.yaml packages only and do not audit the host Node.js runtime (${process.version}).`,
);
