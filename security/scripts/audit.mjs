import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

const checks = [
  { name: "architecture", script: "security/scripts/architecture-check.mjs" },
  { name: "secrets", script: "security/scripts/secrets.mjs" },
  { name: "dependencies", script: "security/scripts/dependencies.mjs" },
  { name: "static-analysis", script: "security/scripts/static-analysis.mjs" },
  { name: "bundle-leakage", script: "security/scripts/bundle-check.mjs" },
  { name: "sbom", script: "security/scripts/sbom.mjs" },
  { name: "containers", script: "security/scripts/containers.mjs" },
];

const results = [];

for (const check of checks) {
  console.log(`\n=== Security Check: ${check.name} ===`);
  const run = spawnSync(process.execPath, [path.join(ROOT, check.script)], {
    cwd: ROOT,
    stdio: "inherit",
    shell: false,
  });

  const code = run.status ?? 1;
  const status = code === 0 ? "PASSED" : code === 2 ? "BLOCKED" : "FAILED";
  results.push({ name: check.name, code, status });
}

console.log("\n=== Security Verification Summary ===");
for (const r of results) {
  console.log(`  ${r.name.padEnd(18)} : ${r.status} (exit ${r.code})`);
}

const hasFailed = results.some((r) => r.status === "FAILED");
const hasBlocked = results.some((r) => r.status === "BLOCKED");

if (hasFailed) {
  process.exit(1);
}
if (hasBlocked) {
  process.exit(2);
}

process.exit(0);
