import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const isWin = process.platform === "win32";

function runStep(label, cmd, args, useShell = false) {
  console.log(`\n=== DB Check: ${label} ===`);
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: useShell,
  });
  if (res.error || res.status !== 0) {
    console.error(`DB Check FAILED at '${label}' (exit ${res.status ?? 1}).`);
    process.exit(res.status ?? 1);
  }
}

runStep("Docker Compose config validation", "docker", ["compose", "config", "-q"]);
runStep("PostgreSQL container health", "docker", [
  "inspect",
  "--format",
  "{{.State.Health.Status}}",
  "stychco_postgres",
]);
runStep("Prisma schema validation", pnpmCmd, ["--filter", "@stychco/api", "db:validate"], isWin);
runStep(
  "Prisma migration status",
  pnpmCmd,
  ["--filter", "@stychco/api", "db:migrate:status"],
  isWin,
);

console.log("\nAll database infrastructure checks PASSED.");
