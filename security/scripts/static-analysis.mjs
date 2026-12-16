import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const RULES_REL = "security/config/semgrep/foundation.yml";
const RULES_ABS = path.join(ROOT, RULES_REL);
const DOCKER_IMAGE = "semgrep/semgrep:latest";

const SCAN_TARGETS = [
  "apps/web/src",
  "apps/web/tests",
  "apps/web/next.config.ts",
  "apps/web/eslint.config.mjs",
  "apps/web/postcss.config.mjs",
  "apps/web/vitest.config.ts",
  "apps/api/src",
  "apps/api/tests",
  "apps/api/prisma/seed.ts",
  "apps/api/prisma.config.ts",
  "apps/api/eslint.config.mjs",
  "scripts/db",
  "apps/admin/src",
  "apps/admin/tests",
  "apps/admin/vite.config.ts",
  "apps/admin/eslint.config.mjs",
  "apps/admin/vitest.config.ts",
  "packages/shared/src",
  "packages/shared/tests",
  "packages/shared/eslint.config.mjs",
  "security/scripts",
  "security/tests",
  "security/vitest.config.mjs",
];
const EXCLUDE_ARGS = [
  "--exclude",
  "node_modules",
  "--exclude",
  ".next",
  "--exclude",
  "dist",
  "--exclude",
  "out",
  "--exclude",
  ".turbo",
  "--exclude",
  "sbom",
  "--exclude",
  "apps/api/src/generated",
  "--exclude",
  "security/reports",
];

function runNativeSemgrep() {
  const versionCheck = spawnSync("semgrep", ["--version"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (versionCheck.error || versionCheck.status !== 0) {
    return null;
  }

  const version = versionCheck.stdout.trim();
  console.log(`Running native Semgrep (${version}) with ${RULES_REL}...`);
  const result = spawnSync(
    "semgrep",
    ["scan", "--config", RULES_ABS, "--error", "--metrics=off", ...EXCLUDE_ARGS, ...SCAN_TARGETS],
    {
      cwd: ROOT,
      stdio: "inherit",
      shell: false,
    },
  );
  return result.status ?? 1;
}

function runDockerSemgrep() {
  const dockerCheck = spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (dockerCheck.error || dockerCheck.status !== 0) {
    return null;
  }

  const versionCheck = spawnSync("docker", ["run", "--rm", DOCKER_IMAGE, "semgrep", "--version"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (versionCheck.error || versionCheck.status !== 0) {
    return null;
  }

  const version = versionCheck.stdout.trim();
  console.log(
    `Running Semgrep (${version}) via Docker (${DOCKER_IMAGE}, read-only mount) with ${RULES_REL}...`,
  );

  const result = spawnSync(
    "docker",
    [
      "run",
      "--rm",
      "-v",
      `${ROOT}:/src:ro`,
      "-w",
      "/src",
      DOCKER_IMAGE,
      "semgrep",
      "scan",
      "--config",
      RULES_REL,
      "--error",
      "--metrics=off",
      "--no-git-ignore",
      ...EXCLUDE_ARGS,
      ...SCAN_TARGETS,
    ],
    {
      cwd: ROOT,
      stdio: "inherit",
      shell: false,
    },
  );
  return result.status ?? 1;
}

let exitCode = runNativeSemgrep();
if (exitCode === null) {
  exitCode = runDockerSemgrep();
}

if (exitCode === null) {
  console.error(
    "Static analysis (SAST) BLOCKED: neither native semgrep CLI nor a running Docker daemon with semgrep/semgrep is available.",
  );
  process.exit(2);
}

if (exitCode !== 0) {
  console.error(`Static analysis (Semgrep) FAILED (exit code ${exitCode}).`);
  process.exit(exitCode);
}

console.log("Static analysis (Semgrep) PASSED.");
