import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const RULES = path.join(ROOT, "security/config/semgrep/foundation.yml");

const semgrepVersion = spawnSync("semgrep", ["--version"], {
  cwd: ROOT,
  encoding: "utf8",
  shell: false,
});

if (semgrepVersion.error) {
  console.error(
    "Static analysis (SAST) BLOCKED: semgrep CLI is not installed in the current environment.",
  );
  console.error(
    "Install Semgrep and re-run `pnpm security:sast` to verify security/config/semgrep/foundation.yml.",
  );
  process.exit(2);
}

console.log(`Running Semgrep (${semgrepVersion.stdout.trim()})...`);
const result = spawnSync(
  "semgrep",
  ["scan", "--config", RULES, "--error", "--metrics=off", "apps", "packages", "security"],
  {
    cwd: ROOT,
    stdio: "inherit",
    shell: false,
  },
);

if (result.status !== 0) {
  console.error(`Semgrep static analysis FAILED (exit code ${result.status}).`);
  process.exit(result.status ?? 1);
}

console.log("Static analysis (Semgrep) PASSED.");
