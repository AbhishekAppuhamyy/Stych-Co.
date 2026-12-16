import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const DIR_CONFIG = path.join(ROOT, "security/config/gitleaks.toml");
const GIT_CONFIG = path.join(ROOT, "security/config/gitleaks-git.toml");

function runCommand(cmd, args) {
  return spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: false,
  });
}

const versionCheck = spawnSync("gitleaks", ["version"], {
  cwd: ROOT,
  encoding: "utf8",
  shell: false,
});

if (versionCheck.error) {
  console.error("Secret scanning BLOCKED: gitleaks CLI is not installed or not on PATH.");
  process.exit(2);
}

console.log(`Running Gitleaks (${versionCheck.stdout.trim()}) working-tree scan...`);
const dirScan = runCommand("gitleaks", [
  "dir",
  ".",
  "--config",
  DIR_CONFIG,
  "--redact",
  "--no-banner",
]);

if (dirScan.status !== 0) {
  console.error(`Gitleaks working-tree scan FAILED (exit code ${dirScan.status}).`);
  process.exit(dirScan.status ?? 1);
}

console.log("Running Gitleaks Git history scan (strict config without .env/backups exclusions)...");
const gitScan = runCommand("gitleaks", [
  "git",
  ".",
  "--config",
  GIT_CONFIG,
  "--redact",
  "--no-banner",
]);

if (gitScan.status !== 0) {
  console.error(`Gitleaks Git history scan FAILED (exit code ${gitScan.status}).`);
  process.exit(gitScan.status ?? 1);
}

console.log("Secret scanning PASSED (working tree and Git history clean).");
